-- ТочкаВстречи: схема public, снята с живой базы jhaauzgpykbcxljtkaxh 07.12.2026 (до v36)

-- ===== таблицы =====

create table public.friends (
    user_id uuid not null default auth.uid(),
    friend_id uuid not null,
    created_at timestamp with time zone not null default now()
);

create table public.login_attempts (
    username text not null,
    at timestamp with time zone not null default now()
);

create table public.plan_walk_calls (
    user_id uuid not null,
    at timestamp with time zone not null default now()
);

create table public.profiles (
    id uuid not null,
    username text not null,
    email text,
    survey jsonb,
    created_at timestamp with time zone not null default now(),
    show_routes boolean not null default false,
    bg_symbols text,
    avatar text
);

create table public.telegram_link_codes (
    code text not null,
    user_id uuid not null,
    expires_at timestamp with time zone not null default (now() + '00:15:00'::interval)
);

create table public.telegram_links (
    user_id uuid not null,
    tg_id bigint not null,
    notify boolean not null default true,
    remind boolean not null default true,
    linked_at timestamp with time zone not null default now()
);

create table public.user_places (
    user_id uuid not null default auth.uid(),
    places jsonb not null default '[]'::jsonb,
    updated_at timestamp with time zone not null default now()
);

create table public.walk_feedback (
    id bigint not null,
    walk_id uuid not null,
    user_id uuid not null default auth.uid(),
    rating integer not null,
    liked text[] not null default '{}'::text[],
    disliked text[] not null default '{}'::text[],
    stops jsonb,
    comment text,
    created_at timestamp with time zone not null default now()
);

create table public.walk_invites (
    id uuid not null default gen_random_uuid(),
    from_id uuid not null default auth.uid(),
    to_id uuid not null,
    meet_at timestamp with time zone not null,
    proposed_at timestamp with time zone,
    station text,
    station_at jsonb,
    from_hint jsonb,
    minutes jsonb,
    params jsonb not null default '{}'::jsonb,
    route jsonb,
    status text not null default 'pending'::text,
    last_by uuid,
    created_at timestamp with time zone not null default now(),
    updated_at timestamp with time zone not null default now(),
    reminded_at timestamp with time zone
);

create table public.walks (
    id uuid not null default gen_random_uuid(),
    user_id uuid not null default auth.uid(),
    kind text not null,
    title text,
    params jsonb not null,
    created_at timestamp with time zone not null default now()
);

-- ===== ограничения =====

alter table public.friends add constraint friends_pkey PRIMARY KEY (user_id, friend_id);
alter table public.friends add constraint friends_friend_id_fkey FOREIGN KEY (friend_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.friends add constraint friends_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.friends add constraint friends_check CHECK ((user_id <> friend_id));
alter table public.plan_walk_calls add constraint plan_walk_calls_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.profiles add constraint profiles_pkey PRIMARY KEY (id);
alter table public.profiles add constraint profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.profiles add constraint profiles_avatar_size CHECK (((avatar IS NULL) OR ((avatar ~~ 'data:image/%'::text) AND (length(avatar) < 200000))));
alter table public.profiles add constraint profiles_bg_symbols_check CHECK (((bg_symbols IS NULL) OR (bg_symbols = ANY (ARRAY['site'::text, 'stars'::text, 'dots'::text, 'notes'::text, 'flowers'::text, 'hearts'::text, 'rhombs'::text, 'waves'::text]))));
alter table public.profiles add constraint profiles_username_format CHECK ((username ~ '^[a-zA-Z0-9_.]{3,20}$'::text)) NOT VALID;
alter table public.telegram_link_codes add constraint telegram_link_codes_pkey PRIMARY KEY (code);
alter table public.telegram_link_codes add constraint telegram_link_codes_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.telegram_links add constraint telegram_links_tg_id_key UNIQUE (tg_id);
alter table public.telegram_links add constraint telegram_links_pkey PRIMARY KEY (user_id);
alter table public.telegram_links add constraint telegram_links_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.user_places add constraint user_places_pkey PRIMARY KEY (user_id);
alter table public.user_places add constraint user_places_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.user_places add constraint user_places_places_check CHECK ((jsonb_typeof(places) = 'array'::text));
alter table public.user_places add constraint user_places_places_check1 CHECK ((jsonb_array_length(places) <= 6));
alter table public.user_places add constraint user_places_places_check2 CHECK ((length((places)::text) < 4000));
alter table public.walk_feedback add constraint walk_feedback_pkey PRIMARY KEY (id);
alter table public.walk_feedback add constraint walk_feedback_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.walk_feedback add constraint walk_feedback_walk_id_fkey FOREIGN KEY (walk_id) REFERENCES walks(id) ON DELETE CASCADE;
alter table public.walk_feedback add constraint walk_feedback_rating_check CHECK (((rating >= 1) AND (rating <= 5)));
alter table public.walk_invites add constraint walk_invites_pkey PRIMARY KEY (id);
alter table public.walk_invites add constraint walk_invites_from_id_fkey FOREIGN KEY (from_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.walk_invites add constraint walk_invites_to_id_fkey FOREIGN KEY (to_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.walk_invites add constraint walk_invites_check CHECK ((from_id <> to_id));
alter table public.walk_invites add constraint walk_invites_params_check CHECK ((length((params)::text) < 4000));
alter table public.walk_invites add constraint walk_invites_route_check CHECK (((route IS NULL) OR (length((route)::text) < 30000)));
alter table public.walk_invites add constraint walk_invites_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text, 'reschedule'::text, 'cancelled'::text])));
alter table public.walks add constraint walks_pkey PRIMARY KEY (id);
alter table public.walks add constraint walks_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- ===== индексы =====

CREATE INDEX walk_invites_from_idx ON public.walk_invites USING btree (from_id, created_at DESC);
CREATE INDEX walk_invites_to_idx ON public.walk_invites USING btree (to_id, meet_at DESC);
CREATE INDEX walk_feedback_walk_idx ON public.walk_feedback USING btree (walk_id, created_at DESC);
CREATE INDEX friends_friend_id_idx ON public.friends USING btree (friend_id);
CREATE INDEX walks_user_idx ON public.walks USING btree (user_id, created_at DESC);
CREATE INDEX plan_walk_calls_idx ON public.plan_walk_calls USING btree (user_id, at DESC);
CREATE UNIQUE INDEX profiles_username_unique ON public.profiles USING btree (lower(username));

-- ===== rls и политики =====

alter table public.walks enable row level security;
alter table public.walk_feedback enable row level security;
alter table public.friends enable row level security;
alter table public.login_attempts enable row level security;
alter table public.plan_walk_calls enable row level security;
alter table public.profiles enable row level security;
alter table public.walk_invites enable row level security;
alter table public.telegram_link_codes enable row level security;
alter table public.user_places enable row level security;
alter table public.telegram_links enable row level security;

create policy "profiles: read own" on public.profiles as PERMISSIVE for SELECT to public using ((auth.uid() = id));
create policy "profiles: update own" on public.profiles as PERMISSIVE for UPDATE to public using ((auth.uid() = id));
create policy "user_places: only mine" on public.user_places as PERMISSIVE for ALL to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy "feedback: delete own" on public.walk_feedback as PERMISSIVE for DELETE to public using ((auth.uid() = user_id));
create policy "feedback: insert own" on public.walk_feedback as PERMISSIVE for INSERT to public with check ((auth.uid() = user_id));
create policy "feedback: read own" on public.walk_feedback as PERMISSIVE for SELECT to public using ((auth.uid() = user_id));
create policy "walks: delete own" on public.walks as PERMISSIVE for DELETE to public using ((auth.uid() = user_id));
create policy "walks: insert own" on public.walks as PERMISSIVE for INSERT to public with check ((auth.uid() = user_id));
create policy "walks: read own" on public.walks as PERMISSIVE for SELECT to public using ((auth.uid() = user_id));

-- ===== функции =====

CREATE OR REPLACE FUNCTION public.add_friend(p_username text)
 RETURNS TABLE(username text, status text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
    v_id   uuid;
    v_name text;
begin
    if auth.uid() is null then
        raise exception 'not logged in';
    end if;
    select p.id, p.username into v_id, v_name
    from public.profiles p
    where lower(p.username) = lower(p_username)
    limit 1;
    if v_id is null or v_id = auth.uid() then
        return;
    end if;
    if not exists (select 1 from public.friends f where f.user_id = auth.uid() and f.friend_id = v_id)
       and (select count(*) from public.friends f
             where f.user_id = auth.uid() and f.created_at > now() - interval '1 day') >= 30 then
        raise exception 'too many friend requests';
    end if;
    insert into public.friends (user_id, friend_id)
    values (auth.uid(), v_id)
    on conflict do nothing;
    username := v_name;
    status := case when exists (
        select 1 from public.friends f where f.user_id = v_id and f.friend_id = auth.uid()
    ) then 'friend' else 'outgoing' end;
    return next;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.answer_invite(p_id uuid, p_action text, p_time timestamp with time zone DEFAULT NULL::timestamp with time zone, p_station text DEFAULT NULL::text, p_station_at jsonb DEFAULT NULL::jsonb, p_minutes jsonb DEFAULT NULL::jsonb, p_route jsonb DEFAULT NULL::jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
    v walk_invites%rowtype;
    v_me uuid := auth.uid();
    v_station text := nullif(left(p_station, 80), '');
begin
    if v_me is null then raise exception 'not logged in'; end if;
    select * into v from public.walk_invites where id = p_id and (from_id = v_me or to_id = v_me);
    if not found then raise exception 'invite: not found'; end if;
    if v.status in ('declined', 'cancelled') then raise exception 'invite: closed'; end if;

    if p_action = 'accept' then
        if not ((v.status = 'pending' and v.to_id = v_me)
             or (v.status = 'reschedule' and v.last_by is distinct from v_me)) then
            raise exception 'invite: cannot accept';
        end if;
        if v.station is null and v_station is null then
            if v.status = 'pending' then raise exception 'invite: need station'; end if;
            update public.walk_invites set
                status      = 'pending',
                meet_at     = coalesce(v.proposed_at, v.meet_at),
                proposed_at = null,
                last_by     = v_me,
                updated_at  = now()
            where id = p_id;
        else
            update public.walk_invites set
                status      = 'accepted',
                meet_at     = case when v.status = 'reschedule' and v.proposed_at is not null then v.proposed_at else v.meet_at end,
                proposed_at = null,
                station     = coalesce(v.station, v_station),
                station_at  = coalesce(v.station_at, p_station_at),
                minutes     = coalesce(p_minutes, v.minutes),
                route       = coalesce(v.route, p_route),
                last_by     = v_me,
                updated_at  = now()
            where id = p_id;
        end if;
    elsif p_action = 'decline' then
        update public.walk_invites set status = 'declined', last_by = v_me, updated_at = now() where id = p_id;
    elsif p_action = 'reschedule' then
        if p_time is null or p_time < now() - interval '1 hour' or p_time > now() + interval '60 days' then
            raise exception 'invite: bad time';
        end if;
        update public.walk_invites set status = 'reschedule', proposed_at = p_time, last_by = v_me, updated_at = now()
        where id = p_id;
    elsif p_action = 'cancel' then
        if v.from_id <> v_me then raise exception 'invite: not yours'; end if;
        update public.walk_invites set status = 'cancelled', last_by = v_me, updated_at = now() where id = p_id;
    else
        raise exception 'invite: unknown action';
    end if;
    return (select status from public.walk_invites where id = p_id);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.are_friends(a uuid, b uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select exists (select 1 from public.friends where user_id = a and friend_id = b)
       and exists (select 1 from public.friends where user_id = b and friend_id = a);
$function$
;

CREATE OR REPLACE FUNCTION public.bot_answer_invite(p_tg_id bigint, p_id uuid, p_action text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
    if p_action not in ('accept', 'decline', 'cancel') then raise exception 'bot: bad action'; end if;
    perform public.bot_as(p_tg_id);
    return public.answer_invite(p_id, p_action);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.bot_as(p_tg_id bigint)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_user uuid;
begin
    select user_id into v_user from public.telegram_links where tg_id = p_tg_id;
    if v_user is null then raise exception 'bot: not linked'; end if;
    perform set_config('request.jwt.claims', json_build_object('sub', v_user, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', v_user::text, true);
    return v_user;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.bot_due_reminders()
 RETURNS SETOF uuid
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    update public.walk_invites set reminded_at = now()
    where status = 'accepted' and reminded_at is null
      and meet_at between now() + interval '100 minutes' and now() + interval '130 minutes'
    returning id
$function$
;

CREATE OR REPLACE FUNCTION public.bot_invite(p_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select jsonb_build_object(
        'id', i.id, 'status', i.status, 'meet_at', i.meet_at, 'proposed_at', i.proposed_at,
        'station', i.station, 'from_hint', i.from_hint, 'minutes', i.minutes,
        'params', i.params - 'startAt', 'has_route', i.route is not null,
        'route_km', i.params -> 'km', 'stops', coalesce(jsonb_array_length(case when jsonb_typeof(i.route) = 'array' then i.route end), 0),
        'last_by', i.last_by,
        'from', jsonb_build_object('id', i.from_id, 'username', pf.username, 'tg', tf.tg_id, 'notify', coalesce(tf.notify, false), 'remind', coalesce(tf.remind, false)),
        'to',   jsonb_build_object('id', i.to_id,   'username', pt.username, 'tg', tt.tg_id, 'notify', coalesce(tt.notify, false), 'remind', coalesce(tt.remind, false))
    )
    from public.walk_invites i
    join public.profiles pf on pf.id = i.from_id
    join public.profiles pt on pt.id = i.to_id
    left join public.telegram_links tf on tf.user_id = i.from_id
    left join public.telegram_links tt on tt.user_id = i.to_id
    where i.id = p_id
$function$
;

CREATE OR REPLACE FUNCTION public.bot_link(p_code text, p_tg_id bigint)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_user uuid;
begin
    delete from public.telegram_link_codes where code = p_code and expires_at >= now() returning user_id into v_user;
    if v_user is null then return null; end if;
    delete from public.telegram_links where tg_id = p_tg_id and user_id <> v_user;
    insert into public.telegram_links (user_id, tg_id) values (v_user, p_tg_id)
    on conflict (user_id) do update set tg_id = excluded.tg_id, linked_at = now();
    return (select username from public.profiles where id = v_user);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.bot_link_user(p_user uuid, p_tg_id bigint)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    delete from public.telegram_links where tg_id = p_tg_id and user_id <> p_user;
    insert into public.telegram_links (user_id, tg_id) values (p_user, p_tg_id)
    on conflict (user_id) do update set tg_id = excluded.tg_id, linked_at = now();
$function$
;

CREATE OR REPLACE FUNCTION public.bot_my_invites(p_tg_id bigint)
 RETURNS SETOF jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
    perform public.bot_as(p_tg_id);
    return query select to_jsonb(m) from public.my_invites() m;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.bot_secrets()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select coalesce(jsonb_object_agg(name, decrypted_secret), '{}'::jsonb)
    from vault.decrypted_secrets where name in ('tg_hook_secret', 'tg_webhook_secret')
$function$
;

CREATE OR REPLACE FUNCTION public.bot_settings(p_tg_id bigint, p_notify boolean DEFAULT NULL::boolean, p_remind boolean DEFAULT NULL::boolean, p_unlink boolean DEFAULT false)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
    perform public.bot_as(p_tg_id);
    if p_unlink then perform public.telegram_unlink(); else perform public.telegram_settings(p_notify, p_remind); end if;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.bot_whois(p_tg_id bigint)
 RETURNS TABLE(user_id uuid, username text, notify boolean, remind boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select t.user_id, p.username, t.notify, t.remind
    from public.telegram_links t join public.profiles p on p.id = t.user_id
    where t.tg_id = p_tg_id
$function$
;

CREATE OR REPLACE FUNCTION public.decline_friend(p_username text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    delete from public.friends f
    using public.profiles p
    where f.friend_id = auth.uid()
      and f.user_id = p.id
      and lower(p.username) = lower(p_username)
      and not exists (
          select 1 from public.friends m where m.user_id = auth.uid() and m.friend_id = p.id
      );
$function$
;

CREATE OR REPLACE FUNCTION public.delete_my_account()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end;
$function$
;

CREATE OR REPLACE FUNCTION public.email_for_login(p_username text, p_password text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare
    v_email text;
    v_hash  text;
    v_fails int;
begin
    select count(*) into v_fails
    from public.login_attempts
    where lower(username) = lower(p_username)
      and at > now() - interval '15 minutes';

    if v_fails >= 5 then
        raise exception 'too many attempts';
    end if;

    select u.email, u.encrypted_password
      into v_email, v_hash
    from auth.users u
    join public.profiles p on p.id = u.id
    where lower(p.username) = lower(p_username)
    limit 1;

    if v_hash is not null and v_hash = crypt(p_password, v_hash) then
        delete from public.login_attempts where lower(username) = lower(p_username);
        return v_email;
    end if;

    insert into public.login_attempts (username) values (p_username);
    delete from public.login_attempts where at < now() - interval '1 day';
    return null;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.friend_profile(p_username text)
 RETURNS TABLE(username text, bg_symbols text, show_routes boolean, friends_since timestamp with time zone, walks_count integer, walk_km numeric, friends_count integer, interests jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select p.username,
           p.bg_symbols,
           p.show_routes,
           (select greatest(max(f.created_at), max(g.created_at))
              from public.friends f, public.friends g
             where f.user_id = auth.uid() and f.friend_id = p.id
               and g.user_id = p.id and g.friend_id = auth.uid()),
           (select count(*)::int from public.walks w where w.user_id = p.id),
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
$function$
;

CREATE OR REPLACE FUNCTION public.friend_walks(p_username text)
 RETURNS TABLE(id uuid, kind text, title text, created_at timestamp with time zone, pace text, stops jsonb, plan jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select w.id,
           w.kind,
           w.title,
           w.created_at,
           w.params ->> 'pace',
           (select coalesce(jsonb_agg(jsonb_build_object('name', s.value -> 'name', 'at', s.value -> 'at')), '[]'::jsonb)
              from jsonb_array_elements(
                  case when jsonb_typeof(w.params #> '{route,legs}') = 'array'
                       then coalesce(w.params #> '{route,legs,0,stops}', '[]'::jsonb)
                       else coalesce(w.params #> '{route,stops}', '[]'::jsonb) end
              ) s
             where jsonb_typeof(s.value -> 'at') = 'array'),
           jsonb_build_object(
               'minutes', w.params #> '{route,plan,minutes}',
               'walkMin', w.params #> '{route,plan,walkMin}'
           )
    from public.walks w
    join public.profiles p on p.id = w.user_id
    where lower(p.username) = lower(p_username)
      and p.id <> auth.uid()
      and p.show_routes
      and public.are_friends(auth.uid(), p.id)
      and jsonb_typeof(w.params -> 'route') = 'object'
    order by w.created_at desc
    limit 30;
$function$
;

CREATE OR REPLACE FUNCTION public.friends_in_telegram()
 RETURNS SETOF text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select p.username from public.telegram_links t
    join public.profiles p on p.id = t.user_id
    where t.notify and public.are_friends(auth.uid(), t.user_id)
$function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
    v_name text := new.raw_user_meta_data ->> 'username';
begin
    if v_name is null or v_name !~ '^[a-zA-Z0-9_.]{3,20}$' then
        v_name := 'user_' || substr(replace(new.id::text, '-', ''), 1, 8);
    end if;
    insert into public.profiles (id, username, survey)
    values (new.id, v_name, new.raw_user_meta_data -> 'survey');
    return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.my_friends()
 RETURNS TABLE(username text, has_survey boolean, status text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    with mine as (
        select friend_id as other, created_at from public.friends where user_id = auth.uid()
    ),
    theirs as (
        select user_id as other, created_at from public.friends where friend_id = auth.uid()
    ),
    people as (
        select coalesce(m.other, t.other) as other,
               case when m.other is not null and t.other is not null then 'friend'
                    when t.other is not null then 'incoming'
                    else 'outgoing' end as status,
               greatest(m.created_at, t.created_at) as at
        from mine m
        full join theirs t on t.other = m.other
    )
    select p.username,
           (x.status = 'friend' and p.survey is not null),
           x.status
    from people x
    join public.profiles p on p.id = x.other
    order by case x.status when 'incoming' then 0 when 'friend' then 1 else 2 end, x.at desc;
$function$
;

CREATE OR REPLACE FUNCTION public.my_invites()
 RETURNS TABLE(id uuid, direction text, username text, avatar text, meet_at timestamp with time zone, proposed_at timestamp with time zone, proposed_by_me boolean, station text, station_at jsonb, from_hint jsonb, minutes jsonb, params jsonb, route jsonb, status text, updated_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select i.id,
           case when i.from_id = auth.uid() then 'out' else 'in' end,
           p.username,
           case when public.are_friends(auth.uid(), p.id) then p.avatar end,
           i.meet_at, i.proposed_at,
           (i.last_by = auth.uid()),
           i.station, i.station_at, i.from_hint, i.minutes, i.params, i.route,
           i.status, i.updated_at
    from public.walk_invites i
    join public.profiles p on p.id = case when i.from_id = auth.uid() then i.to_id else i.from_id end
    where (i.from_id = auth.uid() or i.to_id = auth.uid())
      and (i.meet_at > now() - interval '14 days' or i.updated_at > now() - interval '14 days')
    order by i.updated_at desc
    limit 50;
$function$
;

CREATE OR REPLACE FUNCTION public.my_telegram()
 RETURNS TABLE(linked boolean, notify boolean, remind boolean, linked_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select true, t.notify, t.remind, t.linked_at from public.telegram_links t where t.user_id = auth.uid()
    union all
    select false, null, null, null where not exists (select 1 from public.telegram_links where user_id = auth.uid())
$function$
;

CREATE OR REPLACE FUNCTION public.nick_taken_by_other(p_username text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select exists (
        select 1 from public.profiles
        where lower(username) = lower(p_username) and id <> auth.uid()
    );
$function$
;

CREATE OR REPLACE FUNCTION public.remove_friend(p_username text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    delete from public.friends f
    using public.profiles p
    where lower(p.username) = lower(p_username)
      and ((f.user_id = auth.uid() and f.friend_id = p.id)
        or (f.user_id = p.id and f.friend_id = auth.uid()));
$function$
;

CREATE OR REPLACE FUNCTION public.send_invite(p_username text, p_meet_at timestamp with time zone, p_station text, p_station_at jsonb, p_from_hint jsonb, p_minutes jsonb, p_params jsonb, p_route jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
    v_to uuid;
    v_id uuid;
begin
    if auth.uid() is null then raise exception 'not logged in'; end if;
    select p.id into v_to from public.profiles p where lower(p.username) = lower(p_username) limit 1;
    if v_to is null or v_to = auth.uid() or not public.are_friends(auth.uid(), v_to) then
        raise exception 'invite: only friends';
    end if;
    if (select count(*) from public.walk_invites
         where from_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then
        raise exception 'too many invites';
    end if;
    if p_meet_at < now() - interval '1 hour' or p_meet_at > now() + interval '60 days' then
        raise exception 'invite: bad time';
    end if;
    insert into public.walk_invites (from_id, to_id, meet_at, station, station_at, from_hint, minutes, params, route)
    values (auth.uid(), v_to, p_meet_at, nullif(left(p_station, 80), ''), p_station_at, p_from_hint,
            p_minutes, coalesce(p_params, '{}'::jsonb), p_route)
    returning id into v_id;
    return v_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.survey_for_username(p_username text)
 RETURNS TABLE(username text, survey jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select p.username,
           case when p.survey is null then null else jsonb_strip_nulls(jsonb_build_object(
               'cityInterests', p.survey -> 'cityInterests',
               'vibe',          p.survey -> 'vibe',
               'evening',       p.survey -> 'evening',
               'spending',      p.survey -> 'spending',
               'dislikes',      p.survey -> 'dislikes'
           )) end
    from public.profiles p
    where lower(p.username) = lower(p_username)
      and p.id <> auth.uid()
      and public.are_friends(auth.uid(), p.id)
    limit 1;
$function$
;

CREATE OR REPLACE FUNCTION public.telegram_link_code()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_code text;
begin
    if auth.uid() is null then raise exception 'not logged in'; end if;
    delete from public.telegram_link_codes where user_id = auth.uid() or expires_at < now();
    v_code := replace(gen_random_uuid()::text, '-', '');
    insert into public.telegram_link_codes (code, user_id) values (v_code, auth.uid());
    return v_code;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.telegram_settings(p_notify boolean DEFAULT NULL::boolean, p_remind boolean DEFAULT NULL::boolean)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    update public.telegram_links
       set notify = coalesce(p_notify, notify), remind = coalesce(p_remind, remind)
     where user_id = auth.uid();
$function$
;

CREATE OR REPLACE FUNCTION public.telegram_unlink()
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    delete from public.telegram_links where user_id = auth.uid();
$function$
;

CREATE OR REPLACE FUNCTION public.tg_hook(p_body jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_url text; v_secret text;
begin
    begin
        select decrypted_secret into v_url    from vault.decrypted_secrets where name = 'tg_hook_url';
        select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'tg_hook_secret';
    exception when others then return;
    end;
    if v_url is null or v_secret is null then return; end if;
    begin
        perform net.http_post(
            url     := v_url,
            body    := p_body,
            headers := jsonb_build_object('Content-Type', 'application/json', 'x-tochka-hook', v_secret),
            timeout_milliseconds := 20000
        );
    exception when others then
        raise warning 'tg_hook: %', sqlerrm;
    end;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.username_taken(p_username text)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
    select exists (
        select 1 from public.profiles
        where lower(username) = lower(p_username)
    );
$function$
;

CREATE OR REPLACE FUNCTION public.walk_invites_tg()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
    if tg_op = 'INSERT' then
        perform public.tg_hook(jsonb_build_object('kind', 'invite', 'id', new.id, 'event', 'new'));
    elsif new.status is distinct from old.status
       or new.proposed_at is distinct from old.proposed_at
       or (new.route is not null and old.route is null) then
        perform public.tg_hook(jsonb_build_object('kind', 'invite', 'id', new.id, 'event', new.status));
    end if;
    return new;
end;
$function$
;

-- ===== права на функции =====

revoke all on function public.add_friend(p_username text) from public, anon, authenticated;
grant execute on function public.add_friend(p_username text) to authenticated;
revoke all on function public.answer_invite(p_id uuid, p_action text, p_time timestamp with time zone, p_station text, p_station_at jsonb, p_minutes jsonb, p_route jsonb) from public, anon, authenticated;
grant execute on function public.answer_invite(p_id uuid, p_action text, p_time timestamp with time zone, p_station text, p_station_at jsonb, p_minutes jsonb, p_route jsonb) to authenticated;
revoke all on function public.are_friends(a uuid, b uuid) from public, anon, authenticated;
revoke all on function public.bot_answer_invite(p_tg_id bigint, p_id uuid, p_action text) from public, anon, authenticated;
revoke all on function public.bot_as(p_tg_id bigint) from public, anon, authenticated;
revoke all on function public.bot_due_reminders() from public, anon, authenticated;
revoke all on function public.bot_invite(p_id uuid) from public, anon, authenticated;
revoke all on function public.bot_link(p_code text, p_tg_id bigint) from public, anon, authenticated;
revoke all on function public.bot_link_user(p_user uuid, p_tg_id bigint) from public, anon, authenticated;
revoke all on function public.bot_my_invites(p_tg_id bigint) from public, anon, authenticated;
revoke all on function public.bot_secrets() from public, anon, authenticated;
revoke all on function public.bot_settings(p_tg_id bigint, p_notify boolean, p_remind boolean, p_unlink boolean) from public, anon, authenticated;
revoke all on function public.bot_whois(p_tg_id bigint) from public, anon, authenticated;
revoke all on function public.decline_friend(p_username text) from public, anon, authenticated;
grant execute on function public.decline_friend(p_username text) to authenticated;
revoke all on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;
revoke all on function public.email_for_login(p_username text, p_password text) from public, anon, authenticated;
grant execute on function public.email_for_login(p_username text, p_password text) to anon;
revoke all on function public.friend_profile(p_username text) from public, anon, authenticated;
grant execute on function public.friend_profile(p_username text) to authenticated;
revoke all on function public.friend_walks(p_username text) from public, anon, authenticated;
grant execute on function public.friend_walks(p_username text) to authenticated;
revoke all on function public.friends_in_telegram() from public, anon, authenticated;
grant execute on function public.friends_in_telegram() to authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.my_friends() from public, anon, authenticated;
grant execute on function public.my_friends() to authenticated;
revoke all on function public.my_invites() from public, anon, authenticated;
grant execute on function public.my_invites() to authenticated;
revoke all on function public.my_telegram() from public, anon, authenticated;
grant execute on function public.my_telegram() to authenticated;
revoke all on function public.nick_taken_by_other(p_username text) from public, anon, authenticated;
grant execute on function public.nick_taken_by_other(p_username text) to authenticated;
revoke all on function public.remove_friend(p_username text) from public, anon, authenticated;
grant execute on function public.remove_friend(p_username text) to authenticated;
revoke all on function public.send_invite(p_username text, p_meet_at timestamp with time zone, p_station text, p_station_at jsonb, p_from_hint jsonb, p_minutes jsonb, p_params jsonb, p_route jsonb) from public, anon, authenticated;
grant execute on function public.send_invite(p_username text, p_meet_at timestamp with time zone, p_station text, p_station_at jsonb, p_from_hint jsonb, p_minutes jsonb, p_params jsonb, p_route jsonb) to authenticated;
revoke all on function public.survey_for_username(p_username text) from public, anon, authenticated;
grant execute on function public.survey_for_username(p_username text) to authenticated;
revoke all on function public.telegram_link_code() from public, anon, authenticated;
grant execute on function public.telegram_link_code() to authenticated;
revoke all on function public.telegram_settings(p_notify boolean, p_remind boolean) from public, anon, authenticated;
grant execute on function public.telegram_settings(p_notify boolean, p_remind boolean) to authenticated;
revoke all on function public.telegram_unlink() from public, anon, authenticated;
grant execute on function public.telegram_unlink() to authenticated;
revoke all on function public.tg_hook(p_body jsonb) from public, anon, authenticated;
revoke all on function public.username_taken(p_username text) from public, anon, authenticated;
grant execute on function public.username_taken(p_username text) to anon;
revoke all on function public.walk_invites_tg() from public, anon, authenticated;
grant execute on function public.walk_invites_tg() to anon;
grant execute on function public.walk_invites_tg() to authenticated;

-- ===== триггеры =====

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();
CREATE TRIGGER walk_invites_tg AFTER INSERT OR UPDATE ON public.walk_invites FOR EACH ROW EXECUTE FUNCTION walk_invites_tg();

-- ===== расписание pg_cron =====

select cron.schedule('tochka-tg-remind', '*/10 * * * *', 'select public.tg_hook(''{"kind":"remind"}''::jsonb)');