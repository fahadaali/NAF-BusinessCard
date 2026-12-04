ALTER TABLE `employees` ADD `gosi_class` text;--> statement-breakpoint
ALTER TABLE `payroll_items` ADD `gosi_base` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `payroll_items` ADD `paid_days` integer DEFAULT 30 NOT NULL;--> statement-breakpoint
ALTER TABLE `payroll_items` ADD `edited` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `payroll_runs` ADD `submitted_by` text;--> statement-breakpoint
-- من أُعفي من التأمينات بالخانة القديمة يصير «غير مشترك»؛ وتحدّد الموارد البشرية فئة البقية
UPDATE `employees` SET `gosi_class` = 'exempt' WHERE `gosi_applicable` = 0;
