-- Leitura comercial restrita ao proprietário ou gestor da própria imobiliária.
create or replace function app_private.agency_subscription_details_impl(p_tenant_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.tenant_members m
 where m.tenant_id=p_tenant_id and m.user_id=auth.uid() and m.role in ('owner','manager')) then
  raise exception 'Acesso à assinatura não autorizado' using errcode='42501';
 end if;
 return jsonb_build_object(
 'server_now',now(),
 'subscription',(select jsonb_build_object('plan_id',s.plan_id,'status',s.status,'trial_started_at',s.trial_started_at,'trial_ends_at',s.trial_ends_at,'next_due_on',s.next_due_on,'paid_until',s.paid_until,'grace_days',s.grace_days,'plan_name',p.name,'monthly_price_cents',p.monthly_price_cents) from public.subscriptions s join public.subscription_plans p on p.id=s.plan_id where s.tenant_id=p_tenant_id),
 'plans',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'monthly_price_cents',p.monthly_price_cents) order by p.monthly_price_cents,p.name) from public.subscription_plans p where p.active),'[]'::jsonb),
 'payment_method',(select jsonb_build_object('type','manual_pix','pix_key',nullif(trim(pix_key),''),'pix_recipient',nullif(trim(pix_recipient),'')) from public.platform_settings where singleton=true),
 'invoices',coalesce((select jsonb_agg(to_jsonb(i) order by i.due_on desc) from (select id,cycle_start,cycle_end,due_on,amount_cents,status from public.invoices where tenant_id=p_tenant_id order by due_on desc limit 100) i),'[]'::jsonb),
 'payments',coalesce((select jsonb_agg(to_jsonb(p) order by p.submitted_at desc) from (select invoice_id,amount_cents,state,submitted_at,reviewed_at from public.payments where tenant_id=p_tenant_id order by submitted_at desc limit 100) p),'[]'::jsonb),
 'invoice_count',(select count(*) from public.invoices where tenant_id=p_tenant_id),
 'payment_count',(select count(*) from public.payments where tenant_id=p_tenant_id));
end;$$;
revoke all on function app_private.agency_subscription_details_impl(uuid) from public,anon,authenticated;
grant execute on function app_private.agency_subscription_details_impl(uuid) to authenticated;
create or replace function public.agency_subscription_details(p_tenant_id uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select app_private.agency_subscription_details_impl(p_tenant_id)
$$;
revoke all on function public.agency_subscription_details(uuid) from public,anon,authenticated;
grant execute on function public.agency_subscription_details(uuid) to authenticated;
