/*
  Warnings:

  - A unique constraint covering the columns `[transactionHash]` on the table `Transaction` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "TransactionSource" AS ENUM ('EMAIL', 'SMS', 'MANUAL');

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "source" "TransactionSource" NOT NULL DEFAULT 'MANUAL',
ADD COLUMN     "transactionHash" TEXT;

-- CreateTable
CREATE TABLE "ImportedSms" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "smsId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImportedSms_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ImportedSms_userId_idx" ON "ImportedSms"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ImportedSms_userId_smsId_key" ON "ImportedSms"("userId", "smsId");

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_transactionHash_key" ON "Transaction"("transactionHash");
