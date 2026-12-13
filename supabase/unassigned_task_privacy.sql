-- Restrict unassigned activities even if another task policy grants access.
-- Requires the organisation and platform admin tables from multi_tenant.sql.
create or replace function public.can_access_unassigned_task(target text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_platform_admin() or exists (
    select 1 from public.organisation_memberships m
    where m.org_id::text = target
      and m.user_id = auth.uid()
      and m.status = 'active'
      and m.role in ('admin', 'org_admin', 'super_admin', 'site_admin', 'manager')
  );
$$;

drop policy if exists "tasks_unassigned_privacy" on public.standard_work_tasks;
create policy "tasks_unassigned_privacy" on public.standard_work_tasks
as restrictive for all to authenticated
using (
  nullif(trim(person), '') is not null or public.can_access_unassigned_task(org_id::text)
)
with check (
  nullif(trim(person), '') is not null or public.can_access_unassigned_task(org_id::text)
);

-- Clients that can no longer read a newly unassigned task must remove stale
-- copies. The private event contains only the ID; each client rechecks RLS.
create or replace function public.broadcast_task_unassigned()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if nullif(trim(new.person), '') is null
     and nullif(trim(old.person), '') is not null then
    perform realtime.send(
      jsonb_build_object('id', new.id),
      'task_unassigned',
      'org-deletes:' || new.org_id::text,
      true
    );
  end if;
  return new;
end;
$$;

drop trigger if exists broadcast_task_unassigned on public.standard_work_tasks;
create trigger broadcast_task_unassigned after update of person on public.standard_work_tasks
for each row execute function public.broadcast_task_unassigned();

drop policy if exists "org_unassigned_broadcast_read" on realtime.messages;
create policy "org_unassigned_broadcast_read" on realtime.messages
for select to authenticated using (
  realtime.messages.extension = 'broadcast'
  and realtime.topic() like 'org-deletes:%'
  and public.is_org_member(substring(realtime.topic() from 13))
);
