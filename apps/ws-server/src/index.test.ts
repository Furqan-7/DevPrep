import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { WebSocket, WebSocketServer } from "ws";

/**
 * Runs the real voice server against local stand-ins for the backend, the speech service and
 * the voice service, and counts what reaches them: the last two cost money.
 */

const SECRET = "I once deleted the production database";
const signIn = (userId: number) => `x.${Buffer.from(JSON.stringify({ userId })).toString("base64url")}.x`;
const ASHA = signIn(1); // interview 77 is hers
const OTHER = signIn(2);
const EXPIRED = signIn(3);

let transcriptions = 0;
let spoken: string[] = [];
let answers: { sessionId: number; candidateAnswer: string }[] = [];
let voiceWorks = true;
let voiceDelay = 0;
let speechWorks = true;
let backendDelay = 0;

const backend = createServer((req, res) => {
    let body = "";
    req.on("data", (d) => (body += d));
    req.on("end", () => {
        const token = req.headers.token;
        const message = JSON.parse(body);
        if (token === EXPIRED) return void res.writeHead(403).end("{}");
        if (token !== ASHA || message.sessionId !== 77) return void res.writeHead(404).end();
        if (req.url === "/api/interview/prewarm") return void setTimeout(() => res.writeHead(204).end(), backendDelay);
        answers.push(message);
        if (message.candidateAnswer === "one too many") return void res.writeHead(429).end(JSON.stringify({ message: "That's all for today." }));
        res.writeHead(200, { "Content-Type": "text/event-stream" });
        const event = (data: object) => res.write(`data: ${JSON.stringify(data)}\n\n`);
        event({ type: "spoken_chunk", text: "Good. What is a closure?" });
        event({ type: "spoken_end" });
        event({ type: "turn_result", isComplete: false, score: 8, nextQuestion: "What is a closure?", questionNum: 2, totalQuestions: 10 });
        res.end();
    });
});
const speechToText = createServer((req, res) => {
    transcriptions++;
    req.resume().on("end", () => res.writeHead(speechWorks ? 200 : 401, { "Content-Type": "application/json" }).end(JSON.stringify({ text: SECRET })));
});
const voiceHttp = createServer();
new WebSocketServer({ server: voiceHttp, verifyClient: (_info, done) => void setTimeout(() => done(voiceWorks), voiceDelay) }).on("connection", (ws) => {
    ws.on("message", (data) => {
        const message = JSON.parse(data.toString());
        if (message.type === "Speak") {
            spoken.push(message.text);
            ws.send(Buffer.alloc(480));
        }
        if (message.type === "Flush") ws.send(JSON.stringify({ type: "SpeechMetadata" }));
    });
});

const listen = (server: Server) => new Promise<number>((resolve) => server.listen(0, "127.0.0.1", () => resolve((server.address() as AddressInfo).port)));
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let voiceServer: ChildProcess;
let port = 0;
let log = "";

before(async () => {
    const [backendPort, speechPort, voicePort] = await Promise.all([backend, speechToText, voiceHttp].map(listen));
    const free = createServer();
    port = await listen(free);
    await new Promise((resolve) => free.close(resolve));
    voiceServer = spawn(process.execPath, [path.join(__dirname, "index.js")], {
        env: {
            ...process.env,
            PORT: String(port),
            BACKEND_URL: `http://127.0.0.1:${backendPort}`,
            GROQ_API_KEY: "test",
            GROQ_BASE_URL: `http://127.0.0.1:${speechPort}`,
            DEEPGRAM_API_KEY: "test",
            DEEPGRAM_BASE_URL: `ws://127.0.0.1:${voicePort}`,
        },
    });
    voiceServer.stdout!.on("data", (d) => (log += d));
    voiceServer.stderr!.on("data", (d) => (log += d));
    for (let i = 0; i < 100 && !log.includes("Running on port"); i++) await wait(100);
});

after(() => {
    voiceServer.kill();
    for (const server of [backend, speechToText, voiceHttp]) {
        server.close();
        server.closeAllConnections();
    }
});

beforeEach(() => {
    transcriptions = 0;
    spoken = [];
    answers = [];
    voiceWorks = true;
    voiceDelay = 0;
    speechWorks = true;
    backendDelay = 0;
    log = "";
});

interface Browser {
    say: (message: object | Buffer) => void;
    received: any[];
    /** The next message of this type. */
    next: (type: string) => Promise<any>;
    closed: () => number | null;
    leave: () => void;
}

async function connect(): Promise<Browser> {
    const ws = new WebSocket(`ws://127.0.0.1:${port}`);
    const received: any[] = [];
    let closed: number | null = null;
    ws.on("message", (data, isBinary) => received.push(isBinary ? { type: "sound" } : JSON.parse(data.toString())));
    ws.on("close", (code) => (closed = code));
    await new Promise((resolve, reject) => ws.on("open", resolve).on("error", reject));
    return {
        say: (message) => ws.send(Buffer.isBuffer(message) ? message : JSON.stringify(message)),
        received,
        next: async (type) => {
            for (let i = 0; i < 100; i++) {
                const index = received.findIndex((m) => m.type === type);
                if (index >= 0) return received.splice(0, index + 1).at(-1);
                await wait(30);
            }
            throw new Error(`No "${type}" message; got ${JSON.stringify(received)}`);
        },
        closed: () => closed,
        leave: () => ws.close(),
    };
}

const join = (token: string, more: object = {}) => ({ type: "init_session", sessionId: 77, token, ...more });
const answer = [{ type: "speech_started" }, Buffer.alloc(32_000), { type: "speech_ended", questionNum: 1 }];

test("nobody is heard or answered before the interview is known to be theirs", async () => {
    const stranger = await connect();
    stranger.say({ type: "repeat_question", question: "Read this out for free" });
    for (const message of answer) stranger.say(message);
    stranger.say({ type: "typed_answer", text: "hello" });
    await wait(300);
    assert.deepEqual([stranger.received, transcriptions, spoken, answers], [[], 0, [], []]);
    stranger.leave();
});

test("naming someone else's interview neither opens it nor cuts its owner off", async () => {
    const asha = await connect();
    asha.say(join(ASHA, { firstQuestion: "Tell me about yourself." }));
    await asha.next("tts_end");

    for (const token of [OTHER, "", undefined]) {
        const thief = await connect();
        thief.say(join(token as string, { firstQuestion: "Say this." }));
        for (const message of answer) thief.say(message);
        const refusal = await thief.next("error");
        assert.deepEqual([refusal.refused, refusal.message], [true, "This interview couldn't be opened. Please start it again."]);
        thief.leave();
    }
    const expired = await connect();
    expired.say(join(EXPIRED));
    assert.match((await expired.next("error")).message, /sign in again/);
    expired.leave();

    assert.equal(asha.closed(), null);
    assert.deepEqual([transcriptions, spoken], [0, ["Hi, I'm Zara, your AI interviewer at DevPrep. Tell me about yourself."]]);

    // The owner's own newer connection does take over
    const again = await connect();
    again.say(join(ASHA));
    await wait(300);
    assert.equal(asha.closed(), 4001);
    again.leave();
});

test("an answer sent right after connecting waits for the check, and isn't written to the log", async () => {
    backendDelay = 400;
    const asha = await connect();
    asha.say(join(ASHA));
    asha.say({ type: "start_recording", mimeType: "audio/wav", sampleRate: 16000 });
    for (const message of answer) asha.say(message);
    await wait(150);
    assert.equal(transcriptions, 0);
    assert.equal((await asha.next("transcript")).text, SECRET);
    const turn = await asha.next("turn_complete");
    assert.equal(turn.nextQuestion, "What is a closure?");
    assert.deepEqual([transcriptions, answers.length, answers[0]!.candidateAnswer], [1, 1, SECRET]);
    assert.ok(log.includes("Transcribed in") && !log.includes("production database") && !log.includes("closure"), log);
    asha.leave();
});

test("the interview goes on in writing when the voice fails", async () => {
    voiceWorks = false;
    const asha = await connect();
    asha.say(join(ASHA, { firstQuestion: "Tell me about yourself." }));
    assert.match((await asha.next("ai_text_chunk")).text, /Tell me about yourself/);
    assert.equal((await asha.next("tts_end")).silent, true);
    asha.say({ type: "typed_answer", text: "I build websites" });
    assert.match((await asha.next("ai_text_chunk")).text, /Good/);
    assert.equal((await asha.next("tts_end")).silent, true);
    assert.equal((await asha.next("turn_complete")).questionNum, 2);
    asha.leave();
});

test("leaving or talking while the voice is still connecting doesn't end the server", async () => {
    voiceDelay = 300;
    for (const leaves of [true, false]) {
        const asha = await connect();
        asha.say(join(ASHA, { firstQuestion: "Tell me about yourself." }));
        await asha.next("ai_text_chunk");
        if (leaves) asha.leave();
        else asha.say({ type: "speech_started" });
        await wait(200);
        asha.leave();
    }
    assert.equal(voiceServer.exitCode, null, log);
});

test("the health page names what isn't working, until it works again", async () => {
    const failing = async () => (await (await fetch(`http://127.0.0.1:${port}/health`)).json() as { failing: string[] }).failing;
    voiceWorks = speechWorks = false;
    const asha = await connect();
    asha.say(join(ASHA, { firstQuestion: "Tell me about yourself." }));
    for (const message of answer) asha.say(message);
    await asha.next("error");
    assert.deepEqual(await failing(), ["speech", "voice"]);

    voiceWorks = speechWorks = true;
    for (const message of answer) asha.say(message);
    await asha.next("sound");
    await asha.next("turn_complete");
    assert.deepEqual(await failing(), []);
    asha.leave();
});

test("a limit set by the backend is explained to the candidate", async () => {
    const asha = await connect();
    asha.say(join(ASHA));
    asha.say({ type: "typed_answer", text: "one too many" });
    assert.equal((await asha.next("error")).message, "That's all for today.");
    asha.leave();
});

test("a message that is far too big ends the connection", async () => {
    const asha = await connect();
    asha.say(join(ASHA));
    asha.say(Buffer.alloc(3 * 1024 * 1024));
    await wait(300);
    assert.equal(asha.closed(), 1009);
});

test("a busy speech service is tried again soon, or not at all", async () => {
    process.env.GROQ_API_KEY ||= "test";
    const { retryIn } = await import("./services/transcription.service");
    const refusal = (status: number | undefined, retryAfter?: string) => ({ status, headers: new Headers(retryAfter ? { "retry-after": retryAfter } : {}) });
    assert.equal(retryIn(refusal(429, "2"), 0), 2000);
    assert.equal(retryIn(refusal(429, "1800"), 0), null); // the daily limit: the candidate shouldn't wait for that
    assert.equal(retryIn(refusal(503), 0), 400);
    assert.equal(retryIn(refusal(undefined), 1), 1200); // couldn't be reached
    assert.equal(retryIn(refusal(400), 0), null);
});
