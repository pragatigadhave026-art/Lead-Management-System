-- ============================================================
-- Lead Management System - Database Schema & Sample Data
-- Tech Stack: React.js + CodeIgniter 4 + MySQL
-- ============================================================

CREATE DATABASE IF NOT EXISTS `lead_management`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `lead_management`;

-- ------------------------------------------------------------
-- Drop tables in reverse dependency order (for clean re-import)
-- ------------------------------------------------------------
DROP TABLE IF EXISTS `lead_updates`;
DROP TABLE IF EXISTS `leads`;
DROP TABLE IF EXISTS `lead_statuses`;
DROP TABLE IF EXISTS `users`;

-- ------------------------------------------------------------
-- 1. users
-- ------------------------------------------------------------
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 2. lead_statuses
-- ------------------------------------------------------------
CREATE TABLE `lead_statuses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(80) NOT NULL,
  `color` VARCHAR(20) NOT NULL DEFAULT 'secondary',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_lead_statuses_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 3. leads
-- Note: phone is stored as VARCHAR (text), NOT numeric.
--       Duplicate prevention enforced via UNIQUE (country_code, phone).
-- ------------------------------------------------------------
CREATE TABLE `leads` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `country_code` VARCHAR(10) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,
  `status_id` INT UNSIGNED NOT NULL,
  `created_by` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_leads_country_phone` (`country_code`, `phone`),
  KEY `idx_leads_name` (`name`),
  KEY `idx_leads_phone` (`phone`),
  KEY `idx_leads_status` (`status_id`),
  KEY `idx_leads_created_by` (`created_by`),
  CONSTRAINT `fk_leads_status`
    FOREIGN KEY (`status_id`) REFERENCES `lead_statuses` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_leads_created_by`
    FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- 4. lead_updates (immutable follow-up / activity history)
-- ------------------------------------------------------------
CREATE TABLE `lead_updates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `lead_id` INT UNSIGNED NOT NULL,
  `status_id` INT UNSIGNED NOT NULL,
  `message` TEXT NOT NULL,
  `next_interaction_date` DATE DEFAULT NULL,
  `updated_by` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_lead_updates_lead` (`lead_id`),
  KEY `idx_lead_updates_next_date` (`next_interaction_date`),
  CONSTRAINT `fk_lead_updates_lead`
    FOREIGN KEY (`lead_id`) REFERENCES `leads` (`id`)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT `fk_lead_updates_status`
    FOREIGN KEY (`status_id`) REFERENCES `lead_statuses` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT `fk_lead_updates_user`
    FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- Seed Data
-- Demo credentials (LOCAL TESTING ONLY):
--   Admin: admin@example.com / Admin@123
--   User : rahul@example.com / User@123
--   User : priya@example.com / User@123
-- ============================================================

INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`, `is_active`) VALUES
  (1, 'System Admin', 'admin@example.com', '$2y$10$zjwiT0xwXv.qeRdIkGgapescc7yPRns6gf19A7GpuVZoAlL7gYWYq', 'admin', 1),
  (2, 'Rahul Patil',  'rahul@example.com', '$2y$10$.sH2hS.XK1PsbZoB8vxDReXS7Ykxt4DGl0ehDzRIU0o7JR09z/xr.', 'user', 1),
  (3, 'Priya Sharma', 'priya@example.com', '$2y$10$iaOS359Zd2eK1h5y1JEs6O6/rPQs.k7uPwGMOVjeHYC/gvC/kQVzK', 'user', 1);

INSERT INTO `lead_statuses` (`id`, `name`, `color`, `is_active`) VALUES
  (1, 'New',            'primary',   1),
  (2, 'Contacted',      'info',      1),
  (3, 'Interested',     'warning',   1),
  (4, 'Follow-up',      'purple',    1),
  (5, 'Converted',      'success',   1),
  (6, 'Not Interested', 'danger',    1);

INSERT INTO `leads` (`id`, `name`, `country_code`, `phone`, `status_id`, `created_by`, `created_at`, `updated_at`) VALUES
  (1,  'Aarav Kulkarni',   '+91', '9876543210', 3, 2, DATE_SUB(NOW(), INTERVAL 10 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (2,  'Sneha Nair',       '+91', '9820112233', 4, 2, DATE_SUB(NOW(), INTERVAL 8 DAY),  DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (3,  'Rohan Deshpande',  '+91', '9765432109', 1, 2, DATE_SUB(NOW(), INTERVAL 3 DAY),  DATE_SUB(NOW(), INTERVAL 3 DAY)),
  (4,  'Meera Iyer',       '+91', '9845098450', 5, 2, DATE_SUB(NOW(), INTERVAL 14 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY)),
  (5,  'Karan Malhotra',   '+91', '9911223344', 2, 3, DATE_SUB(NOW(), INTERVAL 6 DAY),  DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (6,  'Neha Verma',       '+91', '9899887766', 4, 3, DATE_SUB(NOW(), INTERVAL 5 DAY),  DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (7,  'David Miller',     '+1',  '4155550142', 3, 3, DATE_SUB(NOW(), INTERVAL 4 DAY),  DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (8,  'Amitabh Chatterjee','+91','9830011223', 6, 3, DATE_SUB(NOW(), INTERVAL 12 DAY), DATE_SUB(NOW(), INTERVAL 5 DAY)),
  (9,  'Pooja Joshi',      '+91', '9823456789', 1, 1, DATE_SUB(NOW(), INTERVAL 2 DAY),  DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (10, 'Daniel Brooks',    '+44', '7700900123', 2, 1, DATE_SUB(NOW(), INTERVAL 7 DAY),  DATE_SUB(NOW(), INTERVAL 1 DAY));

INSERT INTO `lead_updates` (`lead_id`, `status_id`, `message`, `next_interaction_date`, `updated_by`, `created_at`) VALUES
  (1, 2, 'Initial discovery call completed. Requested pricing brochure.', NULL, 2, DATE_SUB(NOW(), INTERVAL 7 DAY)),
  (1, 3, 'Reviewed brochure and expressed strong interest in the annual plan.', DATE_ADD(CURDATE(), INTERVAL 2 DAY), 2, DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (2, 2, 'Sent introductory email and called to confirm requirements.', NULL, 2, DATE_SUB(NOW(), INTERVAL 6 DAY)),
  (2, 4, 'Asked to schedule a live product demo next week.', DATE_ADD(CURDATE(), INTERVAL 1 DAY), 2, DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (4, 3, 'Completed technical evaluation successfully.', NULL, 2, DATE_SUB(NOW(), INTERVAL 9 DAY)),
  (4, 5, 'Signed agreement and invoice paid.', NULL, 2, DATE_SUB(NOW(), INTERVAL 4 DAY)),
  (5, 2, 'Spoke briefly; asked to share case studies over email.', DATE_ADD(CURDATE(), INTERVAL 4 DAY), 3, DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (6, 4, 'Follow-up call scheduled to finalize package customization.', CURDATE(), 3, DATE_SUB(NOW(), INTERVAL 1 DAY)),
  (7, 3, 'Very positive feedback on demo; waiting for internal budget sign-off.', DATE_ADD(CURDATE(), INTERVAL 3 DAY), 3, DATE_SUB(NOW(), INTERVAL 2 DAY)),
  (8, 6, 'Currently locked into another vendor contract for 12 months.', NULL, 3, DATE_SUB(NOW(), INTERVAL 5 DAY)),
  (10, 2, 'Left voicemail and sent follow-up email with deck.', DATE_ADD(CURDATE(), INTERVAL 5 DAY), 1, DATE_SUB(NOW(), INTERVAL 1 DAY));
