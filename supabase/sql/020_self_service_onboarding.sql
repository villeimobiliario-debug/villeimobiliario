-- VILLE Frente 4: cadastro self-service de imobiliárias, atomicidade e verificação por e-mail.
-- Nunca utilizar funções administrativas para provisionamento público.

create table if not exists app_private.self_service_registrations (
 user_id uuid primary key references auth.users(id) on delete cascade,
 tenant_id uuid not null unique references public.tenants(id) on delete cascade,
 created_at timestamptz not null default now()
);
alter table app_private.self_service_registrations enable row level security;
revoke all on app_private.self_service_registrations from public,anon,authenticated;

create or replace function app_private.self_service_provision_impl(
 p_name text,p_contact_name text,p_phone text,p_slug text,p_plan_id uuid
) returns uuid
language plpgsql volatile security definer set search_path=''
as $$
declare
 v_user uuid:=auth.uid();
 v_email text;
 v_tenant uuid;
 v_start timestamptz:=now();
 v_trial integer;
 v_grace integer;
 v_name text:=trim(coalesce(p_name,''));
 v_contact text:=trim(coalesce(p_contact_name,''));
 v_slug text:=lower(trim(coalesce(p_slug,'')));
 v_phone text:=pg_catalog.regexp_replace(coalesce(p_phone,''),'[^0-9]','','g');
begin
 if v_user is null then
  raise exception 'Faça login para cadastrar sua imobiliária' using errcode='42501';
 end if;
 -- Evita criação simultânea pelo mesmo usuário.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('ville-registration:'||v_user::text));
 select s.tenant_id into v_tenant from app_private.self_service_registrations s
 where s.user_id=v_user;
 if v_tenant is not null then return v_tenant; end if;

 select lower(trim(u.email)) into v_email from auth.users u
 where u.id=v_user and u.email_confirmed_at is not null
 and u.deleted_at is null and u.is_anonymous is not true;
 if v_email is null then
  raise exception 'Confirme seu e-mail antes de cadastrar a imobiliária' using errcode='42501';
 end if;
 if exists(select 1 from public.tenant_members where user_id=v_user) then
  raise exception 'Esta conta já está vinculada a uma imobiliária. Entre no painel para continuar.' using errcode='23505';
 end if;
 if exists(select 1 from public.tenants where lower(contact_email)=v_email) then
  raise exception 'Já existe uma imobiliária cadastrada com este e-mail. Utilize o acesso existente ou contate o suporte.' using errcode='23505';
 end if;
 if char_length(v_name) not between 2 and 160 or char_length(v_contact) not between 2 and 120 then
  raise exception 'Informe o nome da imobiliária e do responsável' using errcode='22023';
 end if;
 if v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) not between 3 and 63
 or v_slug in ('admin','painel','entrar','cadastro','planos','vitrine','app','ville','suporte','api','www') then
  raise exception 'Identificador da imobiliária inválido ou reservado' using errcode='22023';
 end if;
 if v_phone<>'' and char_length(v_phone) not between 10 and 15 then
  raise exception 'Informe um telefone válido com DDD ou deixe o campo em branco' using errcode='22023';
 end if;
 if p_plan_id is null or not exists(
  select 1 from public.subscription_plans where id=p_plan_id and active=true
 ) then raise exception 'Selecione um plano válido e disponível' using errcode='22023';end if;
 select ps.trial_days,ps.grace_days into v_trial,v_grace
 from public.platform_settings ps where ps.singleton=true;
 if v_trial is null or v_trial<=0 then
  raise exception 'O teste gratuito não está disponível no momento' using errcode='22023';
 end if;
 if exists(select 1 from public.tenants where slug=v_slug) then
  raise exception 'Este endereço já está em uso. Escolha outro identificador.' using errcode='23505';
 end if;

 insert into public.tenants(name,slug,state,contact_name,contact_email,contact_phone)
 values(v_name,v_slug,'enabled',v_contact,v_email,nullif(v_phone,''))
 returning id into v_tenant;
 insert into public.tenant_members(tenant_id,user_id,role)
 values(v_tenant,v_user,'owner');
 insert into public.subscriptions(tenant_id,plan_id,status,trial_started_at,trial_ends_at,next_due_on,grace_days)
 values(v_tenant,p_plan_id,'trial',v_start,v_start+pg_catalog.make_interval(days=>v_trial),
  (v_start+pg_catalog.make_interval(days=>v_trial))::date,coalesce(v_grace,0));
 insert into public.tenant_websites(tenant_id,site_name,whatsapp,updated_by,is_published)
 values(v_tenant,v_name,nullif(v_phone,''),v_user,false);
 insert into app_private.self_service_registrations(user_id,tenant_id)
 values(v_user,v_tenant);
 insert into public.audit_events(actor_id,tenant_id,action,entity_type,entity_id,details)
 values(v_user,v_tenant,'tenant.created_self_service','tenant',v_tenant::text,
  pg_catalog.jsonb_build_object('plan_id',p_plan_id,'trial_days',v_trial));
 return v_tenant;
end;$$;
revoke all on function app_private.self_service_provision_impl(text,text,text,text,uuid) from public,anon,authenticated;
grant execute on function app_private.self_service_provision_impl(text,text,text,text,uuid) to authenticated;

create or replace function public.self_service_provision(
 p_name text,p_contact_name text,p_phone text,p_slug text,p_plan_id uuid
) returns uuid
language sql volatile security invoker set search_path=''
as $$
 select app_private.self_service_provision_impl(p_name,p_contact_name,p_phone,p_slug,p_plan_id)
$$;
revoke all on function public.self_service_provision(text,text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.self_service_provision(text,text,text,text,uuid) to authenticated;

create or replace function public.public_active_plans()
returns jsonb
language sql stable security definer set search_path=''
as $$
 select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
 'id',p.id,'name',p.name,'monthly_price_cents',p.monthly_price_cents
 ) order by p.monthly_price_cents,p.name),'[]'::jsonb)
 from public.subscription_plans p where p.active=true;
$$;
revoke all on function public.public_active_plans() from public,anon,authenticated;
grant execute on function public.public_active_plans() to anon,authenticated;
