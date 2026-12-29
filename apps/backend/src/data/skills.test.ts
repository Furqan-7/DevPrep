import assert from "node:assert/strict";
import { test } from "node:test";
import { QUESTION_BANK } from "./question-bank";
import { SKILL_NAMES, skillKey, skillOf } from "./skills";

test("every question in the bank has a skill, and no name is left over", () => {
    const used = new Set(QUESTION_BANK.map((q) => `${q.topic}|${q.subtopic}`));
    for (const q of QUESTION_BANK) {
        const names = SKILL_NAMES[q.topic];
        assert.ok(typeof names === "string" || names[q.subtopic], `${q.topic} / ${q.subtopic} has no skill`);
        assert.ok(skillOf(q).length <= 30);
    }
    for (const [topic, names] of Object.entries(SKILL_NAMES)) {
        if (typeof names === "object") for (const subtopic of Object.keys(names)) assert.ok(used.has(`${topic}|${subtopic}`), `${topic} / ${subtopic} isn't in the bank`);
    }
});

test("spellings of one skill share a key, and different skills don't", () => {
    for (const name of ["Node.js", "node js", "NodeJS", "NODE"]) assert.equal(skillKey(name), "node");
    assert.equal(skillKey("JS"), skillKey("JavaScript"));
    assert.equal(skillKey("CI/CD"), skillKey("ci cd"));
    assert.notEqual(skillKey("C"), skillKey("C++"));
    assert.notEqual(skillKey("C++"), skillKey("C#"));
    assert.equal(skillKey(" -- "), "");
    // the names we show must stay apart from each other
    const names = new Set(QUESTION_BANK.map(skillOf));
    assert.equal(new Set([...names].map(skillKey)).size, names.size);
});
