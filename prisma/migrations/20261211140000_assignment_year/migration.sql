-- AlterTable
ALTER TABLE "Assignment" ADD COLUMN "year" INTEGER;

-- CreateIndex
CREATE INDEX "Assignment_eventId_idx" ON "Assignment"("eventId");
