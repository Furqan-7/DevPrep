import assert from "node:assert/strict";
import { createServer, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, mock, test } from "node:test";

/** Zara's reply when the AI is busy, stuck or breaks off, against a local stand-in for Gemini. */

type Answer = (res: ServerResponse) => void;
const REPLY = "[SPOKEN]Good answer. What is a closure, in your own words?[/SPOKEN]\n[METRICS]\nScore: 8\n[/METRICS]";

const piece = (text: string) => `data: ${JSON.stringify({ candidates: [{ content: { role: "model", parts: [{ text }] }, index: 0 }] })}\r\n\r\n`;
const answers = (text: string): Answer => (res) => {
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    for (let i = 0; i < text.length; i += 9) res.write(piece(text.slice(i, i + 9)));
    res.end();
};
const breaksAfter = (text: string): Answer => (res) => {
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    res.write(piece(text));
    setTimeout(() => res.destroy(), 30);
};
const refuses = (status: number): Answer => (res) => void res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify({ error: { message: "The model is overloaded." } }));

let next: Answer[] = [];
let asked: string[] = [];
const gemini = createServer((req, res) => {
    const model = /models\/([^:]+):/.exec(req.url!)![1]!;
    asked.push(model);
    req.resume().on("end", () => (next.shift() ?? answers(REPLY))(res));
});

let lib: typeof import("./spoken-reply");
let health: typeof import("./health");
before(async () => {
    await new Promise<void>((resolve) => gemini.listen(0, "127.0.0.1", resolve));
    process.env.GEMINI_BASE_URL = `http://127.0.0.1:${(gemini.address() as AddressInfo).port}`;
    process.env.GEMINI_INTERVIEW_MODEL = "first";
    health = await import("./health");
    lib = await import("./spoken-reply");
});
after(() => {
    gemini.close();
    gemini.closeAllConnections();
});

let now = Date.now();
beforeEach(() => {
    next = [];
    asked = [];
    // Later than any rest from the test before
    now += 10 * 60_000;
    mock.timers.reset();
    mock.timers.enable({ apis: ["Date"], now });
});

async function reply(fallback?: string) {
    const heard: string[] = [];
    let ends = 0;
    const result = await lib.streamSpokenReply("prompt", (t) => heard.push(t), () => ends++, fallback).catch((err: Error) => err);
    return { result, heard: heard.join(""), ends };
}

test("a busy model is replaced by the next one, and left out for a minute", async () => {
    next = [refuses(503)];
    const first = await reply();
    assert.deepEqual([first.heard, first.ends, asked.length], ["Good answer. What is a closure, in your own words?", 1, 2]);
    assert.deepEqual(health.failingParts(), []);

    await reply();
    assert.ok(asked[2] !== "first" && asked.length === 3);

    mock.timers.setTime(now + 61_000);
    await reply();
    assert.equal(asked[3], "first");
});

test("an empty answer counts as busy", async () => {
    next = [answers("")];
    assert.equal((await reply()).heard, "Good answer. What is a closure, in your own words?");
});

test("what was said is never said again, and the interview goes on with the planned question", async () => {
    next = [breaksAfter("[SPOKEN]Good answer, and a clear example. Now let me ask")];
    const broken = await reply("Let's go on. What is a closure?");
    assert.match(broken.heard, /^Good answer, and a clear example\. .*Let's go on\. What is a closure\?$/);
    assert.deepEqual([broken.heard.match(/Good answer/g)!.length, asked.length, broken.ends], [1, 1, 1]);
});

test("a reply that was said completely is fine without the notes after it", async () => {
    next = [breaksAfter("[SPOKEN]Good answer. What is a closure?[/SPOKEN]\n[METR")];
    const { heard, ends, result } = await reply("unused");
    assert.deepEqual([heard, ends, (result as { spoken: string }).spoken], ["Good answer. What is a closure?", 1, "Good answer. What is a closure?"]);
});

test("without any model it says the fallback, or tells the caller", async () => {
    next = [refuses(429), refuses(429), refuses(429)];
    assert.deepEqual(await reply("Let's go on. What is a closure?"), { result: { spoken: "Let's go on. What is a closure?", full: "" }, heard: "Let's go on. What is a closure?", ends: 1 });
    assert.deepEqual(health.failingParts(), ["ai"]);

    // Only the two that weren't asked yet are left
    next = [refuses(429), refuses(429)];
    assert.ok((await reply()).result instanceof Error);
    assert.equal(asked.length, 5);
    // All of them are resting now, so all of them are worth another try
    assert.equal((await reply()).heard, "Good answer. What is a closure, in your own words?");
    assert.deepEqual(health.failingParts(), []);
});

test("a model that never answers is given up on", async () => {
    mock.timers.reset();
    mock.timers.enable({ apis: ["setTimeout", "Date"], now });
    next = [() => {}];
    const waiting = reply();
    while (!asked.length) await new Promise((resolve) => setImmediate(resolve));
    mock.timers.tick(6000);
    assert.equal((await waiting).heard, "Good answer. What is a closure, in your own words?");
    assert.equal(asked.length, 2);
});
