-- AlterTable
ALTER TABLE "Event" ADD COLUMN "sound" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN "notifySound" TEXT NOT NULL DEFAULT 'default';

-- CreateTable
CREATE TABLE "LunarReminderPref" (
    "userId" TEXT NOT NULL PRIMARY KEY,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "days" TEXT NOT NULL DEFAULT '[1,15]',
    "daysBefore" TEXT NOT NULL DEFAULT '[0]',
    "timeOfDay" TEXT NOT NULL DEFAULT '06:00',
    "channels" TEXT NOT NULL DEFAULT '["push"]',
    "sound" TEXT,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "LunarReminderPref_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
