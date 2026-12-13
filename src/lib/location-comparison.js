import { locationName } from "./location-lanes.js";

const personKey = (name) => String(name || "").trim().toLowerCase();
const isIssue = (task) => task.type === "issue" || task.status === "issue";

export function weekBounds(date) {
  const start = new Date(`${date}T00:00:00`);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return { start, end };
}

export function minutesScheduled(tasks, start, end) {
  const intervals = tasks
    .map((task) => [Math.max(new Date(task.start).getTime(), start.getTime()), Math.min(new Date(task.end).getTime(), end.getTime())])
    .filter(([from, to]) => Number.isFinite(from) && Number.isFinite(to) && to > from)
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let from = null;
  let to = null;
  for (const [nextFrom, nextTo] of intervals) {
    if (from === null) {
      from = nextFrom;
      to = nextTo;
    } else if (nextFrom <= to) {
      to = Math.max(to, nextTo);
    } else {
      total += to - from;
      from = nextFrom;
      to = nextTo;
    }
  }
  return (total + (from === null ? 0 : to - from)) / 60000;
}

export function compareLocations({ resources, tasks, members, capacities, start, end }) {
  const resourceLocations = new Map(resources.map((resource) => [resource.id, locationName(resource)]));
  const locationForTask = (task) => resourceLocations.get(task.resourceId) || "";
  const previousStart = new Date(start);
  previousStart.setDate(previousStart.getDate() - 7);
  const locationSet = new Set(resources.map(locationName));
  for (const task of tasks) locationSet.add(locationForTask(task));

  const inPeriod = (task, from, to) => {
    const time = new Date(task.start).getTime();
    return time >= from.getTime() && time < to.getTime();
  };
  const stats = (location, from, to) => {
    const list = tasks.filter((task) => locationForTask(task) === location && inPeriod(task, from, to));
    const activities = list.filter((task) => task.type !== "issue");
    const issues = list.filter(isIssue);
    const reasons = new Map();
    for (const issue of issues) {
      const reason = issue.issueReason?.trim() || "Reason not recorded";
      const entry = reasons.get(reason) || { reason, count: 0 };
      entry.count += 1;
      reasons.set(reason, entry);
    }
    return {
      planned: activities.length,
      completed: activities.filter((task) => task.status === "completed").length,
      issues: issues.length,
      delay: issues.reduce((sum, task) => sum + (Number(task.delayMinutes) || 0), 0),
      reasons: [...reasons.values()].sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason)),
    };
  };
  const memberByName = new Map();
  for (const member of members) {
    const key = personKey(member.name);
    memberByName.set(key, memberByName.has(key) ? null : member);
  }
  const weeklyMembers = members.map((member) => {
    const key = personKey(member.name);
    const matched = memberByName.get(key) === member;
    const work = matched ? tasks.filter((task) => task.type !== "issue" && personKey(task.person) === key) : [];
    const plannedMinutes = matched ? minutesScheduled(work, start, end) : null;
    const capacity = capacities.find((item) => item.member_id === member.id);
    const contractedHours = capacity?.weekly_hours == null ? null : Number(capacity.weekly_hours);
    const locationMinutes = new Map();
    for (const location of locationSet) {
      const minutes = minutesScheduled(work.filter((task) => locationForTask(task) === location), start, end);
      if (minutes > 0) locationMinutes.set(location, minutes);
    }
    const locationTotal = [...locationMinutes.values()].reduce((sum, minutes) => sum + minutes, 0);
    return {
      member,
      contractedHours,
      plannedMinutes,
      locationMinutes,
      locationTotal,
      overtimeMinutes: plannedMinutes === null || contractedHours === null ? null : Math.max(0, plannedMinutes - contractedHours * 60),
    };
  });
  const rows = [...locationSet].map((location) => {
    const scheduled = weeklyMembers.filter((entry) => entry.locationMinutes.has(location));
    const incomplete = scheduled.some((entry) => entry.contractedHours === null);
    const unmatched = tasks.some((task) => task.type !== "issue" && locationForTask(task) === location && !memberByName.get(personKey(task.person)) && minutesScheduled([task], start, end) > 0);
    const scheduledMinutes = scheduled.reduce((sum, entry) => sum + entry.locationMinutes.get(location), 0);
    return {
      location,
      resources: resources.filter((resource) => locationName(resource) === location).length,
      contractedHours: incomplete || unmatched ? null : scheduled.reduce((sum, entry) => sum + entry.contractedHours * entry.locationMinutes.get(location) / entry.locationTotal, 0),
      incomplete: incomplete || unmatched,
      scheduledPeople: scheduled.length,
      scheduledMinutes,
      current: stats(location, start, end),
      previous: stats(location, previousStart, start),
    };
  });
  return { rows, weeklyMembers, unallocatedPeople: weeklyMembers.filter((entry) => entry.plannedMinutes === 0 || entry.plannedMinutes === null) };
}
