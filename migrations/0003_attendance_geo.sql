ALTER TABLE `attendance_corrections` ADD `kind` text DEFAULT 'both' NOT NULL;--> statement-breakpoint
ALTER TABLE `attendance_records` ADD `in_location_id` text;--> statement-breakpoint
ALTER TABLE `attendance_records` ADD `out_location_id` text;--> statement-breakpoint
ALTER TABLE `attendance_records` ADD `in_outside` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `attendance_records` ADD `out_outside` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `attendance_records` ADD `in_accuracy_m` integer;--> statement-breakpoint
ALTER TABLE `attendance_records` ADD `out_accuracy_m` integer;--> statement-breakpoint
ALTER TABLE `office_locations` ADD `active` integer DEFAULT 1 NOT NULL;