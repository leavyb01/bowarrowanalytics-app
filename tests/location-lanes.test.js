import test from "node:test";
import assert from "node:assert/strict";
import { layoutLocationTasks, locationLaneId, makeLocationLanes, taskLocationLaneId } from "../src/lib/location-lanes.js";

const resources = [
  { id: "a", zone: " North " },
  { id: "b", zone: "North" },
  { id: "c", zone: "South" },
  { id: "d", zone: "" },
];

test("groups resources by location and keeps unassigned tasks visible", () => {
  const tasks = [{ resourceId: "a" }, { resourceId: "missing" }];
  const lanes = makeLocationLanes(resources, tasks);
  assert.deepEqual(lanes.map((lane) => lane.name), ["North", "South", "Unassigned location"]);
  assert.equal(taskLocationLaneId(tasks[0], resources), locationLaneId("North"));
  assert.equal(taskLocationLaneId(tasks[1], resources), locationLaneId(""));
  assert.notEqual(locationLaneId("Unassigned location"), locationLaneId(""));
});

test("adds unassigned lane for a missing resource even when all configured resources have locations", () => {
  const lanes = makeLocationLanes(resources.slice(0, 3), [{ resourceId: "missing" }]);
  assert.ok(lanes.some((lane) => lane.id === locationLaneId("")));
});

test("stacks overlapping rendered cards and reuses tracks when space permits", () => {
  const tasks = [
    { id: 1, start: "2026-10-12T09:00", end: "2026-10-12T10:00" },
    { id: 2, start: "2026-10-12T09:30", end: "2026-10-12T10:30" },
    { id: 3, start: "2026-10-12T12:00", end: "2026-10-12T13:00" },
  ];
  assert.deepEqual(layoutLocationTasks(tasks, "2026-10-12").map(({ track }) => track), [0, 1, 0]);
});

test("clips overnight cards and excludes cards ending at midnight", () => {
  const tasks = [
    { id: 1, start: "2026-10-11T22:00", end: "2026-10-12T02:00" },
    { id: 2, start: "2026-10-12T23:00", end: "2026-10-13T02:00" },
    { id: 3, start: "2026-10-11T22:00", end: "2026-10-12T00:00" },
  ];
  const items = layoutLocationTasks(tasks, "2026-10-12");
  assert.deepEqual(items.map(({ task, startHour, endHour }) => [task.id, startHour, endHour]), [[1, 0, 2], [2, 23, 24]]);
  assert.ok(items.every(({ left, width }) => left >= 0 && left + width <= 100));
});
