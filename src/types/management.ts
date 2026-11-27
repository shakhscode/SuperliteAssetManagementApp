export type PermissionKey =
  | "assets.view"
  | "assets.create_edit"
  | "assets.assign"
  | "assets.retire"
  | "users.view"
  | "users.manage"
  | "roles.manage"
  | "admin.profile"
  | "reports.export";

export interface RoleDefinition {
  id: string;
  name: string;
  description: string;
  color: "indigo" | "emerald" | "amber" | "sky" | "rose" | "slate";
  isSystem?: boolean;
  permissions: PermissionKey[];
}

export type UserStatus = "Active" | "Invited" | "Suspended";

export interface UserProfile {
  id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  jobTitle: string;
  department: string;
  location: string;
  roleId: string;
  status: UserStatus;
  avatarColor: string;
  bio: string;
  lastActive: string;
  createdAt: string;
}

export interface AdminProfile {
  id: string;
  fullName: string;
  displayTitle: string;
  email: string;
  password: string;
  phone: string;
  department: string;
  location: string;
  organization: string;
  avatarColor: string;
  bio: string;
  twoFactorEnabled: boolean;
  sessionTimeoutMinutes: number;
  emailAlertsEnabled: boolean;
  lastLoginAt: string;
}

export type AssetStatus =
  | "Assigned"
  | "Available"
  | "In Maintenance"
  | "Retired";

export type AssetCategory =
  | "Laptops & Workstations"
  | "Monitors & Displays"
  | "Network & Servers"
  | "Mobile & Tablets"
  | "Office Equipment"
  | "Software Licenses";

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
  notes: string;
  updatedAt: string;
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

export interface AppStoreData {
  adminProfile: AdminProfile;
  roles: RoleDefinition[];
  users: UserProfile[];
  assets: AssetItem[];
  activities: AssetActivity[];
}
