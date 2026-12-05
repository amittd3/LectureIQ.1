import assert from "node:assert/strict";
import test from "node:test";
import { expandScheduleSessions } from "../src/utils/scheduleImport.js";

test("expands a recurring weekday into dated lecture drafts", () => {
  const drafts = expandScheduleSessions(
    [{
      subject: "Data Structures",
      code: "CS201",
      weekday: "Monday",
      startTime: "09:00",
      endTime: "10:00",
      room: "Room 1",
    }],
    "2026-12-07",
    "2026-12-21"
  );

  assert.deepEqual(drafts.map((draft) => draft.date), [
    "2026-12-07",
    "2026-12-14",
    "2026-12-21",
  ]);
});

test("does not require a date range for sessions with exact dates", () => {
  const drafts = expandScheduleSessions(
    [{
      subject: "Data Structures",
      code: "CS201",
      date: "2026-12-07",
      weekday: "",
      startTime: "09:00",
      endTime: "10:00",
      room: "Room 1",
    }],
    "",
    ""
  );

  assert.equal(drafts.length, 1);
  assert.equal(drafts[0].date, "2026-12-07");
});

test("rejects a recurring range whose end precedes its start", () => {
  assert.throws(
    () => expandScheduleSessions(
      [{ subject: "Math", weekday: "Monday" }],
      "2026-12-21",
      "2026-12-07"
    ),
    /end date must be/
  );
});
