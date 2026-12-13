export function isOverdue(task, now) {
  const end = new Date(task.end).getTime();
  return task.status !== "completed" && task.type !== "issue" && task.status !== "issue" &&
    Number.isFinite(end) && end < now;
}

export function localDateKey(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function overdueDates(tasks, now) {
  const counts = new Map();
  for (const task of tasks) {
    if (!isOverdue(task, now)) continue;
    const date = localDateKey(task.start);
    if (date) counts.set(date, (counts.get(date) || 0) + 1);
  }
  return [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count }));
}
