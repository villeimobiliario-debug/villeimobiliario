-- VILLE | Frente 2 | CRM profissional, histórico e distribuição de interessados.
-- Alterações aditivas. Nenhum lead ou usuário existente é excluído.
alter table public.leads
 add column if not exists assigned_to uuid,
 add column if not exists next_action_at timestamptz,
 add column if not exists priority text not null default 'normal';

alter table public.leads
 add constraint leads_priority_check check (priority in ('low','normal','high')),
 add constraint leads_assignee_same_tenant_fkey foreign key (tenant_id,assigned_to)
  references public.tenant_members(tenant_id,user_id) on delete set null (assigned_to);

create index if not exists leads_tenant_assignee_idx
 on public.leads(tenant_id,assigned_to,stage,created_at desc);

create table if not exists public.lead_activities(
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.tenants(id) on delete cascade,
 lead_id uuid not null,
 event_kind text not null check(event_kind in ('created','stage','assigned','note','task')),
 description text not null check(char_length(trim(description)) between 1 and 2000),
 due_at timestamptz,
 status text not null default 'open' check(status in ('open','done')),
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 completed_at timestamptz,
 constraint lead_activities_tenant_fkey foreign key (lead_id,tenant_id)
  references public.leads(id,tenant_id) on delete cascade,
 constraint lead_activities_task_due_check check(event_kind<>'task' or due_at is not null)
);
create index if not exists lead_activities_tenant_lead_created_idx
 on public.lead_activities(tenant_id,lead_id,created_at desc);
create index if not exists lead_activities_due_idx
 on public.lead_activities(tenant_id,status,due_at) where event_kind='task';

alter table public.lead_activities enable row level security;
revoke all on public.lead_activities from public,anon,authenticated;
grant select,insert,update on public.lead_activities to authenticated;
create policy lead_activities_read on public.lead_activities
 for select to authenticated
 using ((select app_private.tenant_can_use(tenant_id)));
create policy lead_activities_insert on public.lead_activities
 for insert to authenticated
 with check (
  (select app_private.tenant_can_use(tenant_id))
  and created_by=(select auth.uid())
  and event_kind in ('note','task')
 );
create policy lead_activities_complete on public.lead_activities
 for update to authenticated
 using ((select app_private.tenant_can_use(tenant_id)) and event_kind='task'
  and (created_by=(select auth.uid()) or (select app_private.tenant_can_manage(tenant_id))))
 with check ((select app_private.tenant_can_use(tenant_id)) and event_kind='task'
  and (created_by=(select auth.uid()) or (select app_private.tenant_can_manage(tenant_id))));

-- Impedir que alterações do cliente transformem eventos em registros falsos,
-- ou movam tarefas entre imobiliárias e oportunidades.
create or replace function app_private.lock_lead_activity_identity()
 returns trigger language plpgsql set search_path='' as $$
begin
 if (new.id,new.tenant_id,new.lead_id,new.event_kind,new.description,new.due_at,new.created_by,new.created_at)
 is distinct from (old.id,old.tenant_id,old.lead_id,old.event_kind,old.description,old.due_at,old.created_by,old.created_at)
 then raise exception 'Os dados da atividade não podem ser alterados' using errcode='42501';
 end if;
 if old.event_kind<>'task' then raise exception 'Somente tarefas podem ser concluídas' using errcode='42501';end if;
 if old.status='done' and new.status<>'done' then raise exception 'Uma tarefa concluída não pode ser reaberta' using errcode='22023'; end if;
 new.completed_at=case when new.status='done' then coalesce(old.completed_at,now()) else null end;
 return new;
end;$$;
create trigger lead_activities_identity before update on public.lead_activities
 for each row execute function app_private.lock_lead_activity_identity();

create table if not exists public.lead_routing_settings(
 tenant_id uuid primary key references public.tenants(id) on delete cascade,
 enabled boolean not null default false,
 updated_at timestamptz not null default now(),
 updated_by uuid references auth.users(id)
);
alter table public.lead_routing_settings enable row level security;
revoke all on public.lead_routing_settings from public,anon,authenticated;
grant select,insert,update on public.lead_routing_settings to authenticated;
create policy routing_settings_read on public.lead_routing_settings
 for select to authenticated using ((select app_private.tenant_can_use(tenant_id)));
create policy routing_settings_insert on public.lead_routing_settings
 for insert to authenticated with check ((select app_private.tenant_can_manage(tenant_id))
 and updated_by=(select auth.uid()));
create policy routing_settings_update on public.lead_routing_settings
 for update to authenticated using ((select app_private.tenant_can_manage(tenant_id)))
 with check ((select app_private.tenant_can_manage(tenant_id)) and updated_by=(select auth.uid()));

-- Só leads captados pela vitrine entram na distribuição automática, se ligada.
-- Critério simples e verificável: agente com menos leads não concluídos.
create or replace function app_private.route_new_website_lead()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.source<>'site' or new.assigned_to is not null
  or not exists(select 1 from public.lead_routing_settings rs
                where rs.tenant_id=new.tenant_id and rs.enabled) then
  return new;
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('ville-lead-route:'||new.tenant_id::text));
 select member.user_id into new.assigned_to
 from public.tenant_members member
 left join public.leads l
  on l.tenant_id=member.tenant_id and l.assigned_to=member.user_id
  and l.stage not in ('won','lost')
 where member.tenant_id=new.tenant_id and member.role='agent'
 group by member.user_id
 order by count(l.id),member.user_id
 limit 1;
 return new;
end;$$;
create trigger leads_auto_route before insert on public.leads
 for each row execute function app_private.route_new_website_lead();

-- Histórico imutável gravado pelo próprio banco ao criar, mover ou atribuir.
create or replace function app_private.log_lead_activity()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
  insert into public.lead_activities(tenant_id,lead_id,event_kind,description,created_by)
  values(new.tenant_id,new.id,'created',
   case when new.source='site' then 'Interessado recebido pelo site' else 'Oportunidade cadastrada' end,
   auth.uid());
  if new.assigned_to is not null then
   insert into public.lead_activities(tenant_id,lead_id,event_kind,description,created_by)
   values(new.tenant_id,new.id,'assigned','Responsável pelo atendimento definido',auth.uid());
  end if;
 elsif tg_op='UPDATE' then
  if new.stage is distinct from old.stage then
   insert into public.lead_activities(tenant_id,lead_id,event_kind,description,created_by)
   values(new.tenant_id,new.id,'stage',
    'Etapa alterada: '||old.stage||' → '||new.stage,auth.uid());
  end if;
  if new.assigned_to is distinct from old.assigned_to then
   insert into public.lead_activities(tenant_id,lead_id,event_kind,description,created_by)
   values(new.tenant_id,new.id,'assigned',
    case when new.assigned_to is null then 'Atendimento sem responsável'
     else 'Responsável pelo atendimento atualizado' end,auth.uid());
  end if;
 end if;
 return new;
end;$$;
create trigger leads_activity_audit after insert or update of stage,assigned_to on public.leads
 for each row execute function app_private.log_lead_activity();

comment on table public.lead_activities is 'Histórico e tarefas do CRM, isolados por imobiliária';
comment on table public.lead_routing_settings is 'Distribuição automática opcional de leads da vitrine para corretores ativos';
