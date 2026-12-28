import assert from "node:assert/strict";
import { test } from "node:test";
import { planDays, type PlanInput } from "./practice-plan.service";

const base: PlanInput = {
    today: "2026-12-23",
    interviewDate: null,
    role: "frontend-engineer",
    weakest: "evidence",
    weakAnswers: [
        { sessionId: 4, question: "What is a closure?", score: 3 },
        { sessionId: 4, question: "What is hoisting?", score: 5 },
    ],
    unsolved: [
        { slug: "two-sum", title: "Two Sum", difficulty: "Easy" },
        { slug: "coin-change", title: "Coin Change", difficulty: "Medium" },
    ],
    practisedToday: false,
};

test("covers a week when there is no interview date", () => {
    const days = planDays(base);
    assert.equal(days.length, 7);
    assert.equal(days[0]!.date, "2026-12-23");
    assert.equal(days[6]!.date, "2026-12-29");
    assert.deepEqual(new Set(days.map((d) => d.task.kind)), new Set(["interview", "retry", "coding", "warmup"]));
});

test("stops on the interview day and keeps the last two days light", () => {
    const days = planDays({ ...base, interviewDate: "2026-12-26" });
    assert.equal(days.length, 4);
    assert.deepEqual(days.slice(-2).map((d) => d.task.kind), ["warmup", "warmup"]);
    assert.match(days[3]!.task.why, /Good luck/);
});

test("ignores an interview date that has passed", () => {
    assert.equal(planDays({ ...base, interviewDate: "2026-12-01" }).length, 7);
});

test("a new user starts with an interview and is never sent to something that doesn't exist", () => {
    const days = planDays({ ...base, role: null, weakest: null, weakAnswers: [], unsolved: [] });
    assert.equal(days[0]!.task.kind, "interview");
    assert.ok(days.every((d) => d.task.kind === "interview" || d.task.kind === "warmup"));
    assert.equal(days[0]!.task.href, "/dashboard/ai-interview");
});

test("a date keeps its kind of task when the plan is opened a day later", () => {
    const many = { ...base, weakAnswers: Array(7).fill(base.weakAnswers[0]), unsolved: Array(7).fill(base.unsolved[0]) };
    const today = planDays(many);
    const tomorrow = planDays({ ...many, today: "2026-12-24" });
    assert.deepEqual(today.slice(1).map((d) => d.task.kind), tomorrow.slice(0, 6).map((d) => d.task.kind));
});
