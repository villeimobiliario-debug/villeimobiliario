create table public.platform_tutorials (
 id uuid primary key default gen_random_uuid(),
 title text not null check (char_length(trim(title)) between 2 and 120),
 category text not null check (char_length(trim(category)) between 1 and 60),
 description text not null default '' check (char_length(description)<=1000),
 youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
 position integer not null default 0 check (position between 0 and 9999),
 published boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.platform_tutorials enable row level security;
revoke all on public.platform_tutorials from public,anon,authenticated;
grant select,insert,update,delete on public.platform_tutorials to authenticated;
create policy tutorials_select on public.platform_tutorials for select to authenticated using (
 (select app_private.is_platform_admin()) or
 (published and exists(select 1 from public.tenant_members m join public.tenants t on t.id=m.tenant_id where m.user_id=(select auth.uid()) and t.state='enabled'))
);
create policy tutorials_insert on public.platform_tutorials for insert to authenticated with check ((select app_private.is_platform_admin()));
create policy tutorials_update on public.platform_tutorials for update to authenticated using ((select app_private.is_platform_admin())) with check ((select app_private.is_platform_admin()));
create policy tutorials_delete on public.platform_tutorials for delete to authenticated using ((select app_private.is_platform_admin()));
create index tutorials_order_idx on public.platform_tutorials(position,created_at,id);
create function public.admin_save_tutorial(p_id uuid,p_title text,p_category text,p_description text,p_youtube_id text,p_position integer,p_published boolean)
returns uuid language plpgsql security invoker set search_path='' as $$
declare v_id uuid;
begin
 if not app_private.is_platform_admin() then raise exception 'Acesso não autorizado' using errcode='42501';end if;
 if p_id is null then
  insert into public.platform_tutorials(title,category,description,youtube_id,position,published)
  values(trim(p_title),trim(p_category),coalesce(trim(p_description),''),p_youtube_id,p_position,p_published) returning id into v_id;
 else
  update public.platform_tutorials set title=trim(p_title),category=trim(p_category),description=coalesce(trim(p_description),''),youtube_id=p_youtube_id,position=p_position,published=p_published,updated_at=now() where id=p_id returning id into v_id;
 end if;
 if v_id is null then raise exception 'Tutorial não encontrado';end if;
 return v_id;
end;$$;
create function public.admin_delete_tutorial(p_id uuid) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if not app_private.is_platform_admin() then raise exception 'Acesso não autorizado' using errcode='42501';end if;
 delete from public.platform_tutorials where id=p_id;
 return found;
end;$$;
revoke all on function public.admin_save_tutorial(uuid,text,text,text,text,integer,boolean),public.admin_delete_tutorial(uuid) from public,anon,authenticated;
grant execute on function public.admin_save_tutorial(uuid,text,text,text,text,integer,boolean),public.admin_delete_tutorial(uuid) to authenticated;
