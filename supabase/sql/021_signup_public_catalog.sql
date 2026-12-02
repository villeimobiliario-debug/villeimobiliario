-- Página comercial: expor apenas planos ativos e duração de teste, sem revelar dados administrativos.
create or replace function public.signup_catalog()
returns jsonb language sql stable security definer set search_path=''
as $$
 select pg_catalog.jsonb_build_object(
 'plans',coalesce((select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
 'id',p.id,'name',p.name,'monthly_price_cents',p.monthly_price_cents
 ) order by p.monthly_price_cents,p.name) from public.subscription_plans p where p.active=true),'[]'::jsonb),
 'trial_days',(select s.trial_days from public.platform_settings s where s.singleton=true)
 )
$$;
revoke all on function public.signup_catalog() from public,anon,authenticated;
grant execute on function public.signup_catalog() to anon,authenticated;