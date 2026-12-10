-- Brings the database up to schema.prisma: the tables and columns added since the
-- interview schema migration (retries, sharing, question plans, resume, applications,
-- practice progress, coding submissions). Every step is safe on a database that was
-- already partly updated with `prisma db push`.

-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "ApplicationStage" AS ENUM ('SAVED', 'APPLIED', 'INTERVIEWING', 'OFFER', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AlterTable
ALTER TABLE "InterviewQuestion" ADD COLUMN IF NOT EXISTS "bankId" TEXT,
ADD COLUMN IF NOT EXISTS "evaluation" JSONB,
ADD COLUMN IF NOT EXISTS "speakingMs" INTEGER;

-- AlterTable
ALTER TABLE "InterviewReport" ADD COLUMN IF NOT EXISTS "strengths" TEXT;

-- AlterTable
ALTER TABLE "InterviewSession" ADD COLUMN IF NOT EXISTS "introduction" TEXT,
ADD COLUMN IF NOT EXISTS "jobDescription" TEXT,
ADD COLUMN IF NOT EXISTS "plan" JSONB,
ADD COLUMN IF NOT EXISTS "resume" TEXT,
ADD COLUMN IF NOT EXISTS "shareToken" TEXT;

-- userId was TEXT; convert in place so existing interviews keep their owner
ALTER TABLE "InterviewSession" ALTER COLUMN "userId" TYPE INTEGER USING "userId"::integer;

-- CreateTable
CREATE TABLE IF NOT EXISTS "AnswerAttempt" (
    "id" SERIAL NOT NULL,
    "questionId" INTEGER NOT NULL,
    "answer" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "evaluation" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnswerAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Resume" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "fileName" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Resume_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Application" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "jobId" TEXT,
    "company" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT,
    "location" TEXT,
    "notes" TEXT,
    "stage" "ApplicationStage" NOT NULL DEFAULT 'SAVED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ProblemProgress" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "problemId" INTEGER NOT NULL,
    "solvedAt" TIMESTAMP(3),
    "note" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProblemProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "CodingSubmission" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "problem" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "passed" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "review" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodingSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AnswerAttempt_questionId_idx" ON "AnswerAttempt"("questionId");
CREATE UNIQUE INDEX IF NOT EXISTS "Resume_userId_key" ON "Resume"("userId");
CREATE INDEX IF NOT EXISTS "Application_userId_idx" ON "Application"("userId");
CREATE UNIQUE INDEX IF NOT EXISTS "Application_userId_jobId_key" ON "Application"("userId", "jobId");
CREATE UNIQUE INDEX IF NOT EXISTS "ProblemProgress_userId_problemId_key" ON "ProblemProgress"("userId", "problemId");
CREATE INDEX IF NOT EXISTS "CodingSubmission_userId_problem_idx" ON "CodingSubmission"("userId", "problem");
CREATE INDEX IF NOT EXISTS "InterviewQuestion_bankId_idx" ON "InterviewQuestion"("bankId");
CREATE UNIQUE INDEX IF NOT EXISTS "InterviewSession_shareToken_key" ON "InterviewSession"("shareToken");

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "AnswerAttempt" ADD CONSTRAINT "AnswerAttempt_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "InterviewQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
    ALTER TABLE "Resume" ADD CONSTRAINT "Resume_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
    ALTER TABLE "Application" ADD CONSTRAINT "Application_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
    ALTER TABLE "ProblemProgress" ADD CONSTRAINT "ProblemProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
    ALTER TABLE "CodingSubmission" ADD CONSTRAINT "CodingSubmission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
