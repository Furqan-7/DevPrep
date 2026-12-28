-- AlterTable
ALTER TABLE "UserSettings" ADD COLUMN     "setupDoneAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "InterviewSession" ADD COLUMN     "company" TEXT,
ADD COLUMN     "length" INTEGER NOT NULL DEFAULT 10;

-- AlterTable
ALTER TABLE "InterviewQuestion" ADD COLUMN     "skipped" BOOLEAN NOT NULL DEFAULT false;

