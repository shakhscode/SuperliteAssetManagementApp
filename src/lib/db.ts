import mysql, { Pool } from "mysql2/promise";
import bcrypt from "bcryptjs";
import { INITIAL_STORE_DATA } from "@/lib/seed-data";

const globalForDb = globalThis as unknown as {
  __superliteMysqlPool?: Pool;
  __superliteDbReadyPromise?: Promise<void>;
};

export function isDatabaseConfigured(): boolean {
  return Boolean(
    process.env.DATABASE_URL ||
      (process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME)
  );
}

export function getPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "MySQL is not configured. Set DATABASE_URL (or DB_HOST, DB_USER, DB_PASSWORD, DB_NAME) in environment variables."
    );
  }

  if (!globalForDb.__superliteMysqlPool) {
    if (process.env.DATABASE_URL) {
      globalForDb.__superliteMysqlPool = mysql.createPool({
        uri: process.env.DATABASE_URL,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
    } else {
      globalForDb.__superliteMysqlPool = mysql.createPool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD ?? "",
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
      });
    }
  }

  return globalForDb.__superliteMysqlPool;
}

const CREATE_TABLE_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS admin_profiles (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS roles (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(191) NOT NULL,
    description TEXT NULL,
    color VARCHAR(32) NOT NULL DEFAULT 'indigo',
    is_system TINYINT(1) NOT NULL DEFAULT 0,
    permissions LONGTEXT NOT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS users (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS assets (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS asset_history (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS master_entries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category VARCHAR(64) NOT NULL,
    value VARCHAR(191) NOT NULL,
    UNIQUE KEY uniq_category_value (category, value)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS app_settings (
    setting_key VARCHAR(96) PRIMARY KEY,
    setting_value MEDIUMTEXT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS activities (
    id VARCHAR(64) PRIMARY KEY,
    timestamp_label VARCHAR(64) NOT NULL,
    actor_name VARCHAR(191) NOT NULL,
    action VARCHAR(191) NOT NULL,
    target_name VARCHAR(191) NOT NULL,
    category VARCHAR(32) NOT NULL,
    detail TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

async function runAutoMigrations(pool: Pool) {
  const [imageColRows] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'assets'
       AND COLUMN_NAME = 'image_url'`
  );
  if (imageColRows.length === 0) {
    await pool.query("ALTER TABLE assets ADD COLUMN image_url MEDIUMTEXT NULL");
  }

  const [statusMasterRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT id FROM master_entries WHERE category = 'assetStatuses' LIMIT 1"
  );
  if (statusMasterRows.length === 0) {
    for (const value of INITIAL_STORE_DATA.masters.assetStatuses) {
      await pool.query(
        "INSERT IGNORE INTO master_entries (category, value) VALUES ('assetStatuses', ?)",
        [value]
      );
    }
  }

  // Ensure every existing asset has at least an initial creation history record
  const [assetsWithoutHistory] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT a.id, a.status, a.location, a.notes, u.full_name AS assigned_name
     FROM assets a
     LEFT JOIN users u ON u.id = a.assigned_user_id
     LEFT JOIN asset_history h ON h.asset_id = a.id
     WHERE h.id IS NULL`
  );
  if (assetsWithoutHistory.length > 0) {
    const [adminRows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT full_name FROM admin_profiles LIMIT 1"
    );
    const actorName = String(adminRows[0]?.full_name || "Administrator");
    for (const row of assetsWithoutHistory) {
      await pool.query(
        `INSERT INTO asset_history
          (id, asset_id, event_type, title, status_label, assigned_to_name, location, remark, actor_name)
         VALUES (?, ?, 'created', 'Asset Created', ?, ?, ?, ?, ?)`,
        [
          `hist-${row.id}-init`,
          row.id,
          String(row.status ?? ""),
          row.assigned_name ? String(row.assigned_name) : "",
          String(row.location ?? ""),
          row.notes ? String(row.notes) : "Initial asset record.",
          actorName,
        ]
      );
    }
  }
}

async function initSchemaAndSeed(pool: Pool) {
  for (const sql of CREATE_TABLE_STATEMENTS) {
    await pool.query(sql);
  }

  await runAutoMigrations(pool);

  const [adminRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT id FROM admin_profiles LIMIT 1"
  );
  if (adminRows.length > 0) return;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const admin = INITIAL_STORE_DATA.adminProfile;
    const passwordHash = await bcrypt.hash(admin.password || "Admin@2026", 10);

    await conn.query(
      `INSERT INTO admin_profiles
        (id, full_name, display_title, email, password_hash, phone, department, location, organization, avatar_color, avatar_url, bio, two_factor_enabled, session_timeout_minutes, email_alerts_enabled, last_login_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        admin.id,
        admin.fullName,
        admin.displayTitle,
        admin.email,
        passwordHash,
        admin.phone,
        admin.department,
        admin.location,
        admin.organization,
        admin.avatarColor,
        admin.avatarUrl ?? null,
        admin.bio,
        admin.twoFactorEnabled ? 1 : 0,
        admin.sessionTimeoutMinutes,
        admin.emailAlertsEnabled ? 1 : 0,
        admin.lastLoginAt,
      ]
    );

    for (const role of INITIAL_STORE_DATA.roles) {
      await conn.query(
        `INSERT INTO roles (id, name, description, color, is_system, permissions)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          role.id,
          role.name,
          role.description,
          role.color,
          role.isSystem ? 1 : 0,
          JSON.stringify(role.permissions),
        ]
      );
    }

    for (const user of INITIAL_STORE_DATA.users) {
      await conn.query(
        `INSERT INTO users
          (id, employee_id, full_name, email, phone, company, job_title, department, location, role_id, status, avatar_color, avatar_url, bio, last_active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          user.id,
          user.employeeId,
          user.fullName,
          user.email,
          user.phone,
          user.company,
          user.jobTitle,
          user.department,
          user.location,
          user.roleId,
          user.status,
          user.avatarColor,
          user.avatarUrl ?? null,
          user.bio,
          user.lastActive,
          user.createdAt,
        ]
      );
    }

    for (const asset of INITIAL_STORE_DATA.assets) {
      await conn.query(
        `INSERT INTO assets
          (id, asset_tag, name, category, serial_number, status, assigned_user_id, location, purchase_date, warranty_until, purchase_value, condition_label, image_url, notes, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          asset.id,
          asset.assetTag,
          asset.name,
          asset.category,
          asset.serialNumber,
          asset.status,
          asset.assignedUserId,
          asset.location,
          asset.purchaseDate,
          asset.warrantyUntil,
          asset.purchaseValue,
          asset.condition,
          asset.imageUrl ?? null,
          asset.notes,
          asset.updatedAt,
        ]
      );
    }

    const masterCategories = [
      "companies",
      "departments",
      "jobDesignations",
      "assetTypes",
      "assetStatuses",
      "locations",
    ] as const;

    for (const category of masterCategories) {
      for (const value of INITIAL_STORE_DATA.masters[category]) {
        await conn.query(
          `INSERT IGNORE INTO master_entries (category, value) VALUES (?, ?)`,
          [category, value]
        );
      }
    }

    for (const act of INITIAL_STORE_DATA.activities) {
      await conn.query(
        `INSERT INTO activities (id, timestamp_label, actor_name, action, target_name, category, detail)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          act.id,
          act.timestamp,
          act.actorName,
          act.action,
          act.targetName,
          act.category,
          act.detail,
        ]
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function ensureDatabaseReady(): Promise<Pool> {
  const pool = getPool();
  if (!globalForDb.__superliteDbReadyPromise) {
    globalForDb.__superliteDbReadyPromise = initSchemaAndSeed(pool).catch(
      (err) => {
        globalForDb.__superliteDbReadyPromise = undefined;
        throw err;
      }
    );
  }
  await globalForDb.__superliteDbReadyPromise;
  return pool;
}
