import mysql, { Pool } from "mysql2/promise";
import {
  AdminProfile,
  AppStoreData,
  AssetActivity,
  AssetHistoryEntry,
  AssetItem,
  MasterCategoryKey,
  MasterData,
  PermissionKey,
  RoleDefinition,
  UserProfile,
} from "@/types/management";
import { ensureDatabaseReady, isDatabaseConfigured } from "@/lib/db";

export async function getPublicBranding(): Promise<{
  appLogoUrl?: string;
  appFaviconUrl?: string;
}> {
  if (!isDatabaseConfigured()) {
    return {};
  }
  try {
    const pool = await ensureDatabaseReady();
    const [rows] = await pool.query<mysql.RowDataPacket[]>(
      "SELECT setting_key, setting_value FROM app_settings WHERE setting_key IN ('app_logo_url', 'app_favicon_url')"
    );
    const map = new Map(
      rows.map((r) => [String(r.setting_key), r.setting_value])
    );
    const logoVal = map.get("app_logo_url");
    const faviconVal = map.get("app_favicon_url");
    return {
      appLogoUrl:
        typeof logoVal === "string" && logoVal ? logoVal : undefined,
      appFaviconUrl:
        typeof faviconVal === "string" && faviconVal ? faviconVal : undefined,
    };
  } catch {
    return {};
  }
}

export async function getAppSettingsMap(
  pool: Pool
): Promise<Map<string, string>> {
  const [rows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT setting_key, setting_value FROM app_settings"
  );
  const map = new Map<string, string>();
  for (const row of rows) {
    if (typeof row.setting_key === "string" && row.setting_value != null) {
      map.set(row.setting_key, String(row.setting_value));
    }
  }
  return map;
}

export async function saveAppSetting(
  pool: Pool,
  key: string,
  value: string | null | undefined
) {
  if (value !== null && value !== undefined && value !== "") {
    await pool.query(
      `INSERT INTO app_settings (setting_key, setting_value)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [key, value]
    );
  } else {
    await pool.query("DELETE FROM app_settings WHERE setting_key = ?", [key]);
  }
}

export async function loadFullStoreData(
  existingPool?: Pool
): Promise<AppStoreData> {
  const pool = existingPool ?? (await ensureDatabaseReady());

  const [adminRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT * FROM admin_profiles LIMIT 1"
  );
  const a = adminRows[0];

  const adminProfile: AdminProfile = {
    id: a.id,
    fullName: a.full_name,
    displayTitle: a.display_title,
    email: a.email,
    phone: a.phone ?? "",
    department: a.department ?? "",
    location: a.location ?? "",
    organization: a.organization ?? "",
    avatarColor: a.avatar_color ?? "#4F46E5",
    avatarUrl: a.avatar_url ?? undefined,
    bio: a.bio ?? "",
    twoFactorEnabled: Boolean(a.two_factor_enabled),
    sessionTimeoutMinutes: Number(a.session_timeout_minutes ?? 60),
    emailAlertsEnabled: Boolean(a.email_alerts_enabled),
    lastLoginAt: a.last_login_at ?? "",
  };

  const [roleRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT * FROM roles ORDER BY is_system DESC, name ASC"
  );
  const roles: RoleDefinition[] = roleRows.map((r) => {
    let perms: PermissionKey[] = [];
    try {
      perms = JSON.parse(r.permissions || "[]") as PermissionKey[];
    } catch {
      perms = [];
    }
    return {
      id: r.id,
      name: r.name,
      description: r.description ?? "",
      color: (r.color ?? "indigo") as RoleDefinition["color"],
      isSystem: Boolean(r.is_system),
      permissions: perms,
    };
  });

  const [userRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT * FROM users ORDER BY created_at DESC, id DESC"
  );
  const users: UserProfile[] = userRows.map((u) => ({
    id: u.id,
    employeeId: u.employee_id,
    fullName: u.full_name,
    email: u.email ?? "",
    phone: u.phone ?? "",
    company: u.company ?? "",
    jobTitle: u.job_title ?? "",
    department: u.department ?? "",
    location: u.location ?? "",
    roleId: u.role_id,
    status: u.status === "Closed" ? "Closed" : "Active",
    avatarColor: u.avatar_color ?? "#4F46E5",
    avatarUrl: u.avatar_url ?? undefined,
    bio: u.bio ?? "",
    lastActive: u.last_active ?? "",
    createdAt: u.created_at,
  }));

  const [historyRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT * FROM asset_history ORDER BY created_at DESC, id DESC"
  );
  const historyByAsset = new Map<string, AssetHistoryEntry[]>();
  for (const h of historyRows) {
    const assetId = String(h.asset_id);
    const list = historyByAsset.get(assetId) ?? [];
    list.push({
      id: String(h.id),
      assetId,
      eventType: (h.event_type ?? "edited") as AssetHistoryEntry["eventType"],
      title: String(h.title ?? "Updated"),
      statusLabel: String(h.status_label ?? ""),
      assignedToName: String(h.assigned_to_name ?? ""),
      location: String(h.location ?? ""),
      remark: String(h.remark ?? ""),
      actorName: String(h.actor_name ?? ""),
      createdAt:
        h.created_at instanceof Date
          ? h.created_at.toLocaleString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          : String(h.created_at ?? ""),
    });
    historyByAsset.set(assetId, list);
  }

  const [assetRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT * FROM assets ORDER BY updated_at DESC, asset_tag ASC"
  );
  const assets: AssetItem[] = assetRows.map((ast) => ({
    id: ast.id,
    assetTag: ast.asset_tag,
    name: ast.name,
    category: ast.category,
    serialNumber: ast.serial_number ?? "",
    status: ast.status as AssetItem["status"],
    assignedUserId: ast.assigned_user_id ?? null,
    location: ast.location ?? "",
    purchaseDate: ast.purchase_date ?? "",
    warrantyUntil: ast.warranty_until ?? "",
    purchaseValue: Number(ast.purchase_value ?? 0),
    condition: ast.condition_label as AssetItem["condition"],
    imageUrl: ast.image_url ?? undefined,
    notes: ast.notes ?? "",
    updatedAt: ast.updated_at ?? "",
    history: historyByAsset.get(String(ast.id)) ?? [],
  }));

  const [masterRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT category, value FROM master_entries ORDER BY id ASC"
  );
  const masters: MasterData = {
    companies: [],
    departments: [],
    jobDesignations: [],
    assetTypes: [],
    assetStatuses: [],
    locations: [],
  };
  for (const row of masterRows) {
    const cat = row.category as MasterCategoryKey;
    if (cat in masters && typeof row.value === "string") {
      masters[cat].push(row.value);
    }
  }

  const [brandingRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT setting_key, setting_value FROM app_settings WHERE setting_key IN ('app_logo_url', 'app_favicon_url')"
  );
  for (const b of brandingRows) {
    if (b.setting_key === "app_logo_url" && b.setting_value) {
      masters.appLogoUrl = String(b.setting_value);
    }
    if (b.setting_key === "app_favicon_url" && b.setting_value) {
      masters.appFaviconUrl = String(b.setting_value);
    }
  }

  const [activityRows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT * FROM activities ORDER BY created_at DESC LIMIT 25"
  );
  const activities: AssetActivity[] = activityRows.map((act) => ({
    id: act.id,
    timestamp: act.timestamp_label,
    actorName: act.actor_name,
    action: act.action,
    targetName: act.target_name,
    category: act.category as AssetActivity["category"],
    detail: act.detail ?? "",
  }));

  return {
    adminProfile,
    roles,
    users,
    assets,
    masters,
    activities,
  };
}

export async function insertActivity(
  pool: Pool,
  actorName: string,
  action: string,
  targetName: string,
  category: AssetActivity["category"],
  detail: string
) {
  const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const timestamp = new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  await pool.query(
    `INSERT INTO activities (id, timestamp_label, actor_name, action, target_name, category, detail)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, timestamp, actorName, action, targetName, category, detail]
  );
}

export async function insertAssetHistory(
  pool: Pool,
  entry: {
    assetId: string;
    eventType: AssetHistoryEntry["eventType"];
    title: string;
    statusLabel: string;
    assignedToName: string;
    location: string;
    remark: string;
    actorName: string;
  }
) {
  const id = `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await pool.query(
    `INSERT INTO asset_history
      (id, asset_id, event_type, title, status_label, assigned_to_name, location, remark, actor_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      entry.assetId,
      entry.eventType,
      entry.title,
      entry.statusLabel,
      entry.assignedToName,
      entry.location,
      entry.remark,
      entry.actorName,
    ]
  );
}

export async function ensureJobDesignationMaster(
  pool: Pool,
  designation: string
) {
  const trimmed = designation.trim();
  if (!trimmed) return;
  const [rows] = await pool.query<mysql.RowDataPacket[]>(
    "SELECT id FROM master_entries WHERE category = 'jobDesignations' AND LOWER(value) = LOWER(?) LIMIT 1",
    [trimmed]
  );
  if (rows.length === 0) {
    await pool.query(
      "INSERT IGNORE INTO master_entries (category, value) VALUES ('jobDesignations', ?)",
      [trimmed]
    );
  }
}
