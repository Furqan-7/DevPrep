import { Router } from "express";
import { MiddleWhere } from "../Middlewhere";
import { getInsights, getPracticePlan } from "../controllers/insights.controller";

const router: Router = Router();

router.get("/", MiddleWhere, getInsights);
router.get("/plan", MiddleWhere, getPracticePlan);

export default router;
