ALTER TABLE `card_categories` ADD `is_default` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `collected_contacts` ADD `notes` text;--> statement-breakpoint
ALTER TABLE `collected_contacts` ADD `source` text DEFAULT 'scan' NOT NULL;--> statement-breakpoint
ALTER TABLE `employees` ADD `card_name_ar` text;--> statement-breakpoint
ALTER TABLE `employees` ADD `card_name_en` text;--> statement-breakpoint
ALTER TABLE `employees` ADD `card_show_mobile` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `employees` ADD `card_active` integer DEFAULT 1 NOT NULL;--> statement-breakpoint
-- الفئة الافتراضية لمن لا فئة له. ألوان البطاقة بيانات تُرسل إلى Apple وGoogle Wallet
-- بصيغتهما (سداسية)، لا رموز واجهة؛ والكحلي هنا قيمة ‎--mark-navy‎ من ملفات الشعار.
INSERT OR IGNORE INTO `card_categories` (`id`, `name_ar`, `bg_color`, `fg_color`, `sort_order`, `is_default`) VALUES ('cat_default', 'الافتراضية', '#233143', '#FFFFFF', 0, 1);
