-- Tài khoản AI riêng của từng người (đăng nhập OpenRouter, ChatGPT hoặc dán khoá).
CREATE TABLE "AiConnection" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "secret" TEXT,
    "clientId" TEXT,
    "account" TEXT,
    "model" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AiConnection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "AiConnection_userId_provider_key" ON "AiConnection"("userId", "provider");
