CREATE TABLE `google_callbacks` (
	`nonce` text PRIMARY KEY NOT NULL,
	`serial` text NOT NULL,
	`event_type` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
