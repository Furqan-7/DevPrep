import dotenv from "dotenv";
import path from "path";
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, "../../../packages/database/.env") });
if (process.env.DATABASE_URL) {
  process.env.DATABASE_URL = process.env.DATABASE_URL.replace("&channel_binding=require", "").replace("channel_binding=require&", "");
}
console.log("[Backend Startup] DATABASE_URL:", process.env.DATABASE_URL ? process.env.DATABASE_URL.replace(/:[^:@]+@/, ":***@") : "UNDEFINED");

import { startMonitoring } from "./lib/monitoring";
startMonitoring("api");

import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import authRouter from "./routes/auth.route";
import interviewRouter from "./routes/interview.route";
import resumeRouter from "./routes/resume.route";
import applicationRouter from "./routes/application.route";
import codingRouter from "./routes/coding.route";
import insightsRouter from "./routes/insights.route";
import adminRouter from "./routes/admin.route";
import publicRouter from "./routes/public.route";
import accountRouter from "./routes/account.route";
import { prisma } from "@repo/database";
import { failingParts, setFailing } from "./lib/health";
import { startEmailTimer } from "./services/notification.service";

const app = express();
// Behind one proxy req.ip is the client's address, which the rate limits key on. Set TRUST_PROXY
// to the number of proxies in front of the server. On Render see lib/visitor.ts instead.
app.set("trust proxy", Number(process.env.TRUST_PROXY ?? 1));
app.use(express.json());
// Parse cookies: Google sign-in keeps its state in one.
app.use(cookieParser());


app.use(cors({
  origin: process.env.CORS_ORIGIN || process.env.FRONTEND_URL || "*",
  credentials: true,
}));


app.get("/health", (req, res) => {
  const failing = failingParts();
  // One lost connection isn't a database that is down: look again, for the next time someone asks
  if (failing.includes("database")) prisma.$queryRaw`SELECT 1`.then(() => setFailing("database", false), () => {});
  res.status(200).json({
    status: "ok",
    failing,
    timestamp: new Date().toISOString(),
  });
});


app.use('/api/auth', authRouter);
app.use('/api/interview', interviewRouter);
app.use('/api/resume', resumeRouter);
app.use('/api/applications', applicationRouter);
app.use('/api/coding', codingRouter);
app.use('/api/insights', insightsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/public', publicRouter);
app.use('/api/account', accountRouter);



const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is Running on Port ${PORT}`);
  startEmailTimer();
});
