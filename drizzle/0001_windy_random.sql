CREATE TABLE `attendanceRecords` (
	`id` varchar(50) NOT NULL,
	`employeeId` varchar(20) NOT NULL,
	`date` date NOT NULL,
	`checkInTime` timestamp,
	`checkOutTime` timestamp,
	`actualHours` decimal(5,2),
	`overtimeHours` decimal(5,2) DEFAULT '0',
	`status` enum('正常','遲到','早退','缺勤') DEFAULT '正常',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `attendanceRecords_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `costSchedules` (
	`id` varchar(50) NOT NULL,
	`storeId` varchar(20) NOT NULL,
	`weekStart` date NOT NULL,
	`weekEnd` date NOT NULL,
	`estimatedCost` decimal(12,2),
	`data` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `costSchedules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `employees` (
	`id` varchar(20) NOT NULL,
	`name` text NOT NULL,
	`position` text,
	`department` text,
	`employeeType` enum('正職','時薪制') DEFAULT '正職',
	`monthlySalary` decimal(10,2),
	`hourlyRate` decimal(10,2),
	`storeId` varchar(20),
	`password` text,
	`role` enum('staff','admin') DEFAULT 'staff',
	`compDayBalance` decimal(10,2) DEFAULT '0',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `employees_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `insuranceRecords` (
	`id` varchar(50) NOT NULL,
	`employeeId` varchar(20) NOT NULL,
	`type` enum('加保','退保') NOT NULL,
	`status` enum('待人資確認','人資已審核','已刪除') DEFAULT '待人資確認',
	`effectiveDate` date NOT NULL,
	`insuranceAmount` decimal(10,2),
	`documents` json,
	`personalInfo` json,
	`position` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `insuranceRecords_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `leaveRecords` (
	`id` varchar(50) NOT NULL,
	`employeeId` varchar(20) NOT NULL,
	`leaveType` enum('特代休','病假','事假','公出','喪假','生理假') NOT NULL,
	`startDate` date NOT NULL,
	`endDate` date,
	`hours` decimal(5,2),
	`status` enum('待核准','已核准','已駁回') DEFAULT '待核准',
	`reason` text,
	`approvedBy` varchar(20),
	`approvedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `leaveRecords_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `salaries` (
	`id` varchar(50) NOT NULL,
	`employeeId` varchar(20) NOT NULL,
	`month` varchar(7) NOT NULL,
	`baseSalary` decimal(10,2),
	`overtimePay` decimal(10,2) DEFAULT '0',
	`bonuses` decimal(10,2) DEFAULT '0',
	`deductions` decimal(10,2) DEFAULT '0',
	`totalSalary` decimal(10,2),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `salaries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `schedules` (
	`id` varchar(50) NOT NULL,
	`employeeId` varchar(20) NOT NULL,
	`storeId` varchar(20) NOT NULL,
	`date` date NOT NULL,
	`shiftType` text NOT NULL,
	`startTime` varchar(5),
	`endTime` varchar(5),
	`hours` decimal(5,2),
	`dayType` text,
	`isLeave` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `schedules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `stores` (
	`id` varchar(20) NOT NULL,
	`name` text NOT NULL,
	`zoneId` varchar(20) NOT NULL,
	`address` text,
	`phone` varchar(20),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `stores_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `zones` (
	`id` varchar(20) NOT NULL,
	`name` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `zones_id` PRIMARY KEY(`id`)
);
