/*
  Warnings:

  - You are about to drop the column `totpEnabled` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `totpSecret` on the `User` table. All the data in the column will be lost.
  - You are about to drop the `RecoveryCode` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "RecoveryCode" DROP CONSTRAINT "RecoveryCode_userId_fkey";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "totpEnabled",
DROP COLUMN "totpSecret";

-- DropTable
DROP TABLE "RecoveryCode";
