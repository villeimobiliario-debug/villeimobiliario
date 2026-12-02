-- VILLE | 019 - Geração de descrições com IA sem créditos avulsos.
-- Registros privados de uso: 100 gerações mensais por imobiliária, até 5 por minuto.
-- Tentativas com erro não consomem franquia; pendências antigas expiram da contagem.
create table if not exists app_private.property_ai_generations(
 id uuid primary key,
 tenant_id uuid not null references public.tenants(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 state text not null default 'pending' check(state in ('pending','completed','failed')),
 created_at timestamptz not null default now(),
 finished_at timestamptz
);
create index if not exists property_ai_usage_tenant_period_idx
 on app_private.property_ai_generations(tenant_id,created_at desc,state);
alter table app_private.property_ai_generations enable row level security;
revoke all on app_private.property_ai_generations from public,anon,authenticated;

create or replace function public.property_ai_description_claim(
 p_tenant_id uuid,p_request_id uuid
) returns jsonb
language plpgsql volatile security definer set search_path=''
as $$
declare v_used integer;v_recent integer;v_start timestamptz;v_user uuid;
begin
 v_user=auth.uid();
 if v_user is null or p_tenant_id is null or p_request_id is null then
  raise exception 'Acesso não autorizado' using errcode='42501';
 end if;
 if not app_private.tenant_can_manage(p_tenant_id) then
  raise exception 'Somente proprietários ou gestores podem gerar descrições' using errcode='42501';
 end if;
 -- Reserva serializada por imobiliária: evita ultrapassar a franquia por concorrência.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('ville_ai:'||p_tenant_id::text));
 v_start=date_trunc('month',now() at time zone 'UTC') at time zone 'UTC';
 select count(*) into v_used
 from app_private.property_ai_generations
 where tenant_id=p_tenant_id and created_at>=v_start
 and (state='completed' or (state='pending' and created_at>now()-interval '10 minutes'));
 if v_used>=100 then
  return pg_catalog.jsonb_build_object('ok',false,'reason','monthly_limit');
 end if;
 select count(*) into v_recent
 from app_private.property_ai_generations
 where tenant_id=p_tenant_id and created_at>now()-interval '1 minute';
 if v_recent>=5 then
  return pg_catalog.jsonb_build_object('ok',false,'reason','rate_limit');
 end if;
 insert into app_private.property_ai_generations(id,tenant_id,user_id)
 values(p_request_id,p_tenant_id,v_user);
 return pg_catalog.jsonb_build_object('ok',true);
end;$$;
revoke all on function public.property_ai_description_claim(uuid,uuid) from public,anon,authenticated;
grant execute on function public.property_ai_description_claim(uuid,uuid) to authenticated;

-- Apenas a Edge Function (service_role) finaliza as tentativas.
create or replace function public.property_ai_description_finish(
 p_request_id uuid,p_succeeded boolean
) returns boolean
language plpgsql volatile security definer set search_path=''
as $$
begin
 if p_request_id is null or p_succeeded is null then return false;end if;
 update app_private.property_ai_generations
 set state=case when p_succeeded then 'completed' else 'failed' end,finished_at=now()
 where id=p_request_id and state='pending';
 return found;
end;$$;
revoke all on function public.property_ai_description_finish(uuid,boolean) from public,anon,authenticated;
grant execute on function public.property_ai_description_finish(uuid,boolean) to service_role;
