import assert from "node:assert/strict";
import { test } from "node:test";
import { QUESTION_BANK } from "../data/question-bank";
import { skillOf } from "../data/skills";
import { badgesFor, handleIdeas, measureSkills, publicView, type Profile } from "./profile.service";
import { HANDLE_MAX, settingsSchema } from "./settings.service";

const idFor = (skill: string) => QUESTION_BANK.find((q) => skillOf(q) === skill)!.id;

test("skills are averaged over their answers and joined with the ones added by hand", () => {
    const skills = measureSkills(
        [
            { bankId: idFor("React"), score: 9 },
            { bankId: idFor("React"), score: 8 },
            { bankId: idFor("SQL"), score: 5 },
            { bankId: idFor("Node.js"), score: 7 },
            { bankId: null, score: 10 }, // asked outside the bank
            { bankId: "no-longer-in-the-bank", score: 10 },
            { bankId: idFor("SQL"), score: null }, // not scored
        ],
        ["NodeJS", "Rust"],
    );
    assert.deepEqual(skills, [
        { name: "React", score: 8.5, answers: 2 },
        { name: "NodeJS", score: 7, answers: 1 }, // their spelling
        { name: "SQL", score: 5, answers: 1 },
        { name: "Rust", score: null, answers: 0 },
    ]);
});

test("badges carry the day they were earned, and the next one is the closest", () => {
    const none = badgesFor({ interviewDays: [], reached: new Map(), currentStreak: 0, scores: [] });
    assert.ok(none.badges.every((b) => b.earnedAt === null));
    assert.deepEqual(none.next, { label: "First interview", remaining: 1 });

    const some = badgesFor({
        interviewDays: Array.from({ length: 12 }, (_, i) => `2026-03-${String(i + 1).padStart(2, "0")}`),
        reached: new Map([[1, "2026-03-01"], [2, "2026-03-02"], [3, "2026-03-03"]]),
        currentStreak: 1,
        scores: [{ score: 72, day: "2026-03-02" }, { score: 84, day: "2026-03-05" }, { score: 88, day: "2026-03-06" }],
    });
    assert.deepEqual(
        some.badges.filter((b) => b.earnedAt).map((b) => [b.label, b.earnedAt]),
        [["First interview", "2026-03-01"], ["3-day streak", "2026-03-03"], ["10 interviews", "2026-03-10"], ["Scored 80 or more", "2026-03-05"]],
    );
    assert.deepEqual(some.next, { label: "25 interviews", remaining: 13 });
});

test("usernames are offered from the name", () => {
    assert.deepEqual(handleIdeas("Aarav Mehta").slice(0, 3), ["aaravmehta", "aaravmehta2", "aaravmehta3"]);
    for (const name of ["José Ñandú", "李雷", "A", "Admin", "x".repeat(80), "Anne-Marie O'Neil"]) {
        for (const idea of handleIdeas(name)) assert.equal(settingsSchema.parse({ handle: idea }).handle, idea);
    }
    assert.ok(handleIdeas("x".repeat(80)).every((h) => h.length <= HANDLE_MAX));
});

test("usernames, skills and location are checked and tidied", () => {
    assert.equal(settingsSchema.parse({ handle: " @Aarav_Mehta " }).handle, "aarav_mehta");
    for (const handle of ["ab", "a".repeat(31), "has space", "-start", "end-", "two--hyphens", "emoji😀", "zara", "../etc", ""]) assert.equal(settingsSchema.safeParse({ handle }).success, false, handle);
    assert.deepEqual(settingsSchema.parse({ skills: ["React", " react.js ", "", "C++", "Web   performance"] }).skills, ["React", "C++", "Web performance"]);
    assert.equal(settingsSchema.safeParse({ skills: Array.from({ length: 21 }, (_, i) => `skill ${i}`) }).success, false);
    assert.equal(settingsSchema.safeParse({ skills: ["x".repeat(31)] }).success, false);
    assert.equal(settingsSchema.parse({ location: "  Pune,  India " }).location, "Pune, India");
    assert.equal(settingsSchema.parse({ location: " " }).location, null);
});

test("visitors never get private details", () => {
    const profile = {
        name: "Asha Rao",
        handle: "asha",
        publicProfile: true,
        location: "Pune",
        targetRole: "frontend-engineer",
        level: "fresher",
        githubUrl: null,
        linkedinUrl: null,
        portfolioUrl: null,
        addedSkills: ["Rust", "SQL"],
        skills: [
            { name: "React", score: 8.5, answers: 4 },
            { name: "SQL", score: 4, answers: 2 },
            { name: "Graphs", score: 3, answers: 2 },
            { name: "Rust", score: null, answers: 0 },
        ],
        scores: null,
        coding: { interviews: 2, average: 64, best: 71 },
        today: "2026-12-29",
        days: [],
        streak: { current: 0, longest: 0 },
        badges: [
            { kind: "interviews", at: 1, label: "First interview", earnedAt: "2026-12-01" },
            { kind: "interviews", at: 10, label: "10 interviews", earnedAt: null },
        ],
        next: { label: "10 interviews", remaining: 9 },
        recent: [{ id: 7, role: "frontend-engineer", problem: null, level: "fresher", status: "completed", score: 41, day: "2026-12-28" }],
        best: [{ id: 5, role: "coding", problem: "Two Sum", level: "fresher", score: 88, day: "2026-12-02" }],
    } satisfies Profile;
    const view = publicView(profile);
    assert.deepEqual(Object.keys(view).sort(), ["badges", "best", "coding", "days", "githubUrl", "handle", "level", "linkedinUrl", "location", "name", "portfolioUrl", "scores", "skills", "streak", "targetRole", "today"]);
    // the weak skill they added is there without its score; the one they didn't add isn't there at all
    assert.deepEqual(view.skills, [{ name: "React", score: 8.5, answers: 4 }, { name: "Rust", score: null, answers: 0 }, { name: "SQL", score: null, answers: 0 }]);
    assert.deepEqual(view.badges.map((b) => b.label), ["First interview"]);
    assert.deepEqual(view.best, [{ role: "coding", problem: "Two Sum", level: "fresher", score: 88, day: "2026-12-02" }]);
});
