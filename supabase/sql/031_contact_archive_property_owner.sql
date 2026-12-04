-- VILLE: arquivamento reversível e vínculo cadastral de proprietário.
alter table public.contacts add column if not exists archived boolean not null default false;
alter table public.properties add column if not exists owner_contact_id uuid;
alter table public.properties add constraint properties_owner_same_tenant_fk foreign key(owner_contact_id,tenant_id) references public.contacts(id,tenant_id);
create index if not exists properties_owner_contact_idx on public.properties(tenant_id,owner_contact_id) where owner_contact_id is not null;
create index if not exists contacts_active_idx on public.contacts(tenant_id,archived,created_at desc);
create or replace function app_private.guard_contact_archive()
returns trigger language plpgsql set search_path='' as $$
begin
 if ((tg_op='INSERT' and new.archived) or (tg_op='UPDATE' and new.archived is distinct from old.archived))
 and not app_private.tenant_can_manage(new.tenant_id) then
  raise exception 'Somente gestores podem arquivar ou restaurar contatos' using errcode='42501';
 end if;
 return new;
end;$$;
revoke all on function app_private.guard_contact_archive() from public,anon,authenticated;
create trigger contacts_archive_guard before insert or update on public.contacts for each row execute function app_private.guard_contact_archive();
