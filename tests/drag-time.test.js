import test from "node:test";
import assert from "node:assert/strict";
import { hourFromDrop } from "../src/lib/drag-time.js";

test("places the card start in the intended hour regardless of grab position", () => {
  const left = 240;
  const width = 1440;
  const hourWidth = width / 24;
  for (const grabOffset of [0, 20, 45, 80]) {
    const dropX = left + 10 * hourWidth + grabOffset;
    assert.equal(hourFromDrop(dropX, left, width, grabOffset), 10);
  }
});

test("accounts for scrolling and clamps to the day", () => {
  assert.equal(hourFromDrop(100, -500, 1440, 0), 10);
  assert.equal(hourFromDrop(-5, 0, 1440, 30), 0);
  assert.equal(hourFromDrop(2000, 0, 1440, 0), 23);
  assert.throws(() => hourFromDrop(1, 0, 0, 0), /drop time/);
});
