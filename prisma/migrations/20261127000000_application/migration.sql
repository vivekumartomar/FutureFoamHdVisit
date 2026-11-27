-- CreateTable
CREATE TABLE `users` (
    `id` CHAR(36) NOT NULL,
    `userId` VARCHAR(50) NOT NULL,
    `userIdNormalized` VARCHAR(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    `userName` VARCHAR(100) NULL,
    `userLevel` ENUM('A', 'SM', 'SR') NOT NULL,
    `country` CHAR(2) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_userIdNormalized_key`(`userIdNormalized`),
    INDEX `users_userLevel_id_idx`(`userLevel`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `credentials` (
    `userId` CHAR(36) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sessions` (
    `tokenHash` CHAR(64) NOT NULL,
    `csrfToken` CHAR(64) NOT NULL,
    `userId` CHAR(36) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `sessions_userId_idx`(`userId`),
    INDEX `sessions_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`tokenHash`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `manager_representatives` (
    `managerId` CHAR(36) NOT NULL,
    `representativeId` CHAR(36) NOT NULL,

    INDEX `manager_representatives_representativeId_managerId_idx`(`representativeId`, `managerId`),
    PRIMARY KEY (`managerId`, `representativeId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stores` (
    `id` CHAR(36) NOT NULL,
    `storeNumber` VARCHAR(20) NOT NULL,
    `address` VARCHAR(255) NOT NULL,
    `city` VARCHAR(100) NOT NULL,
    `stateCode` CHAR(2) NOT NULL,
    `createdById` CHAR(36) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `stores_storeNumber_key`(`storeNumber`),
    INDEX `stores_createdById_idx`(`createdById`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `store_representatives` (
    `storeId` CHAR(36) NOT NULL,
    `representativeId` CHAR(36) NOT NULL,

    INDEX `store_representatives_representativeId_storeId_idx`(`representativeId`, `storeId`),
    PRIMARY KEY (`storeId`, `representativeId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visits` (
    `id` CHAR(36) NOT NULL,
    `storeId` CHAR(36) NOT NULL,
    `createdById` CHAR(36) NOT NULL,
    `visitDate` DATE NOT NULL,
    `lifeProof` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `tempur` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `stepAhead` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `deckBoards` ENUM('No', 'Yes', 'Broken') NOT NULL DEFAULT 'No',
    `swingArm` ENUM('No', 'Yes', 'Broken') NOT NULL DEFAULT 'No',
    `comments` VARCHAR(500) NOT NULL DEFAULT '',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `visits_storeId_visitDate_id_idx`(`storeId`, `visitDate`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `stock_products` (
    `code` VARCHAR(32) NOT NULL,
    `label` VARCHAR(50) NOT NULL,
    `displayOrder` INTEGER NOT NULL,

    UNIQUE INDEX `stock_products_label_key`(`label`),
    UNIQUE INDEX `stock_products_displayOrder_key`(`displayOrder`),
    PRIMARY KEY (`code`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visit_stock_items` (
    `visitId` CHAR(36) NOT NULL,
    `productCode` VARCHAR(32) NOT NULL,
    `inStock` BOOLEAN NOT NULL DEFAULT false,
    `price` DECIMAL(10, 2) NOT NULL DEFAULT 0,

    INDEX `visit_stock_items_productCode_idx`(`productCode`),
    PRIMARY KEY (`visitId`, `productCode`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `visit_images` (
    `id` CHAR(36) NOT NULL,
    `visitId` CHAR(36) NOT NULL,
    `uploadedById` CHAR(36) NOT NULL,
    `originalName` VARCHAR(255) NOT NULL,
    `storageKey` VARCHAR(100) NOT NULL,
    `mimeType` VARCHAR(100) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `visit_images_storageKey_key`(`storageKey`),
    INDEX `visit_images_visitId_createdAt_id_idx`(`visitId`, `createdAt`, `id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `credentials` ADD CONSTRAINT `credentials_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `sessions` ADD CONSTRAINT `sessions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `manager_representatives` ADD CONSTRAINT `manager_representatives_managerId_fkey` FOREIGN KEY (`managerId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `manager_representatives` ADD CONSTRAINT `manager_representatives_representativeId_fkey` FOREIGN KEY (`representativeId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `stores` ADD CONSTRAINT `stores_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `store_representatives` ADD CONSTRAINT `store_representatives_storeId_fkey` FOREIGN KEY (`storeId`) REFERENCES `stores`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `store_representatives` ADD CONSTRAINT `store_representatives_representativeId_fkey` FOREIGN KEY (`representativeId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `visits` ADD CONSTRAINT `visits_storeId_fkey` FOREIGN KEY (`storeId`) REFERENCES `stores`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `visits` ADD CONSTRAINT `visits_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `visit_stock_items` ADD CONSTRAINT `visit_stock_items_visitId_fkey` FOREIGN KEY (`visitId`) REFERENCES `visits`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `visit_stock_items` ADD CONSTRAINT `visit_stock_items_productCode_fkey` FOREIGN KEY (`productCode`) REFERENCES `stock_products`(`code`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `visit_images` ADD CONSTRAINT `visit_images_visitId_fkey` FOREIGN KEY (`visitId`) REFERENCES `visits`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `visit_images` ADD CONSTRAINT `visit_images_uploadedById_fkey` FOREIGN KEY (`uploadedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

