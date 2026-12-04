ALTER TABLE `employees` ADD `termination_date` text;--> statement-breakpoint
ALTER TABLE `employees` ADD `termination_reason` text;--> statement-breakpoint
ALTER TABLE `payroll_items` ADD `eos_award` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `payroll_items` ADD `leave_encashment` integer DEFAULT 0 NOT NULL;