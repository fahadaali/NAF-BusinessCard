CREATE TABLE `apple_registrations` (
	`device_id` text NOT NULL,
	`serial` text NOT NULL,
	`push_token` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	PRIMARY KEY(`device_id`, `serial`)
);
--> statement-breakpoint
CREATE TABLE `approvals` (
	`id` text PRIMARY KEY NOT NULL,
	`subject_type` text NOT NULL,
	`subject_id` text NOT NULL,
	`step` integer NOT NULL,
	`approver_role` text NOT NULL,
	`approver_id` text,
	`decision` text DEFAULT 'pending' NOT NULL,
	`decided_by` text,
	`note` text,
	`decided_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_approvals_subject` ON `approvals` (`subject_type`,`subject_id`);--> statement-breakpoint
CREATE INDEX `idx_approvals_pending` ON `approvals` (`decision`,`approver_role`);--> statement-breakpoint
CREATE TABLE `attendance_corrections` (
	`id` text PRIMARY KEY NOT NULL,
	`employee_id` text NOT NULL,
	`date` text NOT NULL,
	`check_in` integer,
	`check_out` integer,
	`reason` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `attendance_records` (
	`id` text PRIMARY KEY NOT NULL,
	`employee_id` text NOT NULL,
	`date` text NOT NULL,
	`check_in` integer,
	`check_out` integer,
	`in_lat` real,
	`in_lng` real,
	`out_lat` real,
	`out_lng` real,
	`late_minutes` integer DEFAULT 0 NOT NULL,
	`early_minutes` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'present' NOT NULL,
	`source` text DEFAULT 'mobile' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_attendance_day` ON `attendance_records` (`employee_id`,`date`);--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text,
	`action` text NOT NULL,
	`entity` text NOT NULL,
	`entity_id` text,
	`before` text,
	`after` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_audit_entity` ON `audit_log` (`entity`,`entity_id`);--> statement-breakpoint
CREATE INDEX `idx_audit_time` ON `audit_log` (`created_at`);--> statement-breakpoint
CREATE TABLE `card_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name_ar` text NOT NULL,
	`bg_color` text NOT NULL,
	`fg_color` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `collected_contacts` (
	`id` text PRIMARY KEY NOT NULL,
	`employee_id` text NOT NULL,
	`name` text,
	`title` text,
	`company` text,
	`phone` text,
	`email` text,
	`website` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_contacts_employee` ON `collected_contacts` (`employee_id`);--> statement-breakpoint
CREATE TABLE `departments` (
	`id` text PRIMARY KEY NOT NULL,
	`name_ar` text NOT NULL,
	`name_en` text,
	`parent_id` text,
	`head_employee_id` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `employee_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`employee_id` text NOT NULL,
	`kind` text NOT NULL,
	`title` text NOT NULL,
	`file_key` text NOT NULL,
	`expires_on` text,
	`uploaded_by` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_documents_employee` ON `employee_documents` (`employee_id`);--> statement-breakpoint
CREATE TABLE `employees` (
	`id` text PRIMARY KEY NOT NULL,
	`employee_no` text NOT NULL,
	`email` text NOT NULL,
	`name_ar` text NOT NULL,
	`name_en` text,
	`title_ar` text,
	`title_en` text,
	`department_id` text,
	`manager_id` text,
	`shift_id` text,
	`mobile` text,
	`work_phone` text,
	`nationality` text,
	`id_type` text,
	`id_number` text,
	`id_expiry` text,
	`passport_no` text,
	`passport_expiry` text,
	`birth_date` text,
	`gender` text,
	`hire_date` text,
	`contract_type` text,
	`contract_end` text,
	`status` text DEFAULT 'active' NOT NULL,
	`iban` text,
	`bank_name` text,
	`gosi_applicable` integer DEFAULT 1 NOT NULL,
	`photo_key` text,
	`card_slug` text,
	`card_category_id` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_employees_email` ON `employees` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_employees_no` ON `employees` (`employee_no`);--> statement-breakpoint
CREATE UNIQUE INDEX `uq_employees_slug` ON `employees` (`card_slug`);--> statement-breakpoint
CREATE INDEX `idx_employees_manager` ON `employees` (`manager_id`);--> statement-breakpoint
CREATE INDEX `idx_employees_department` ON `employees` (`department_id`);--> statement-breakpoint
CREATE TABLE `holidays` (
	`date` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `leave_balances` (
	`employee_id` text NOT NULL,
	`leave_type_id` text NOT NULL,
	`year` integer NOT NULL,
	`entitled` real DEFAULT 0 NOT NULL,
	`carried` real DEFAULT 0 NOT NULL,
	`adjusted` real DEFAULT 0 NOT NULL,
	PRIMARY KEY(`employee_id`, `leave_type_id`, `year`)
);
--> statement-breakpoint
CREATE TABLE `leave_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`employee_id` text NOT NULL,
	`leave_type_id` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`days` real NOT NULL,
	`reason` text,
	`attachment_key` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_leave_employee` ON `leave_requests` (`employee_id`,`start_date`);--> statement-breakpoint
CREATE TABLE `leave_types` (
	`id` text PRIMARY KEY NOT NULL,
	`name_ar` text NOT NULL,
	`annual_days` real DEFAULT 0 NOT NULL,
	`accrual` text DEFAULT 'yearly' NOT NULL,
	`paid` integer DEFAULT 1 NOT NULL,
	`requires_attachment` integer DEFAULT 0 NOT NULL,
	`max_per_request` real,
	`active` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `letters` (
	`ref` text PRIMARY KEY NOT NULL,
	`request_id` text NOT NULL,
	`employee_id` text NOT NULL,
	`body` text NOT NULL,
	`issued_by` text,
	`issued_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `members` (
	`user_id` text PRIMARY KEY NOT NULL,
	`display_name` text,
	`email` text,
	`role` text DEFAULT 'employee' NOT NULL,
	`perms` text,
	`is_active` integer DEFAULT 1 NOT NULL,
	`last_seen_at` integer,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_members_email` ON `members` (`email`);--> statement-breakpoint
CREATE TABLE `office_locations` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`lat` real NOT NULL,
	`lng` real NOT NULL,
	`radius_m` integer DEFAULT 150 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `passes` (
	`serial` text PRIMARY KEY NOT NULL,
	`employee_id` text NOT NULL,
	`platform` text NOT NULL,
	`auth_token` text NOT NULL,
	`added_at` integer,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `payroll_adjustments` (
	`id` text PRIMARY KEY NOT NULL,
	`employee_id` text NOT NULL,
	`month` text NOT NULL,
	`kind` text NOT NULL,
	`label` text NOT NULL,
	`amount` integer NOT NULL,
	`created_by` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `payroll_items` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`employee_id` text NOT NULL,
	`basic` integer DEFAULT 0 NOT NULL,
	`housing` integer DEFAULT 0 NOT NULL,
	`transport` integer DEFAULT 0 NOT NULL,
	`other_allowances` integer DEFAULT 0 NOT NULL,
	`additions` integer DEFAULT 0 NOT NULL,
	`deductions` integer DEFAULT 0 NOT NULL,
	`absence_deduction` integer DEFAULT 0 NOT NULL,
	`late_deduction` integer DEFAULT 0 NOT NULL,
	`unpaid_leave_deduction` integer DEFAULT 0 NOT NULL,
	`gosi_employee` integer DEFAULT 0 NOT NULL,
	`gosi_employer` integer DEFAULT 0 NOT NULL,
	`net` integer DEFAULT 0 NOT NULL,
	`details` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_payroll_item` ON `payroll_items` (`run_id`,`employee_id`);--> statement-breakpoint
CREATE TABLE `payroll_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`month` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`total_net` integer DEFAULT 0 NOT NULL,
	`created_by` text,
	`approved_by` text,
	`closed_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_payroll_month` ON `payroll_runs` (`month`);--> statement-breakpoint
CREATE TABLE `request_types` (
	`id` text PRIMARY KEY NOT NULL,
	`name_ar` text NOT NULL,
	`kind` text DEFAULT 'general' NOT NULL,
	`template` text,
	`approval_chain` text DEFAULT '["manager","hr"]' NOT NULL,
	`active` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `requests` (
	`id` text PRIMARY KEY NOT NULL,
	`employee_id` text NOT NULL,
	`request_type_id` text NOT NULL,
	`addressee` text,
	`details` text,
	`status` text DEFAULT 'pending' NOT NULL,
	`letter_ref` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_requests_employee` ON `requests` (`employee_id`);--> statement-breakpoint
CREATE TABLE `salary_components` (
	`id` text PRIMARY KEY NOT NULL,
	`employee_id` text NOT NULL,
	`kind` text NOT NULL,
	`label` text,
	`amount` integer NOT NULL,
	`effective_from` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_salary_employee` ON `salary_components` (`employee_id`);--> statement-breakpoint
CREATE TABLE `scan_events` (
	`id` text PRIMARY KEY NOT NULL,
	`employee_id` text NOT NULL,
	`kind` text NOT NULL,
	`country` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_scans_employee` ON `scan_events` (`employee_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `shifts` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`grace_minutes` integer DEFAULT 0 NOT NULL,
	`work_days` text DEFAULT '[0,1,2,3,4]' NOT NULL,
	`is_default` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `wallet_notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`message` text NOT NULL,
	`category_id` text,
	`sent_by` text,
	`recipients` integer DEFAULT 0 NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
