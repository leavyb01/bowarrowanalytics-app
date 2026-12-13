import test from "node:test";
import assert from "node:assert/strict";
import process from "node:process";
import { taskTimesForDatabase, toUtcTimestamp } from "../src/lib/task-time.js";

test("sends local activity times with an explicit UTC offset", () => {
  const task = { start: "2026-07-14T09:00", end: "2026-07-14T10:30" };
  const payload = taskTimesForDatabase(task);
  const start = new Date(task.start);
  const end = new Date(task.end);
  assert.equal(payload.start_at, start.toISOString());
  assert.equal(payload.end_at, end.toISOString());
  assert.equal(new Date(payload.start_at).getHours(), 9);
  assert.equal(new Date(payload.end_at).getHours(), 10);
  assert.equal((new Date(payload.end_at) - new Date(payload.start_at)) / 60000, 90);
  if (process.env.TZ === "Europe/Dublin") assert.equal(payload.start_at, "2026-07-14T08:00:00.000Z");
  if (process.env.TZ === "UTC") assert.equal(payload.start_at, "2026-07-14T09:00:00.000Z");
});

test("preserves already offset-aware timestamps across updates", () => {
  const task = { start: "2026-10-25T01:30:00Z", end: "2026-10-25T02:30:00Z" };
  const payload = taskTimesForDatabase(task);
  assert.equal(payload.start_at, "2026-10-25T01:30:00.000Z");
  assert.equal(payload.end_at, "2026-10-25T02:30:00.000Z");
});

test("winter dates and day-crossing durations retain the correct instants", () => {
  const task = { start: "2026-12-13T23:30", end: "2026-12-14T01:00" };
  const payload = taskTimesForDatabase(task);
  assert.equal(new Date(payload.start_at).getHours(), 23);
  assert.equal(new Date(payload.end_at).getHours(), 1);
  assert.equal((new Date(payload.end_at) - new Date(payload.start_at)) / 60000, 90);
});

test("rejects invalid timestamps instead of sending them", () => {
  assert.throws(() => toUtcTimestamp(""), /valid/);
  assert.throws(() => taskTimesForDatabase({ start: "not a date", end: "2026-01-01T10:00" }), /valid/);
});
