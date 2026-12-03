-- VILLE • Frente 2: dados de contratos e cobranças são gerenciais.
-- Corretores seguem com acesso a imóveis, contatos, CRM e visitas,
-- mas não a valores de locação/cobranças do portfólio inteiro.
drop policy if exists rental_read on public.rental_contracts;
create policy rental_read on public.rental_contracts
for select to authenticated
using ((select app_private.tenant_can_manage(tenant_id)));

drop policy if exists charges_read on public.rent_charges;
create policy charges_read on public.rent_charges
for select to authenticated
using ((select app_private.tenant_can_manage(tenant_id)));
