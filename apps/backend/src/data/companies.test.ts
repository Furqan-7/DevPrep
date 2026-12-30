import { test } from "node:test";
import assert from "node:assert/strict";
import { COMPANIES, companyBrief, findCompany, isAskedAt } from "./companies";
import { InterviewSessionSchema } from "../types";

test("matches the bank's company names, with dates and other brands", () => {
    assert.ok(isAskedAt(["Google (Oct 2026)"], "Google"));
    assert.ok(isAskedAt(["YouTube"], "google"));
    assert.ok(isAskedAt(["Facebook"], "Meta"));
    assert.ok(isAskedAt(["AWS"], "Amazon"));
    assert.ok(!isAskedAt(["Amazon", "Uber"], "Google"));
    assert.ok(!isAskedAt([], "Google"));
});

test("names are unique and accepted by the API", () => {
    assert.equal(new Set(COMPANIES.map((c) => c.name)).size, COMPANIES.length);
    for (const { name } of COMPANIES) {
        const body = { role: "backend-engineer", difficulty: "senior", company: name };
        assert.ok(InterviewSessionSchema.safeParse(body).success, name);
    }
});

test("briefs the model on known companies and never lets it claim a real question", () => {
    assert.match(companyBrief("Amazon"), /Leadership Principles/);
    assert.equal(findCompany("Acme"), undefined);
    assert.ok(!companyBrief("Acme").includes("undefined"));
    for (const name of ["Amazon", "Acme"]) assert.match(companyBrief(name), /Never claim it is a real question/);
});
