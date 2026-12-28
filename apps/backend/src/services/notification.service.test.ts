import assert from "node:assert/strict";
import { test } from "node:test";
import { localTime, reminderDue, weeklyDue } from "./notification.service";

const base = { timeZone: "Asia/Kolkata", reminderHour: 18, lastReminderAt: null, lastWeeklyAt: null };
const at = (iso: string) => new Date(iso);

test("localTime uses the reader's clock", () => {
    assert.deepEqual(localTime(at("2026-12-20T20:30:00Z"), "Asia/Kolkata"), { hour: 2, weekday: "Mon" });
    assert.deepEqual(localTime(at("2026-12-21T00:10:00Z"), "UTC"), { hour: 0, weekday: "Mon" });
});

test("a reminder is due once a day from the chosen hour", () => {
    assert.equal(reminderDue(base, at("2026-12-23T12:00:00Z")), false); // 17:30 in India
    assert.equal(reminderDue(base, at("2026-12-23T12:31:00Z")), true); // 18:01
    const sent = { ...base, lastReminderAt: at("2026-12-23T12:31:00Z") };
    assert.equal(reminderDue(sent, at("2026-12-23T17:00:00Z")), false); // same day
    assert.equal(reminderDue(sent, at("2026-12-24T12:31:00Z")), true); // next day
});

test("the weekly email is due on Monday morning, once", () => {
    assert.equal(weeklyDue(base, at("2026-12-21T03:00:00Z")), false); // Monday 08:30
    assert.equal(weeklyDue(base, at("2026-12-21T04:00:00Z")), true); // Monday 09:30
    assert.equal(weeklyDue({ ...base, lastWeeklyAt: at("2026-12-21T04:00:00Z") }, at("2026-12-21T08:00:00Z")), false);
    assert.equal(weeklyDue({ ...base, lastWeeklyAt: at("2026-12-14T04:00:00Z") }, at("2026-12-21T04:00:00Z")), true);
    assert.equal(weeklyDue(base, at("2026-12-22T04:00:00Z")), false); // Tuesday
});
