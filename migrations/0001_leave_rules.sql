ALTER TABLE `leave_requests` ADD `pay_tiers` text;--> statement-breakpoint
ALTER TABLE `leave_types` ADD `kind` text DEFAULT 'event' NOT NULL;--> statement-breakpoint
ALTER TABLE `leave_types` ADD `senior_days` real;--> statement-breakpoint
ALTER TABLE `leave_types` ADD `senior_after_years` integer;--> statement-breakpoint
ALTER TABLE `leave_types` ADD `min_service_years` real;--> statement-breakpoint
ALTER TABLE `leave_types` ADD `gender` text;--> statement-breakpoint
ALTER TABLE `leave_types` ADD `exclude_holidays` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `leave_types` ADD `legal_ref` text;--> statement-breakpoint
ALTER TABLE `leave_types` ADD `sort_order` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `letters` ADD `employee_name` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `letters` ADD `type_name` text DEFAULT '' NOT NULL;