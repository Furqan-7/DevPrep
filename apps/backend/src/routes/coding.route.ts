import { Router } from "express";
import { MiddleWhere } from "../Middlewhere";
import { aiLimit, codingWorkLimit, interviewStartLimit } from "../lib/rate-limit";
import { dailyInterviewLimit } from "../services/daily-limit.service";
import { getCodingInterview, saveWork, startCodingInterview } from "../controllers/coding-interview.controller";
import { createSubmission, listProblems, listSubmissions } from "../controllers/coding.controller";

const router: Router = Router();

router.get("/problems", listProblems);
router.get("/submissions", MiddleWhere, listSubmissions);
router.post("/submissions", MiddleWhere, aiLimit, createSubmission);

// The coding interview. Its turns go through /api/interview/turn-stream, like every interview
router.post("/interviews", MiddleWhere, interviewStartLimit, dailyInterviewLimit, startCodingInterview);
router.get("/interviews/:id", MiddleWhere, getCodingInterview);
router.put("/interviews/:id/work", MiddleWhere, codingWorkLimit, saveWork);

export default router;
