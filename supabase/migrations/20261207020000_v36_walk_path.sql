-- линия пути для миниатюры (без первого перехода от старта), дописывается после сохранения прогулки
create or replace function public.set_walk_path(p_walk uuid, p_path jsonb)
returns void
language sql
security definer
set search_path = public
as $$
    update public.walks
       set params = jsonb_set(params, '{route,path}', p_path)
     where id = p_walk and user_id = auth.uid()
       and jsonb_typeof(params -> 'route') = 'object'
       and jsonb_typeof(p_path) = 'array' and jsonb_array_length(p_path) <= 80
       and length(p_path::text) < 4000;
$$;
grant execute on function public.set_walk_path(uuid, jsonb) to authenticated;
