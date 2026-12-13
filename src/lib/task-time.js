export function toUtcTimestamp(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new RangeError("Activity date and time must be valid.");
  }
  return date.toISOString();
}

export function taskTimesForDatabase(task) {
  return {
    start_at: toUtcTimestamp(task.start),
    end_at: toUtcTimestamp(task.end),
  };
}
