import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, countDays, since, streaksOf } from "./streak.service";

const days = (...keys: string[]) => new Map(keys.map((k) => [k, 1]));

test("days are counted on the person's own calendar", () => {
    const times = [new Date("2026-12-28T20:00:00Z"), new Date("2026-12-28T23:00:00Z"), new Date("2026-12-29T02:00:00Z")];
    assert.deepEqual([...countDays(times, "UTC")], [["2026-12-28", 2], ["2026-12-29", 1]]);
    assert.deepEqual([...countDays(times, "Asia/Kolkata")], [["2026-12-29", 3]]);
});

test("a streak runs over month and year ends, and today may still be open", () => {
    const run = days("2026-12-30", "2026-12-31", "2027-01-01");
    assert.equal(streaksOf(run, "2027-01-01").current, 3);
    assert.equal(streaksOf(run, "2027-01-02").current, 3); // not practised yet today
    assert.equal(streaksOf(run, "2027-01-03").current, 0); // a full day was missed
    assert.equal(streaksOf(run, "2027-01-03").longest, 3);
});

test("the longest streak and the day each length was first reached", () => {
    const { current, longest, reached } = streaksOf(days("2026-01-01", "2026-01-02", "2026-02-01", "2026-02-02", "2026-02-03", "2026-03-01"), "2026-03-01");
    assert.deepEqual([current, longest], [1, 3]);
    assert.deepEqual([...reached], [[1, "2026-01-01"], [2, "2026-01-02"], [3, "2026-02-03"]]);
    assert.deepEqual(streaksOf(new Map(), "2026-03-01"), { current: 0, longest: 0, reached: new Map() });
});

test("since keeps the last days, today included", () => {
    assert.deepEqual(since(days("2026-12-29", "2026-12-23", "2026-12-22"), "2026-12-29", 7).map((d) => d.date), ["2026-12-23", "2026-12-29"]);
    assert.equal(addDays("2028-02-28", 1), "2028-02-29");
});
