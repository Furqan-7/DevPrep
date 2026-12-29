import assert from "node:assert/strict";
import { test } from "node:test";
import { pageOf } from "./usage.service";

test("pages are counted without ids or tokens", () => {
    assert.equal(pageOf("/"), "/");
    assert.equal(pageOf("/r/Abc-123"), "/r/[token]");
    assert.equal(pageOf("/u/asha-rao"), "/u/[username]");
    assert.equal(pageOf("/dashboard/reports/42?x=1"), "/dashboard/reports/[id]");
    assert.equal(pageOf("/dashboard/coding/"), "/dashboard/coding");
    assert.equal(pageOf("/dashboard/ai-interview/how-it-works"), "/dashboard/ai-interview/how-it-works");
    assert.equal(pageOf("/dashboard/ai-interview/qa-engineer/session?session=9#x"), "/dashboard/ai-interview/[role]/session");
});

test("anything else isn't counted", () => {
    for (const path of ["", "/admin", "/auth/reset-password", "/dashboard/x/y/z/w", "/asha@example.com"]) assert.equal(pageOf(path), null);
});
