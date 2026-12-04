-- VILLE Frente 2: contratos podem gerar as cobranças de toda a vigência.
-- Limite técnico de 240 meses (20 anos) protege contra datas inválidas.
create or replace function app_private.generate_rent_charges_for_contract(p_contract public.rental_contracts)
returns integer language plpgsql security definer set search_path='' as $$
declare
 i integer;v_start_month date;v_end_month date;v_month date;v_due date;v_added integer;v_total integer:=0;
begin
 if p_contract.status<>'active' then return 0;end if;
 v_start_month=pg_catalog.date_trunc('month',p_contract.start_on)::date;
 v_end_month=pg_catalog.date_trunc('month',p_contract.end_on)::date;
 if v_end_month>(v_start_month+pg_catalog.make_interval(months=>239))::date then
  raise exception 'Contrato com vigência superior a 240 meses não suportado'
  using errcode='22023';
 end if;
 for i in 0..239 loop
  v_month=(v_start_month+pg_catalog.make_interval(months=>i))::date;
  exit when v_month>v_end_month;
  v_due=pg_catalog.make_date(pg_catalog.extract(year from v_month)::integer,
   pg_catalog.extract(month from v_month)::integer,p_contract.due_day);
  if v_due>=p_contract.start_on and v_due<=p_contract.end_on then
   insert into public.rent_charges(tenant_id,contract_id,due_on,amount_cents,created_by)
   values(p_contract.tenant_id,p_contract.id,v_due,p_contract.monthly_rent_cents,p_contract.created_by)
   on conflict(tenant_id,contract_id,due_on) do nothing;
   get diagnostics v_added=row_count;
   v_total=v_total+v_added;
  end if;
 end loop;
 return v_total;
end;$$;
revoke all on function app_private.generate_rent_charges_for_contract(public.rental_contracts) from public,anon,authenticated;

create or replace function app_private.schedule_rent_charges()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='active' and (tg_op='INSERT' or old.status is distinct from 'active') then
  perform app_private.generate_rent_charges_for_contract(new);
 end if;
 return new;
end;$$;

-- Reprocessamento idempotente: permite a gestores completar contratos já ativos,
-- sem alterar qualquer parcela paga ou lançar duplicações.
create or replace function public.agency_generate_contract_charges(p_contract_id uuid)
returns integer language plpgsql security definer set search_path='' as $$
declare v_contract public.rental_contracts;
begin
 select * into v_contract from public.rental_contracts where id=p_contract_id for update;
 if v_contract.id is null or not app_private.tenant_can_manage(v_contract.tenant_id)
 then raise exception 'Contrato não autorizado' using errcode='42501';end if;
 if v_contract.status<>'active' then
  raise exception 'Somente contratos ativos podem gerar cobranças' using errcode='22023';
 end if;
 return app_private.generate_rent_charges_for_contract(v_contract);
end;$$;
revoke all on function public.agency_generate_contract_charges(uuid) from public,anon,authenticated;
grant execute on function public.agency_generate_contract_charges(uuid) to authenticated;
