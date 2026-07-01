/*
  Warnings:

  - The values [EMAIL] on the enum `TransactionSource` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `gmailMessageId` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the column `transactionHash` on the `Transaction` table. All the data in the column will be lost.
  - You are about to drop the `LinkedEmail` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "TransactionSource_new" AS ENUM ('SMS', 'MANUAL');
ALTER TABLE "public"."Transaction" ALTER COLUMN "source" DROP DEFAULT;
ALTER TABLE "Transaction" ALTER COLUMN "source" TYPE "TransactionSource_new" USING ("source"::text::"TransactionSource_new");
ALTER TYPE "TransactionSource" RENAME TO "TransactionSource_old";
ALTER TYPE "TransactionSource_new" RENAME TO "TransactionSource";
DROP TYPE "public"."TransactionSource_old";
ALTER TABLE "Transaction" ALTER COLUMN "source" SET DEFAULT 'MANUAL';
COMMIT;

-- DropForeignKey
ALTER TABLE "LinkedEmail" DROP CONSTRAINT "LinkedEmail_userId_fkey";

-- DropIndex
DROP INDEX "Transaction_gmailMessageId_key";

-- DropIndex
DROP INDEX "Transaction_transactionHash_key";

-- AlterTable
ALTER TABLE "Transaction" DROP COLUMN "gmailMessageId",
DROP COLUMN "transactionHash";

-- DropTable
DROP TABLE "LinkedEmail";

-- DropEnum
DROP TYPE "EmailProvider";
