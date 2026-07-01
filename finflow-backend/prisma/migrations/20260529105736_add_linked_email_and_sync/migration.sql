/*
  Warnings:

  - Changed the type of `provider` on the `LinkedEmail` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "EmailProviders" AS ENUM ('GMAIL', 'OUTLOOK');

-- AlterTable
ALTER TABLE "LinkedEmail" DROP COLUMN "provider",
ADD COLUMN     "provider" "EmailProviders" NOT NULL;

-- DropEnum
DROP TYPE "EmailProvider";
