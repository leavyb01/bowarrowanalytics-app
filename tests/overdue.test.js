import test from "node:test";
import assert from "node:assert/strict";
import { isOverdue, localDateKey, overdueDates } from "../src/lib/overdue.js";

const now = new Date("2026-10-15T12:00:00").getTime();
const task = (start, end, extra = {}) => ({ start, end, status: "scheduled", type: "work", ...extra });

test("groups overdue activities by local planned start date", () => {
  const tasks = [
    task("2026-10-12T09:00", "2026-10-13T10:00"),
    task("2026-10-12T14:00", "2026-10-12T15:00"),
    task("2026-10-14T09:00", "2026-10-14T10:00"),
    task("2026-10-15T14:00", "2026-10-15T15:00"),
  ];
  assert.deepEqual(overdueDates(tasks, now), [{ date: "2026-10-12", count: 2 }, { date: "2026-10-14", count: 1 }]);
});

test("excludes completed, issues, future and invalid dates", () => {
  const start = "2026-10-12T09:00";
  const end = "2026-10-12T10:00";
  const tasks = [
    task(start, end, { status: "completed" }),
    task(start, end, { type: "issue" }),
    task(start, end, { status: "issue" }),
    task(start, "invalid"),
    task("invalid", end),
    task(start, "2026-10-15T12:00"),
  ];
  assert.deepEqual(overdueDates(tasks, now), []);
  assert.equal(isOverdue(tasks[5], now), false);
  assert.equal(localDateKey("invalid"), null);
});
