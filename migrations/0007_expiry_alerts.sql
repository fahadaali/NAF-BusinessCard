CREATE TABLE `expiry_alerts` (
	`id` text PRIMARY KEY NOT NULL,
	`employee_id` text NOT NULL,
	`kind` text NOT NULL,
	`ref` text NOT NULL,
	`expires_on` text NOT NULL,
	`stage` integer NOT NULL,
	`sent_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_expiry_alert` ON `expiry_alerts` (`kind`,`ref`,`expires_on`,`stage`);