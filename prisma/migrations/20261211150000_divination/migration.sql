-- CreateTable
CREATE TABLE "DivinationProfile" (
    "userId" TEXT NOT NULL PRIMARY KEY,
    "fullName" TEXT,
    "birthDate" TEXT,
    "birthTime" TEXT,
    "gender" TEXT,
    "place" TEXT,
    "faceConsent" BOOLEAN NOT NULL DEFAULT false,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DivinationProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DivinationReading" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "systemId" TEXT NOT NULL,
    "input" TEXT NOT NULL,
    "seed" INTEGER NOT NULL,
    "result" TEXT NOT NULL,
    "aiText" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DivinationReading_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "DivinationReading_userId_createdAt_idx" ON "DivinationReading"("userId", "createdAt");
