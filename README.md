# React + Vite

## Board location view

Choose **Location** on the board to group activities by the Location set on
their resource in Settings. Resources with no location (and activities whose
resource is missing) appear under **Unassigned location**. The location and
other board filters still apply, and operations users see only their own work.
Drag an activity within its location to reschedule it; to move it to another
location, edit the activity and choose a resource in that location.

Run the location grouping and layout tests with
`node --test tests/location-lanes.test.js`.

The overdue alert includes buttons for each loaded overdue activity's planned
start date. Selecting a date opens a filtered day in Location view and clears
other board filters; use **Show all activities** to remove the overdue filter.
Overdue alerts cover loaded activity, not necessarily all older history.

Managers and admins can leave activities unassigned. They appear in an
Unassigned lane in Person view and can be assigned later. Run
`supabase/unassigned_task_privacy.sql` before deploying this feature: it adds
a restrictive policy preventing Daily Operations users from reading or writing
unassigned activities. It does not replace the own-work policies in
`scale_and_privacy.sql`. Unassigned activities still count as planned work and,
when overdue, appear in overdue alerts for managers and admins.

## Location comparisons and contracted hours

Run `supabase/team_capacity.sql` in the Supabase SQL editor after `team.sql`
and `team_v2.sql`, before deploying the related app change. Contracted hours
are kept separately from the team list, with access limited to organisation
managers and admins. Set them in My Team. No home location is needed.

The KPI page compares a selected Monday–Sunday week with the previous week.
Activity/issue counts use planned start and current status; changes to current
resource locations and contracted hours also affect historical comparisons.
Contracted hours are allocated proportionally across locations by each person's
planned hours. People without planned work are unallocated, not available
capacity at a particular location. Hours are not reduced for absences and do
not imply daily availability.
Planned hours include only activities assigned to a uniquely named team member,
exclude issue cards, and merge overlaps per person. Location totals can count
the same overlapping time in different locations. Overtime is planned time
above weekly contracted hours across all locations. It is an estimate, not
actual worked time and not suitable for payroll without verification.

Run the comparison tests with `node --test tests/location-comparison.test.js`.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
