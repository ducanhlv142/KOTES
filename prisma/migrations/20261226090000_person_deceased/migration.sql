-- AlterTable: đã mất nhưng có thể chưa rõ ngày
ALTER TABLE "Person" ADD COLUMN "deceased" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Person" SET "deceased" = true WHERE "deathDay" IS NOT NULL OR "deathMonth" IS NOT NULL OR "deathYear" IS NOT NULL;
