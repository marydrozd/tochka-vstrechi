-- v36: права, вход по нику + ip, согласия, журнал удалений, автоочистка,
-- ключ от дублей прогулок, счётчик у друга, ссылка на прогулку, ошибки с сайта.
-- Удаление старых дублей и колонки profiles.email — отдельными миграциями.

-- заголовки запроса PostgREST (пусто, если вызов не из api)
create or replace function public.req_header(p_name text)
returns text
language sql
stable
set search_path = public
as $$
    select nullif(current_setting('request.headers', true), '')::json ->> p_name;
$$;
revoke execute on function public.req_header(text) from public, anon, authenticated;

create or replace function public.req_ip()
returns text
language sql
stable
set search_path = public
as $$
    select nullif(trim(split_part(coalesce(public.req_header('x-forwarded-for'), ''), ',', 1)), '');
$$;
revoke execute on function public.req_ip() from public, anon, authenticated;

-- ===== 1.1 права =====
revoke execute on function public.walk_invites_tg() from public, anon, authenticated;

alter default privileges for role postgres in schema public
    revoke execute on functions from public, anon, authenticated;

grant execute on function public.username_taken(text) to anon, authenticated;
grant execute on function public.email_for_login(text, text) to anon, authenticated;

-- ===== 1.2 блокировка входа по нику + ip =====
alter table public.login_attempts add column if not exists ip text;
create index if not exists login_attempts_nick_at on public.login_attempts (lower(username), at);
create index if not exists login_attempts_ip_at on public.login_attempts (ip, at);

create or replace function public.email_for_login(p_username text, p_password text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
    v_ip    text := public.req_ip();
    v_pair  int;   -- этот ник с этого ip
    v_nick  int;   -- этот ник со всех ip
    v_ipall int;   -- этот ip по всем никам
    v_email text;
    v_hash  text;
begin
    select count(*) filter (where ip is not distinct from v_ip), count(*)
      into v_pair, v_nick
      from public.login_attempts
     where lower(username) = lower(p_username) and at > now() - interval '15 minutes';

    select count(*) into v_ipall
      from public.login_attempts
     where v_ip is not null and ip = v_ip and at > now() - interval '15 minutes';

    if v_pair >= 5 or v_nick >= 30 or v_ipall >= 50 then
        raise exception 'too many attempts';
    end if;

    select u.email, u.encrypted_password into v_email, v_hash
      from auth.users u
      join public.profiles p on p.id = u.id
     where lower(p.username) = lower(p_username)
     limit 1;

    if v_hash is not null and v_hash = crypt(p_password, v_hash) then
        delete from public.login_attempts
         where lower(username) = lower(p_username) and ip is not distinct from v_ip;
        return v_email;
    end if;

    insert into public.login_attempts (username, ip) values (p_username, v_ip);
    return null;
end;
$$;

-- ===== 1.3 согласия =====
create table if not exists public.consents (
    id      bigserial primary key,
    user_id uuid not null references auth.users(id) on delete cascade,
    version text not null,
    age14   boolean not null,
    at      timestamptz not null default now(),
    source  text not null default 'site'   -- signup | reconsent | backfill
);
create index if not exists consents_user_at on public.consents (user_id, at desc);
alter table public.consents enable row level security;

drop policy if exists "consents: read own" on public.consents;
drop policy if exists "consents: add own" on public.consents;
create policy "consents: read own" on public.consents
    for select to authenticated using (user_id = auth.uid());
create policy "consents: add own" on public.consents
    for insert to authenticated with check (user_id = auth.uid() and age14);
-- update и delete не разрешены никому: запись уходит только вместе с аккаунтом

insert into public.consents (user_id, version, age14, at, source)
select id,
       raw_user_meta_data -> 'consent' ->> 'version',
       coalesce((raw_user_meta_data -> 'consent' ->> 'age14')::boolean, false),
       coalesce((raw_user_meta_data -> 'consent' ->> 'at')::timestamptz, created_at),
       'backfill'
  from auth.users u
 where jsonb_typeof(raw_user_meta_data -> 'consent') = 'object'
   and raw_user_meta_data -> 'consent' ->> 'version' is not null
   and not exists (select 1 from public.consents c where c.user_id = u.id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    v_name    text  := new.raw_user_meta_data ->> 'username';
    v_consent jsonb := new.raw_user_meta_data -> 'consent';
begin
    if v_name is null or v_name !~ '^[a-zA-Z0-9_.]{3,20}$' then
        v_name := 'user_' || substr(replace(new.id::text, '-', ''), 1, 8);
    end if;
    insert into public.profiles (id, username, survey)
    values (new.id, v_name, new.raw_user_meta_data -> 'survey');

    if jsonb_typeof(v_consent) = 'object' and v_consent ->> 'version' is not null then
        insert into public.consents (user_id, version, age14, source)
        values (new.id, v_consent ->> 'version', coalesce((v_consent ->> 'age14')::boolean, false), 'signup');
    end if;
    return new;
end;
$$;

-- ===== 1.4 журнал удалений =====
create table if not exists public.deletion_log (
    id     bigserial primary key,
    at     timestamptz not null default now(),
    what   text not null,          -- account | invite
    reason text not null,
    count  int  not null default 1
);
alter table public.deletion_log enable row level security;   -- политик нет: читает только владелец из панели

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
    v_me   uuid := auth.uid();
    v_name text;
begin
    if v_me is null then raise exception 'not logged in'; end if;
    select username into v_name from public.profiles where id = v_me;
    if v_name is not null then
        delete from public.login_attempts where lower(username) = lower(v_name);
    end if;
    delete from auth.users where id = v_me;
    insert into public.deletion_log (what, reason) values ('account', 'удалён пользователем');
end;
$$;
grant execute on function public.delete_my_account() to authenticated;

-- ===== 1.5 ключ от дублей прогулок =====
alter table public.walks add column if not exists client_key text;
do $$ begin
    if not exists (select 1 from pg_constraint where conname = 'walks_user_client_key') then
        alter table public.walks add constraint walks_user_client_key unique (user_id, client_key);
    end if;
end $$;

-- ===== 1.6 счётчик прогулок у друга: только прогулки с маршрутом =====
create or replace function public.friend_profile(p_username text)
returns table(username text, bg_symbols text, show_routes boolean, friends_since timestamp with time zone,
              walks_count integer, walk_km numeric, friends_count integer, interests jsonb)
language sql
stable security definer
set search_path to 'public'
as $$
    select p.username,
           p.bg_symbols,
           p.show_routes,
           (select greatest(max(f.created_at), max(g.created_at))
              from public.friends f, public.friends g
             where f.user_id = auth.uid() and f.friend_id = p.id
               and g.user_id = p.id and g.friend_id = auth.uid()),
           (select count(*)::int from public.walks w
             where w.user_id = p.id and jsonb_typeof(w.params -> 'route') = 'object'),
           -- км = минуты пешком × скорость (как на сайте: 4 / 4,5 / 5 км/ч)
           (select coalesce(sum(
                coalesce((w.params #>> '{route,plan,walkMin}')::numeric, 0) *
                case w.params ->> 'pace' when 'calm' then 4 when 'active' then 5 else 4.5 end / 60
            ), 0)
              from public.walks w where w.user_id = p.id),
           (select count(*)::int from public.friends f
             where f.user_id = p.id
               and exists (select 1 from public.friends g where g.user_id = f.friend_id and g.friend_id = p.id)),
           coalesce(p.survey -> 'cityInterests', '[]'::jsonb)
    from public.profiles p
    where lower(p.username) = lower(p_username)
      and p.id <> auth.uid()
      and public.are_friends(auth.uid(), p.id)
    limit 1;
$$;

-- ===== 1.7 ссылка на прогулку без аккаунта =====
alter table public.walks add column if not exists share_token text;
do $$ begin
    if not exists (select 1 from pg_constraint where conname = 'walks_share_token_key') then
        alter table public.walks add constraint walks_share_token_key unique (share_token);
    end if;
end $$;

create or replace function public.share_walk(p_walk uuid)
returns text
language sql
security definer
set search_path = public, extensions
as $$
    update public.walks
       set share_token = coalesce(share_token, encode(gen_random_bytes(12), 'hex'))
     where id = p_walk and user_id = auth.uid() and jsonb_typeof(params -> 'route') = 'object'
    returning share_token;
$$;

create or replace function public.unshare_walk(p_walk uuid)
returns void
language sql
security definer
set search_path = public
as $$
    update public.walks set share_token = null where id = p_walk and user_id = auth.uid();
$$;

-- по ссылке видно только места прогулки: без точки старта, ника и почты
create or replace function public.shared_walk(p_token text)
returns table (title text, created_at timestamptz, pace text, stops jsonb, plan jsonb)
language sql
stable
security definer
set search_path = public
as $$
    select w.title,
           w.created_at,
           w.params ->> 'pace',
           (select coalesce(jsonb_agg(jsonb_build_object(
                        'name', s.value -> 'name', 'at', s.value -> 'at', 'todo', s.value -> 'todo') order by s.n), '[]'::jsonb)
              from (
                  select st.value, (l.n * 1000 + st.n) as n
                    from jsonb_array_elements(
                             case when jsonb_typeof(w.params #> '{route,legs}') = 'array'
                                  then w.params #> '{route,legs}'
                                  else jsonb_build_array(jsonb_build_object('stops', coalesce(w.params #> '{route,stops}', '[]'::jsonb))) end
                         ) with ordinality l(value, n),
                         jsonb_array_elements(coalesce(l.value -> 'stops', '[]'::jsonb)) with ordinality st(value, n)
              ) s
             where jsonb_typeof(s.value -> 'at') = 'array'),
           jsonb_build_object('minutes', w.params #> '{route,plan,minutes}',
                              'walkMin', w.params #> '{route,plan,walkMin}')
      from public.walks w
     where p_token ~ '^[0-9a-f]{24}$'
       and w.share_token = p_token
       and jsonb_typeof(w.params -> 'route') = 'object';
$$;

grant execute on function public.share_walk(uuid)   to authenticated;
grant execute on function public.unshare_walk(uuid) to authenticated;
grant execute on function public.shared_walk(text)  to anon, authenticated;

-- ===== 1.8 ошибки с сайта и ежедневная очистка =====
create table if not exists public.client_errors (
    id      bigserial primary key,
    at      timestamptz not null default now(),
    user_id uuid,
    code    text not null,
    message text,
    path    text,
    ua      text,
    ip      text
);
create index if not exists client_errors_ip_at on public.client_errors (ip, at);
alter table public.client_errors enable row level security;   -- политик нет: пишет только функция ниже

create or replace function public.log_client_error(p_code text, p_message text, p_path text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
    v_ip text := public.req_ip();
begin
    if (select count(*) from public.client_errors
         where ip is not distinct from v_ip and at > now() - interval '1 hour') >= 20 then
        return;                                    -- не больше 20 записей в час с одного адреса
    end if;
    insert into public.client_errors (user_id, code, message, path, ua, ip)
    values (auth.uid(), left(coalesce(p_code, '?'), 20), left(p_message, 300), left(p_path, 100),
            left(public.req_header('user-agent'), 200), v_ip);
end;
$$;
grant execute on function public.log_client_error(text, text, text) to anon, authenticated;

create or replace function public.cleanup_daily()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare n int;
begin
    delete from auth.users where coalesce(last_sign_in_at, created_at) < now() - interval '3 years';
    get diagnostics n = row_count;
    if n > 0 then insert into public.deletion_log (what, reason, count) values ('account', '3 года без входа', n); end if;

    delete from public.walk_invites
     where greatest(meet_at, coalesce(proposed_at, meet_at)) < now() - interval '14 days';
    get diagnostics n = row_count;
    if n > 0 then insert into public.deletion_log (what, reason, count) values ('invite', '14 дней после прогулки', n); end if;

    delete from public.login_attempts      where at < now() - interval '1 day';
    delete from public.plan_walk_calls     where at < now() - interval '2 days';
    delete from public.telegram_link_codes where expires_at < now() - interval '1 day';
    delete from public.client_errors       where at < now() - interval '30 days';
end;
$$;
revoke execute on function public.cleanup_daily() from public, anon, authenticated;

select cron.unschedule('tochka-cleanup') where exists (select 1 from cron.job where jobname = 'tochka-cleanup');
select cron.schedule('tochka-cleanup', '17 3 * * *', 'select public.cleanup_daily()');
