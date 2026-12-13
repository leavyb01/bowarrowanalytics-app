import test from "node:test";
import assert from "node:assert/strict";
import { assigneeLabel, databaseAssignee, normalizeAssignee } from "../src/lib/assignee.js";

test("represents unassigned people as blank in the app and null in storage", () => {
  for (const value of [null, undefined, "", "   "]) {
    assert.equal(normalizeAssignee(value), "");
    assert.equal(assigneeLabel(value), "Unassigned");
    assert.equal(databaseAssignee(value), null);
  }
});

test("preserves actual assignees without treating their names as a sentinel", () => {
  assert.equal(normalizeAssignee(" Maria "), "Maria");
  assert.equal(databaseAssignee(" Maria "), "Maria");
  assert.equal(databaseAssignee("Unassigned"), "Unassigned");
});
