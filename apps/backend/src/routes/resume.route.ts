import express, { Router } from "express";
import { MiddleWhere } from "../Middlewhere";
import { aiLimit } from "../lib/rate-limit";
import {
    createCoverLetter,
    createMatch,
    deleteCoverLetter,
    deleteResume,
    getResume,
    listCoverLetters,
    updateCoverLetter,
    uploadResume,
} from "../controllers/resume.controller";

const router: Router = Router();

router.use(MiddleWhere);
router.get("/", getResume);
router.put("/", express.raw({ type: "application/pdf", limit: "5mb" }), uploadResume);
router.delete("/", deleteResume);
router.post("/match", aiLimit, createMatch);
router.post("/cover-letter", aiLimit, createCoverLetter);
router.get("/cover-letters", listCoverLetters);
router.patch("/cover-letters/:id", updateCoverLetter);
router.delete("/cover-letters/:id", deleteCoverLetter);

export default router;
