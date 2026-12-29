-- AlterTable
ALTER TABLE "UserSettings" ADD COLUMN     "handle" TEXT,
ADD COLUMN     "location" TEXT,
ADD COLUMN     "publicProfile" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "skills" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateIndex
CREATE UNIQUE INDEX "UserSettings_handle_key" ON "UserSettings"("handle");
