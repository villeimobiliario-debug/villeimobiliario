-- VILLE | Frente 2 | cadastro avançado de imóveis e perfil de busca.
-- Dados opcionais e sem alteração de registros legados.
alter table public.properties
 add column if not exists listing_code text,
 add column if not exists postal_code text,
 add column if not exists condominium_fee_cents bigint,
 add column if not exists iptu_monthly_cents bigint,
 add column if not exists video_url text,
 add column if not exists virtual_tour_url text;
alter table public.properties
 add constraint properties_listing_code_format check(listing_code is null or listing_code ~ '^[A-Z0-9][A-Z0-9-]{2,29}$'),
 add constraint properties_postal_code_format check(postal_code is null or postal_code ~ '^[0-9]{8}$'),
 add constraint properties_condominium_nonnegative check(condominium_fee_cents is null or condominium_fee_cents>=0),
 add constraint properties_iptu_nonnegative check(iptu_monthly_cents is null or iptu_monthly_cents>=0),
 add constraint properties_video_url_format check(video_url is null or (length(video_url)<=500 and video_url ~ '^https://[^[:space:]]+$')),
 add constraint properties_tour_url_format check(virtual_tour_url is null or (length(virtual_tour_url)<=500 and virtual_tour_url ~ '^https://[^[:space:]]+$'));
create unique index if not exists properties_listing_code_unique
 on public.properties(tenant_id,listing_code) where listing_code is not null;

create table if not exists public.contact_search_profiles(
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.tenants(id) on delete cascade,
 contact_id uuid not null,
 purpose text not null default 'sale' check(purpose in ('sale','rent')),
 city text check(city is null or char_length(city)<=100),
 neighborhood text check(neighborhood is null or char_length(neighborhood)<=120),
 property_type text check(property_type is null or property_type in ('house','apartment','land','commercial','rural','other')),
 max_price_cents bigint check(max_price_cents is null or max_price_cents>0),
 bedrooms_min smallint check(bedrooms_min is null or bedrooms_min between 0 and 30),
 notes text check(notes is null or char_length(notes)<=1000),
 created_by uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(tenant_id,contact_id),
 constraint contact_profile_same_tenant_fkey foreign key(contact_id,tenant_id)
  references public.contacts(id,tenant_id) on delete cascade
);
create index if not exists contact_search_profiles_tenant_idx
 on public.contact_search_profiles(tenant_id,created_at desc);
alter table public.contact_search_profiles enable row level security;
revoke all on public.contact_search_profiles from public,anon,authenticated;
grant select,insert,update,delete on public.contact_search_profiles to authenticated;
create policy contact_profiles_select on public.contact_search_profiles
 for select to authenticated using ((select app_private.tenant_can_use(tenant_id)));
create policy contact_profiles_insert on public.contact_search_profiles
 for insert to authenticated with check
 ((select app_private.tenant_can_use(tenant_id)) and created_by=(select auth.uid()));
create policy contact_profiles_update on public.contact_search_profiles
 for update to authenticated using ((select app_private.tenant_can_use(tenant_id)))
 with check ((select app_private.tenant_can_use(tenant_id)));
create policy contact_profiles_delete on public.contact_search_profiles
 for delete to authenticated using ((select app_private.tenant_can_manage(tenant_id)));

create or replace function app_private.lock_contact_profile_identity()
returns trigger language plpgsql set search_path='' as $$
begin
 if (new.id,new.tenant_id,new.contact_id,new.created_by,new.created_at)
 is distinct from (old.id,old.tenant_id,old.contact_id,old.created_by,old.created_at)
 then raise exception 'Identidade do perfil de busca não pode ser alterada' using errcode='42501';end if;
 new.updated_at=now();return new;
end;$$;
create trigger contact_profile_identity before update on public.contact_search_profiles
 for each row execute function app_private.lock_contact_profile_identity();

-- Ordem das fotos: atualiza todas as posições em uma transação autorizada.
create or replace function public.agency_reorder_property_photos(
 p_property_id uuid,p_image_ids uuid[]
) returns boolean language plpgsql security definer set search_path='' as $$
declare v_tenant uuid;v_count integer;v_unique integer;
begin
 select tenant_id into v_tenant from public.properties where id=p_property_id;
 if v_tenant is null or not app_private.tenant_can_manage(v_tenant) then
  raise exception 'Sem permissão para ordenar fotos' using errcode='42501';
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('ville-photo-order:'||p_property_id::text));
 select count(*) into v_count from public.property_images where property_id=p_property_id and tenant_id=v_tenant;
 select count(distinct value) into v_unique from pg_catalog.unnest(p_image_ids) as value;
 if p_image_ids is null or pg_catalog.cardinality(p_image_ids)<>v_count or v_unique<>v_count
  or exists(select 1 from pg_catalog.unnest(p_image_ids) u(id) where
    not exists(select 1 from public.property_images i where i.id=u.id and i.property_id=p_property_id and i.tenant_id=v_tenant))
 then raise exception 'A lista deve conter exatamente as fotos atuais do imóvel' using errcode='22023';end if;
 update public.property_images i set position=(ordered.ordinal-1)::smallint
 from pg_catalog.unnest(p_image_ids) with ordinality as ordered(image_id,ordinal)
 where i.id=ordered.image_id and i.property_id=p_property_id and i.tenant_id=v_tenant;
 return true;
end;$$;
revoke all on function public.agency_reorder_property_photos(uuid,uuid[]) from public,anon,authenticated;
grant execute on function public.agency_reorder_property_photos(uuid,uuid[]) to authenticated;
