-- CreateEnum
CREATE TYPE "EmailProvider" AS ENUM ('GMAIL', 'OUTLOOK');

-- AlterTable
ALTER TABLE "BankAccount" ADD COLUMN     "lastSyncedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "LinkedEmail" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "emailAddress" TEXT NOT NULL,
    "provider" "EmailProvider" NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "lastSyncedAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LinkedEmail_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LinkedEmail_userId_idx" ON "LinkedEmail"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "LinkedEmail_userId_emailAddress_key" ON "LinkedEmail"("userId", "emailAddress");

-- AddForeignKey
ALTER TABLE "LinkedEmail" ADD CONSTRAINT "LinkedEmail_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
