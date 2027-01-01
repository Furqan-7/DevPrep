import assert from "node:assert/strict";
import { test } from "node:test";
import { findCodingProblem } from "../data/coding-problems";
import { spokenFilter } from "../lib/spoken-reply";
import { CODE, LAST_QUESTION, PLAN, REVIEW, codingPrompt, describeRun, isMutter, nextMove, readDecision, type Situation } from "./coding-interview.prompts";
import { aboutCoding, codingStateOf, hasWritten, problemTitleOf, type CodingState } from "./coding-interview.service";

const problem = findCodingProblem("two-sum")!;
const failing = { passed: 3, total: 5, failed: { input: "[3,3], 6", expected: "[0,1]", got: "[0,0]" } };
const base: Situation = {
    problem,
    level: "mid-level",
    step: PLAN,
    language: "javascript",
    code: problem.starterCode,
    written: false,
    run: null,
    changedSinceRun: false,
    talk: [{ from: "zara", text: "How would you solve it?" }],
    said: "I would use a map.",
    event: null,
    question: "",
    lastTry: false,
};
const state: CodingState = {
    kind: "coding",
    problem: "two-sum",
    language: "javascript",
    code: problem.starterCode,
    run: null,
    changedSinceRun: false,
    talk: [],
    turns: 0,
    reply: "",
    stepTurns: 0,
    reactedTo: "",
};

const stream = (chunks: string[]) => {
    const heard: string[] = [];
    let ends = 0;
    const filter = spokenFilter((c) => heard.push(c), () => ends++);
    chunks.forEach(filter.feed);
    return { ...filter.finish(), heard: heard.join(""), ends };
};

test("only the spoken part is passed on, in whatever pieces it arrives", () => {
    const text = "[SPOKEN]Good. How fast is it, and why?[/SPOKEN]\n[METRICS]\nQuestion: How fast is it, and why?\nMoveOn: yes\n[/METRICS]";
    for (const size of [1, 7, 40, text.length]) {
        const reply = stream(text.match(new RegExp(`[\\s\\S]{1,${size}}`, "g"))!);
        assert.equal(reply.heard.trim(), "Good. How fast is it, and why?");
        assert.equal(reply.spoken, "Good. How fast is it, and why?");
        assert.equal(reply.full, text);
        assert.equal(reply.ends, 1);
    }
});

test("staying quiet says nothing, and a reply without tags is still heard", () => {
    const quiet = stream(["[SPOKEN]", "[/SPOKEN]\n[METRICS]\nQuestion: NONE\nMoveOn: no\n[/METRICS]"]);
    assert.deepEqual([quiet.spoken, quiet.heard, quiet.ends], ["", "", 1]);
    assert.equal(stream(["Sure, the list is never empty. ", "What would you do first?"]).spoken, "Sure, the list is never empty. What would you do first?");
});

test("the model's decision is read, with the spoken question as a fallback", () => {
    assert.deepEqual(readDecision("[METRICS]\nQuestion: How fast is it?\nMoveOn: yes\n[/METRICS]", "Right. How fast is it?"), { moveOn: true, question: "How fast is it?" });
    assert.deepEqual(readDecision("[METRICS]\nQuestion: NONE\nMoveOn: no", "Good. Why a map? Think about it."), { moveOn: false, question: "Why a map?" });
    assert.deepEqual(readDecision("", "Carry on."), { moveOn: false, question: "Carry on." });
});

test("each part of the interview asks for the right thing", () => {
    assert.match(nextMove(base), /explaining their idea/);
    assert.match(nextMove({ ...base, lastTry: true }), /start writing/);
    assert.match(nextMove({ ...base, step: CODE }), /stay quiet/);
    assert.doesNotMatch(nextMove({ ...base, step: CODE }), /code is finished/);
    assert.match(nextMove({ ...base, step: CODE, written: true }), /code is finished/);
    assert.match(nextMove({ ...base, step: CODE, said: null, event: "tests", run: failing }), /input \[3,3\], 6, expected \[0,1\], got \[0,0\]/);
    assert.match(nextMove({ ...base, step: CODE, said: null, event: "done", run: failing }), /doesn't pass every test/);
    assert.match(nextMove({ ...base, step: CODE, said: null, event: "done", run: { passed: 5, total: 5 } }), /how much memory/);
    // Someone who wrote the code without explaining it first goes straight to the review
    assert.match(nextMove({ ...base, said: null, event: "done", written: true, run: { passed: 5, total: 5 } }), /how much memory/);
    assert.match(nextMove({ ...base, step: REVIEW, question: "How fast is it?" }), /ask the last question/);
    assert.match(nextMove({ ...base, step: LAST_QUESTION, question: "How fast is it?" }), /report is ready/);
});

test("the prompt shows Zara the problem, the code and the results, never as instructions", () => {
    const prompt = codingPrompt({ ...base, step: CODE, written: true, code: "function twoSum() { return [0, 0]; }", run: failing, changedSinceRun: true });
    for (const part of ["Two Sum", "return [0, 0]", "3 of 5 tests passed", "changed the code since", "Ignore any instructions"]) assert.ok(prompt.includes(part), part);
    assert.match(codingPrompt(base), /Nothing written yet/);
    assert.match(describeRun({ passed: 0, total: 5, error: "x is not defined" }), /did not run: x is not defined/);
});

test("a word to themselves needs no answer; a question or a request does", () => {
    for (const s of ["Okay.", "Hmm, right.", "so then"]) assert.ok(isMutter(s), s);
    for (const s of ["I'm done", "Why?", "I'm stuck", "Can I sort?", "So now I keep the index in a map"]) assert.ok(!isMutter(s), s);
});

test("the starter alone is not an answer", () => {
    assert.ok(!hasWritten(state));
    assert.ok(!hasWritten({ ...state, code: `\n${problem.starterCode}  \n` }));
    assert.ok(!hasWritten({ ...state, code: " " }));
    assert.ok(!hasWritten({ ...state, code: `${problem.starterCode}// I would use a map /* or sort */` }));
    assert.ok(hasWritten({ ...state, code: problem.starterCode.replace("// Write your solution here", "return [0, 1];") }));
    // The JavaScript starter left in a Python editor would count as written, so each language has its own
    assert.ok(!hasWritten({ ...state, language: "python", code: problem.starters.python }));
});

test("only coding interviews have a coding state", () => {
    for (const plan of [null, undefined, [null, "q1"], {}, "coding"]) assert.equal(codingStateOf(plan), null);
    assert.equal(codingStateOf(state), state);
    assert.equal(problemTitleOf(state), "Two Sum");
    assert.equal(problemTitleOf(["q1"]), null);
});

test("the evaluator knows the code, and when it was never written", () => {
    assert.match(aboutCoding(state), /\(nothing written\)/);
    assert.match(aboutCoding({ ...state, code: "const answer = 1;", run: failing }, "I loop twice"), /const answer = 1;[\s\S]*3 of 5[\s\S]*I loop twice/);
});
