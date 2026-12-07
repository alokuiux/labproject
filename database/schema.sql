-- ============================================================
-- Clinic Appointment Booking - Complete MySQL Database Schema
-- ============================================================
-- This file is safe to import directly from phpMyAdmin even when
-- NO database is selected. It creates and selects clinic_booking.
-- Compatible with MySQL 5.7+/8.x and common XAMPP/MariaDB setups.
-- ============================================================

CREATE DATABASE IF NOT EXISTS `clinic_booking`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `clinic_booking`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `appointments`;
DROP TABLE IF EXISTS `availability`;
DROP TABLE IF EXISTS `doctors`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE `users` (
  `id`                   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`                 VARCHAR(120) NOT NULL,
  `email`                VARCHAR(190) NOT NULL,
  `password_hash`        VARCHAR(255) NOT NULL,
  `role`                 ENUM('patient','doctor','admin') NOT NULL DEFAULT 'patient',
  `phone`                VARCHAR(30) NULL,
  `must_change_password` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at`           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `doctors` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`    INT UNSIGNED NOT NULL,
  `specialty`  VARCHAR(120) NOT NULL,
  `bio`        VARCHAR(500) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_doctors_user` (`user_id`),
  CONSTRAINT `fk_doctors_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- weekday: 0=Sunday, 1=Monday ... 6=Saturday
CREATE TABLE `availability` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `doctor_id`  INT UNSIGNED NOT NULL,
  `weekday`    TINYINT UNSIGNED NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time`   TIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_availability_doctor_day` (`doctor_id`, `weekday`),
  CONSTRAINT `fk_availability_doctor`
    FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE CASCADE,
  CONSTRAINT `chk_availability_weekday` CHECK (`weekday` BETWEEN 0 AND 6),
  CONSTRAINT `chk_availability_range` CHECK (`start_time` < `end_time`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- active_slot is a normal nullable DATETIME for maximum XAMPP/MariaDB compatibility.
-- booked     -> active_slot = start_at
-- cancelled -> active_slot = NULL
-- completed  -> active_slot = NULL
-- no_show    -> active_slot = NULL
-- The unique key prevents two patients from booking the same doctor/time slot.
CREATE TABLE `appointments` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `patient_id`    INT UNSIGNED NOT NULL,
  `doctor_id`     INT UNSIGNED NOT NULL,
  `start_at`      DATETIME NOT NULL,
  `status`        ENUM('booked','cancelled','completed','no_show') NOT NULL DEFAULT 'booked',
  `notes`         VARCHAR(500) NULL,
  `doctor_notes`  VARCHAR(1000) NULL,
  `created_at`    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `cancelled_at`  DATETIME NULL,
  `active_slot`   DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_doctor_active_slot` (`doctor_id`, `active_slot`),
  KEY `idx_appt_patient` (`patient_id`, `start_at`),
  KEY `idx_appt_doctor_day` (`doctor_id`, `start_at`),
  KEY `idx_appt_status_start` (`status`, `start_at`),
  CONSTRAINT `fk_appt_patient`
    FOREIGN KEY (`patient_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_appt_doctor`
    FOREIGN KEY (`doctor_id`) REFERENCES `doctors` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Helpful indexes for common dashboard queries.
CREATE INDEX `idx_users_role` ON `users` (`role`);
CREATE INDEX `idx_doctors_specialty` ON `doctors` (`specialty`);

-- Leave phpMyAdmin in the correct database after import.
USE `clinic_booking`;
