-- AlterTable
ALTER TABLE `owner` ADD COLUMN `resetOtp` VARCHAR(191) NULL,
    ADD COLUMN `resetOtpExpiresAt` DATETIME(3) NULL;
