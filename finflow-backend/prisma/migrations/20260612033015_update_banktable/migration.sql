/*
  Warnings:

  - A unique constraint covering the columns `[userId,accountNumber,bankName]` on the table `BankAccount` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "BankAccount_userId_accountNumber_bankName_key" ON "BankAccount"("userId", "accountNumber", "bankName");
