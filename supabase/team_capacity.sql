-- Run after team.sql and team_v2.sql. Safe to run again.
-- Contracted hours are restricted to organisation managers and admins.
create table if not exists public.team_capacity (
  org_id uuid not null references public.organisations(id) on delete cascade,
  member_id uuid not null references public.team_members(id) on delete cascade,
  weekly_hours numeric check (weekly_hours >= 0 and weekly_hours <= 168),
  primary key (org_id, member_id)
);

alter table public.team_capacity enable row level security;
grant select, insert, update, delete on public.team_capacity to authenticated;

drop policy if exists "team_capacity_manager_access" on public.team_capacity;
create policy "team_capacity_manager_access" on public.team_capacity
for all to authenticated
using (
  public.is_platform_admin() or exists (
    select 1 from public.organisation_memberships m
    where m.org_id = team_capacity.org_id and m.user_id = auth.uid()
      and m.status = 'active' and m.role in ('admin', 'org_admin', 'super_admin', 'manager')
  )
)
with check (
  (public.is_platform_admin() or exists (
    select 1 from public.organisation_memberships m
    where m.org_id = team_capacity.org_id and m.user_id = auth.uid()
      and m.status = 'active' and m.role in ('admin', 'org_admin', 'super_admin', 'manager')
  ))
  and exists (
    select 1 from public.team_members t
    where t.id = team_capacity.member_id and t.org_id = team_capacity.org_id
  )
);
