-- Superlite Assets Tracking - MySQL Schema
-- Optional manual import for Hostinger phpMyAdmin (the app also auto-creates tables on first run).

CREATE TABLE IF NOT EXISTS admin_profiles (
  id VARCHAR(64) PRIMARY KEY,
  full_name VARCHAR(191) NOT NULL,
  display_title VARCHAR(191) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(64) NOT NULL DEFAULT '',
  department VARCHAR(191) NOT NULL DEFAULT '',
  location VARCHAR(191) NOT NULL DEFAULT '',
  organization VARCHAR(191) NOT NULL DEFAULT '',
  avatar_color VARCHAR(32) NOT NULL DEFAULT '#4F46E5',
  avatar_url MEDIUMTEXT NULL,
  bio TEXT NULL,
  two_factor_enabled TINYINT(1) NOT NULL DEFAULT 1,
  session_timeout_minutes INT NOT NULL DEFAULT 60,
  email_alerts_enabled TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at VARCHAR(64) NOT NULL DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS roles (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(191) NOT NULL,
  description TEXT NULL,
  color VARCHAR(32) NOT NULL DEFAULT 'indigo',
  is_system TINYINT(1) NOT NULL DEFAULT 0,
  permissions LONGTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  employee_id VARCHAR(96) NOT NULL UNIQUE,
  full_name VARCHAR(191) NOT NULL,
  email VARCHAR(191) NOT NULL DEFAULT '',
  phone VARCHAR(64) NOT NULL,
  company VARCHAR(191) NOT NULL DEFAULT '',
  job_title VARCHAR(191) NOT NULL DEFAULT '',
  department VARCHAR(191) NOT NULL DEFAULT '',
  location VARCHAR(191) NOT NULL DEFAULT '',
  role_id VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Active',
  avatar_color VARCHAR(32) NOT NULL DEFAULT '#4F46E5',
  avatar_url MEDIUMTEXT NULL,
  bio TEXT NULL,
  last_active VARCHAR(64) NOT NULL DEFAULT '',
  created_at VARCHAR(32) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS assets (
  id VARCHAR(64) PRIMARY KEY,
  asset_tag VARCHAR(96) NOT NULL UNIQUE,
  name VARCHAR(191) NOT NULL,
  category VARCHAR(191) NOT NULL,
  serial_number VARCHAR(191) NOT NULL DEFAULT '',
  status VARCHAR(32) NOT NULL DEFAULT 'Available',
  assigned_user_id VARCHAR(64) NULL,
  location VARCHAR(191) NOT NULL DEFAULT '',
  purchase_date VARCHAR(32) NOT NULL DEFAULT '',
  warranty_until VARCHAR(32) NOT NULL DEFAULT '',
  purchase_value DOUBLE NOT NULL DEFAULT 0,
  condition_label VARCHAR(64) NOT NULL DEFAULT 'Excellent',
  image_url MEDIUMTEXT NULL,
  notes TEXT NULL,
  updated_at VARCHAR(32) NOT NULL DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS asset_history (
  id VARCHAR(64) PRIMARY KEY,
  asset_id VARCHAR(64) NOT NULL,
  event_type VARCHAR(32) NOT NULL DEFAULT 'edited',
  title VARCHAR(191) NOT NULL,
  status_label VARCHAR(191) NOT NULL DEFAULT '',
  assigned_to_name VARCHAR(191) NOT NULL DEFAULT '',
  location VARCHAR(191) NOT NULL DEFAULT '',
  remark TEXT NULL,
  actor_name VARCHAR(191) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_asset_history_asset_id (asset_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS master_entries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category VARCHAR(64) NOT NULL,
  value VARCHAR(191) NOT NULL,
  UNIQUE KEY uniq_category_value (category, value)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(96) PRIMARY KEY,
  setting_value MEDIUMTEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activities (
  id VARCHAR(64) PRIMARY KEY,
  timestamp_label VARCHAR(64) NOT NULL,
  actor_name VARCHAR(191) NOT NULL,
  action VARCHAR(191) NOT NULL,
  target_name VARCHAR(191) NOT NULL,
  category VARCHAR(32) NOT NULL,
  detail TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
