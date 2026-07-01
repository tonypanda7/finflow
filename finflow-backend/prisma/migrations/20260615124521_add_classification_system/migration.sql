-- CreateEnum
CREATE TYPE "IdentifierType" AS ENUM ('UPI_MERCHANT', 'UPI_PERSON', 'MERCHANT_NAME', 'REFERENCE');

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "needsReview" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reviewReason" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "dailyReviewTime" TEXT;

-- CreateTable
CREATE TABLE "UserCategoryHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "identifierType" "IdentifierType" NOT NULL,
    "category" "Category" NOT NULL,
    "source" "CategorySource" NOT NULL,
    "useCount" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserCategoryHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserCategoryHistory_userId_idx" ON "UserCategoryHistory"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserCategoryHistory_userId_identifier_key" ON "UserCategoryHistory"("userId", "identifier");

-- CreateIndex
CREATE INDEX "Transaction_needsReview_idx" ON "Transaction"("needsReview");

-- AddForeignKey
ALTER TABLE "UserCategoryHistory" ADD CONSTRAINT "UserCategoryHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
