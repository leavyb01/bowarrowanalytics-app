import test from "node:test";
import assert from "node:assert/strict";
import { compareLocations, minutesScheduled, weekBounds } from "../src/lib/location-comparison.js";

const resources = [{ id: "a", zone: "North" }, { id: "b", zone: "South" }];
const members = [{ id: "1", name: "Alex" }, { id: "2", name: "Sam" }];
const capacities = [{ member_id: "1", weekly_hours: 3 }, { member_id: "2", weekly_hours: null }];
const task = (id, resourceId, person, start, end, extra = {}) => ({ id, resourceId, person, start, end, type: "work", status: "scheduled", ...extra });
const week = weekBounds("2026-10-14");

test("week is Monday inclusive to next Monday exclusive", () => {
  assert.equal(week.start.getDay(), 1);
  assert.equal(week.start.getDate(), 12);
  assert.equal(week.end.getDate(), 19);
});

test("scheduled minutes clip to week and merge overlapping intervals", () => {
  const tasks = [
    task(1, "a", "Alex", "2026-10-11T23:00", "2026-10-12T02:00"),
    task(2, "b", "Alex", "2026-10-12T01:00", "2026-10-12T03:00"),
    task(3, "a", "Alex", "2026-10-18T23:00", "2026-10-19T02:00"),
  ];
  assert.equal(minutesScheduled(tasks, week.start, week.end), 240);
});

test("allocates hours proportionally and calculates planned overtime across sites once", () => {
  const tasks = [
    task(1, "a", "Alex", "2026-10-12T09:00", "2026-10-12T12:00", { status: "completed" }),
    task(2, "b", "Alex", "2026-10-12T11:00", "2026-10-12T13:00"),
    task(3, "a", "Alex", "2026-10-12T09:00", "2026-10-12T12:00", { type: "issue", issueReason: "Fault", delayMinutes: 45 }),
    task(4, "a", "Sam", "2026-10-05T09:00", "2026-10-05T10:00"),
  ];
  const result = compareLocations({ resources, tasks, members, capacities, ...week });
  const north = result.rows.find((row) => row.location === "North");
  const south = result.rows.find((row) => row.location === "South");
  assert.deepEqual([north.current.planned, north.current.completed, north.current.issues, north.current.delay, north.previous.planned], [1, 1, 1, 45, 1]);
  assert.deepEqual(north.current.reasons, [{ reason: "Fault", count: 1 }]);
  assert.equal(north.contractedHours, 1.8);
  assert.equal(south.contractedHours, 1.2);
  assert.equal(north.contractedHours + south.contractedHours, 3);
  assert.equal(south.scheduledPeople, 1);
  assert.equal(result.weeklyMembers[0].plannedMinutes, 240);
  assert.equal(result.weeklyMembers[0].overtimeMinutes, 60);
  assert.equal(result.weeklyMembers[1].overtimeMinutes, null);
});

test("reports missing locations and excludes unknown or ambiguous assignees from staff hours", () => {
  const tasks = [task(1, "missing", "Alex", "2026-10-12T09:00", "2026-10-12T10:00")];
  const duplicates = [{ id: "1", name: "Alex" }, { id: "3", name: "ALEX" }];
  const result = compareLocations({ resources, tasks, members: duplicates, capacities: [], ...week });
  const unassigned = result.rows.find((row) => row.location === "");
  assert.equal(unassigned.current.planned, 1);
  assert.equal(unassigned.scheduledPeople, 0);
  assert.equal(unassigned.contractedHours, null);
  assert.equal(result.weeklyMembers[0].plannedMinutes, null);
});

test("unknown contracted hours make only affected location allocations incomplete", () => {
  const tasks = [
    task(1, "a", "Sam", "2026-10-12T09:00", "2026-10-12T10:00"),
    task(2, "b", "Alex", "2026-10-12T09:00", "2026-10-12T10:00"),
  ];
  const result = compareLocations({ resources, tasks, members, capacities, ...week });
  assert.equal(result.rows.find((row) => row.location === "North").contractedHours, null);
  assert.equal(result.rows.find((row) => row.location === "South").contractedHours, 3);
});

test("people with no scheduled work are not allocated to any location", () => {
  const result = compareLocations({ resources, tasks: [], members, capacities, ...week });
  assert.equal(result.unallocatedPeople.length, 2);
  assert.ok(result.rows.every((row) => row.contractedHours === 0 && row.scheduledPeople === 0));
});

test("activity with issue status remains work while separate issue cards do not add work", () => {
  const tasks = [task(1, "a", "Alex", "2026-10-12T09:00", "2026-10-12T10:00", { status: "issue" })];
  const result = compareLocations({ resources, tasks, members, capacities, ...week });
  const north = result.rows.find((row) => row.location === "North");
  assert.equal(north.current.planned, 1);
  assert.equal(north.current.issues, 1);
  assert.equal(result.weeklyMembers[0].plannedMinutes, 60);
});
