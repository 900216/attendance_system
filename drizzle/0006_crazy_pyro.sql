CREATE TABLE `announcements` (
	`id` varchar(64) NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` text NOT NULL,
	`type` enum('緊急公告','一般公告','維護通知') NOT NULL DEFAULT '一般公告',
	`publishedAt` date NOT NULL,
	`expiresAt` date,
	`isActive` boolean NOT NULL DEFAULT true,
	`storeId` varchar(20),
	`createdBy` varchar(64) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `announcements_id` PRIMARY KEY(`id`)
);
