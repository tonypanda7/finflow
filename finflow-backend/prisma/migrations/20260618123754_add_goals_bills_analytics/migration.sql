-- AlterTable
ALTER TABLE "Goal" ADD COLUMN     "completedAt" TIMESTAMP(3),
ADD COLUMN     "description" TEXT,
ADD COLUMN     "emoji" TEXT NOT NULL DEFAULT '🎯',
ADD COLUMN     "isCompleted" BOOLEAN NOT NULL DEFAULT false;
