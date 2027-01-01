import { prewarmInterview, startInterview, submitAnswer, streamInterviewTurn } from "../controllers/interview.controller";
import { createAttempt, createReport, deleteSession, getSession, listSessions, shareSession, unshareSession } from "../controllers/report.controller";
import { Router } from "express";
import { MiddleWhere } from "../Middlewhere";
import { aiLimit, interviewStartLimit, interviewTurnLimit, prewarmLimit, transcriptionLimit } from "../lib/rate-limit";
import { dailyInterviewLimit } from "../services/daily-limit.service";

const routes: Router = Router();

routes.post('/generate', MiddleWhere, interviewStartLimit, dailyInterviewLimit, startInterview);
// Called by ws-server with the candidate's token; only for the candidate's own interviews
routes.post('/turn-stream', MiddleWhere, interviewTurnLimit, streamInterviewTurn);
routes.post('/prewarm', MiddleWhere, prewarmLimit, prewarmInterview);
routes.post('/answer', MiddleWhere, interviewTurnLimit, submitAnswer);

// The website asks here before it transcribes a recording: signed in, and within the limit
routes.post('/transcription-access', MiddleWhere, transcriptionLimit, (_req, res) => { res.json({ success: true }); });

// Post-interview feedback
routes.get('/sessions', MiddleWhere, listSessions);
routes.get('/sessions/:id', MiddleWhere, getSession);
routes.delete('/sessions/:id', MiddleWhere, deleteSession);
routes.post('/sessions/:id/report', MiddleWhere, aiLimit, createReport);
routes.post('/questions/:id/attempts', MiddleWhere, aiLimit, createAttempt);
routes.post('/sessions/:id/share', MiddleWhere, shareSession);
routes.delete('/sessions/:id/share', MiddleWhere, unshareSession);

export default routes;
