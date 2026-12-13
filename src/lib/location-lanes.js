export const locationName = (resource) => resource?.zone?.trim() || "";

export const locationLaneId = (location) => `location:${location || ""}`;

export const taskLocationLaneId = (task, resources) =>
  locationLaneId(locationName(resources.find((resource) => resource.id === task.resourceId)));

export function makeLocationLanes(resources, tasks) {
  const locations = new Set(resources.map(locationName));
  if (tasks.some((task) => !resources.some((resource) => resource.id === task.resourceId))) {
    locations.add("");
  }
  return [...locations].map((location) => ({
    id: locationLaneId(location),
    name: location || "Unassigned location",
    location,
  }));
}

export function layoutLocationTasks(tasks, dateKey) {
  const dayStart = new Date(`${dateKey}T00:00:00`);
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);
  const windows = tasks.map((task) => {
    const start = Math.max(new Date(task.start).getTime(), dayStart.getTime());
    const end = Math.min(new Date(task.end).getTime(), dayEnd.getTime());
    if (end <= start) return null;
    const timeInHours = (time) => {
      const date = new Date(time);
      return date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
    };
    const startHour = start === dayStart.getTime() ? 0 : timeInHours(start);
    const endHour = end === dayEnd.getTime() ? 24 : timeInHours(end);
    const left = (startHour / 24) * 100;
    const width = Math.min(100 - left, Math.max(((endHour - startHour) / 24) * 100, 8));
    return { task, left, width, startHour, endHour };
  }).filter(Boolean).sort((a, b) => a.left - b.left);

  const trackEnds = [];
  return windows.map((item) => {
    let track = trackEnds.findIndex((end) => end <= item.left);
    if (track === -1) track = trackEnds.length;
    trackEnds[track] = item.left + item.width;
    return { ...item, track };
  });
}
