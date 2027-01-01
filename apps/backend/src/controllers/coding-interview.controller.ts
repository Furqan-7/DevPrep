import type { Request, Response } from "express";
import { z } from "zod";
import { findCodingProblem, LANGUAGES } from "../data/coding-problems";
import { BANK_LEVELS } from "../data/question-bank";
import { intParam, parseBody, userIdOf } from "../lib/request";
import { ownsSession } from "../lib/session-access";
import { codingRoomView, createCodingInterview, saveCodingWork } from "../services/coding-interview.service";

/** The coding interview: starting one, opening its room, and keeping the code and test results. */

const startSchema = z.object({
    problem: z.string().min(1).max(100),
    level: z.string().refine((l) => Object.hasOwn(BANK_LEVELS, l), "Pick a level."),
    language: z.enum(LANGUAGES).default("javascript"),
});

const shown = z.string().max(400);
const workSchema = z.object({
    language: z.enum(LANGUAGES),
    code: z.string().max(20000),
    run: z
        .object({
            passed: z.number().int().min(0),
            total: z.number().int().min(1).max(100),
            failed: z.object({ input: shown, expected: shown, got: shown }).optional(),
            error: shown.optional(),
        })
        .refine((r) => r.passed <= r.total, "Run the tests again.")
        .optional(),
});

/** POST /api/coding/interviews */
export const startCodingInterview = async (req: Request, res: Response) => {
    const body = parseBody(startSchema, req, res);
    if (!body) return;
    const problem = findCodingProblem(body.problem);
    if (!problem) return res.status(404).json({ success: false, message: "Problem not found." });
    try {
        const id = await createCodingInterview(userIdOf(res), problem, body.level, body.language);
        return res.status(201).json({ success: true, interview: await codingRoomView(id) });
    } catch (err: any) {
        console.error("[startCodingInterview]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't start the interview. Please try again." });
    }
};

/** GET /api/coding/interviews/:id: the room as it was left, for a refresh or to continue later. */
export const getCodingInterview = async (req: Request, res: Response) => {
    const id = intParam(req, "id");
    try {
        const interview = id && (await ownsSession(id, userIdOf(res))) ? await codingRoomView(id) : null;
        if (!interview) return res.status(404).json({ success: false, message: "Interview not found." });
        return res.json({ success: true, interview });
    } catch (err: any) {
        console.error("[getCodingInterview]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't load this interview." });
    }
};

/** PUT /api/coding/interviews/:id/work: what Zara sees of the editor. */
export const saveWork = async (req: Request, res: Response) => {
    const id = intParam(req, "id");
    const body = parseBody(workSchema, req, res);
    if (!body) return;
    try {
        if (!id || !(await ownsSession(id, userIdOf(res)))) return res.status(404).json({ success: false, message: "Interview not found." });
        if (!(await saveCodingWork(id, body))) return res.status(409).json({ success: false, message: "This interview has finished." });
        return res.json({ success: true });
    } catch (err: any) {
        console.error("[saveWork]", err?.message ?? err);
        return res.status(500).json({ success: false, message: "Couldn't save your code." });
    }
};
