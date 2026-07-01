/*
  Warnings:

  - Changed the type of `provider` on the `LinkedEmail` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "EmailProvider" AS ENUM ('GMAIL', 'OUTLOOK');

-- AlterTable
ALTER TABLE "LinkedEmail" DROP COLUMN "provider",
ADD COLUMN     "provider" "EmailProvider" NOT NULL;

-- DropEnum
DROP TYPE "EmailProviders";
