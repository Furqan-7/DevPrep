import { Router } from "express";
import { MiddleWhere } from "../Middlewhere";
import { aiLimit } from "../lib/rate-limit";
import { createSubmission, listProblems, listSubmissions } from "../controllers/coding.controller";

const router: Router = Router();

router.get("/problems", listProblems);
router.get("/submissions", MiddleWhere, listSubmissions);
router.post("/submissions", MiddleWhere, aiLimit, createSubmission);

export default router;
