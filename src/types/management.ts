export type PermissionKey =
  | "assets.view"
  | "assets.create_edit"
  | "assets.assign"
  | "assets.retire"
  | "users.view"
  | "users.manage"
  | "roles.manage"
  | "masters.manage"
  | "admin.profile"
  | "reports.export";

export type MasterCategoryKey =
  | "companies"
  | "departments"
  | "jobDesignations"
  | "assetTypes"
  | "assetStatuses"
  | "locations";

export interface MasterData {
  companies: string[];
  departments: string[];
  jobDesignations: string[];
  assetTypes: string[];
  assetStatuses: string[];
  locations: string[];
  appLogoUrl?: string;
  appFaviconUrl?: string;
}

export interface MasterSettingsView {
  appLogoUrl?: string;
  appFaviconUrl?: string;
  smtpHost: string;
  smtpPort: number;
  senderEmail: string;
  hasSmtpPassword: boolean;
  receiverEmails: string[];
  emailAlertsEnabled: boolean;
}

export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  color: "indigo" | "emerald" | "amber" | "sky" | "rose" | "slate";
  isSystem?: boolean;
  permissions: PermissionKey[];
}

export type UserStatus = "Active" | "Closed";

export interface UserProfile {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  company: string;
  jobTitle: string;
  department: string;
  location: string;
  roleId: string;
  status: UserStatus;
  avatarColor: string;
  avatarUrl?: string;
  bio: string;
  lastActive: string;
  createdAt: string;
}

export interface AdminProfile {
  id: string;
  fullName: string;
  displayTitle: string;
  email: string;
  password?: string;
  phone: string;
  department: string;
  location: string;
  organization: string;
  avatarColor: string;
  avatarUrl?: string;
  bio: string;
  twoFactorEnabled: boolean;
  sessionTimeoutMinutes: number;
  emailAlertsEnabled: boolean;
  lastLoginAt: string;
}

export type AssetStatus = string;

export type AssetCategory = string;

export interface AssetHistoryEntry {
  id: string;
  assetId: string;
  eventType: "created" | "edited" | "status" | "transition";
  title: string;
  statusLabel: string;
  assignedToName: string;
  location: string;
  remark: string;
  actorName: string;
  createdAt: string;
}

export interface AssetItem {
  id: string;
  assetTag: string;
  name: string;
  category: AssetCategory;
  serialNumber: string;
  status: AssetStatus;
  assignedUserId: string | null;
  location: string;
  purchaseDate: string;
  warrantyUntil: string;
  purchaseValue: number;
  condition: "Excellent" | "Good" | "Fair" | "Needs Service";
  imageUrl?: string;
  notes: string;
  updatedAt: string;
  history?: AssetHistoryEntry[];
}

export interface AssetActivity {
  id: string;
  timestamp: string;
  actorName: string;
  action: string;
  targetName: string;
  category: "auth" | "user" | "role" | "asset" | "profile";
  detail: string;
}

export interface AuthSession {
  isAuthenticated: boolean;
  email: string;
  accountType: "admin" | "user";
  userId?: string;
  displayName: string;
  phone?: string;
  roleId?: string;
  roleName: string;
  permissions: PermissionKey[];
  signedInAt: string;
}

export interface AppStoreData {
  adminProfile: AdminProfile;
  roles: RoleDefinition[];
  users: UserProfile[];
  assets: AssetItem[];
  masters: MasterData;
  activities: AssetActivity[];
}
