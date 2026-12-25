CREATE TABLE "WebSession" (
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    CONSTRAINT "WebSession_pkey" PRIMARY KEY ("tokenHash")
);

CREATE INDEX "WebSession_userId_idx" ON "WebSession"("userId");

ALTER TABLE "WebSession" ADD CONSTRAINT "WebSession_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
