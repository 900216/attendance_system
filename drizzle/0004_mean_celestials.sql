CREATE TABLE `announcements` (
	`id` varchar(50) NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`type` enum('緊急公告','一般公告','維護通知') DEFAULT '一般公告',
	`publishedAt` date NOT NULL,
	`expiresAt` date,
	`isActive` boolean DEFAULT true,
	`storeId` varchar(20),
	`createdBy` varchar(20) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `announcements_id` PRIMARY KEY(`id`)
);
