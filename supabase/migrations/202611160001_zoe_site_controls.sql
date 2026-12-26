begin;

create table if not exists public.zoe_site_control (
  id boolean primary key default true check (id = true),
  announcement_enabled boolean not null default false,
  announcement_title text not null default '',
  announcement_body text not null default '',
  announcement_tone text not null default 'info' check (announcement_tone in ('info', 'success', 'warning')),
  maintenance_enabled boolean not null default false,
  maintenance_message text not null default 'Nous effectuons une courte maintenance. Merci de revenir dans quelques instants.',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.zoe_site_control enable row level security;
revoke all on public.zoe_site_control from public, anon, authenticated;
grant select on public.zoe_site_control to anon, authenticated;
drop policy if exists "Public can read site display settings" on public.zoe_site_control;
create policy "Public can read site display settings" on public.zoe_site_control
  for select to anon, authenticated using (id = true);
insert into public.zoe_site_control (id) values (true) on conflict (id) do nothing;

create or replace function public.save_zoe_announcement(
  p_enabled boolean, p_title text, p_body text, p_tone text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare actor_id uuid := auth.uid();
begin
  if actor_id is null or not public.has_zoe_role(array['admin','super_admin']::text[]) then
    raise exception 'Not authorized';
  end if;
  if p_title is null or char_length(trim(p_title)) > 80
    or p_body is null or char_length(trim(p_body)) > 700
    or p_tone not in ('info','success','warning') then
    raise exception 'Invalid announcement';
  end if;
  insert into public.zoe_site_control (
    id, announcement_enabled, announcement_title, announcement_body,
    announcement_tone, updated_at, updated_by
  ) values (
    true, p_enabled, trim(p_title), trim(p_body), p_tone, now(), actor_id
  ) on conflict (id) do update set
    announcement_enabled = excluded.announcement_enabled,
    announcement_title = excluded.announcement_title,
    announcement_body = excluded.announcement_body,
    announcement_tone = excluded.announcement_tone,
    updated_at = now(), updated_by = actor_id;
  return true;
end;
$function$;
revoke all on function public.save_zoe_announcement(boolean,text,text,text) from public, anon;
grant execute on function public.save_zoe_announcement(boolean,text,text,text) to authenticated;

create or replace function public.set_zoe_maintenance(p_enabled boolean, p_message text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare actor_id uuid := auth.uid();
begin
  if actor_id is null or not public.has_zoe_role(array['admin','super_admin']::text[]) then
    raise exception 'Not authorized';
  end if;
  if p_message is null or char_length(trim(p_message)) not between 5 and 500 then
    raise exception 'Invalid maintenance message';
  end if;
  insert into public.zoe_site_control (
    id, maintenance_enabled, maintenance_message, updated_at, updated_by
  ) values (
    true, p_enabled, trim(p_message), now(), actor_id
  ) on conflict (id) do update set
    maintenance_enabled = excluded.maintenance_enabled,
    maintenance_message = excluded.maintenance_message,
    updated_at = now(), updated_by = actor_id;
  return true;
end;
$function$;
revoke all on function public.set_zoe_maintenance(boolean,text) from public, anon;
grant execute on function public.set_zoe_maintenance(boolean,text) to authenticated;

commit;
