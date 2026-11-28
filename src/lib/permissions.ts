import { AuthSession, PermissionKey } from "@/types/management";

export const ALL_PERMISSION_KEYS: PermissionKey[] = [
  "assets.view",
  "assets.create_edit",
  "assets.assign",
  "assets.retire",
  "users.view",
  "users.manage",
  "roles.manage",
  "masters.manage",
  "admin.profile",
  "reports.export",
];

export function hasPermission(
  session: AuthSession | null | undefined,
  permission: PermissionKey
): boolean {
  if (!session?.isAuthenticated) return false;
  if (session.accountType === "admin") return true;
  return Array.isArray(session.permissions)
    ? session.permissions.includes(permission)
    : false;
}

export function hasAnyPermission(
  session: AuthSession | null | undefined,
  permissions: PermissionKey[]
): boolean {
  if (!session?.isAuthenticated) return false;
  if (session.accountType === "admin") return true;
  return permissions.some((p) => hasPermission(session, p));
}

export function canAccessAssets(session: AuthSession | null | undefined): boolean {
  return hasAnyPermission(session, [
    "assets.view",
    "assets.create_edit",
    "assets.assign",
    "assets.retire",
  ]);
}

export function canAccessUsersSection(
  session: AuthSession | null | undefined
): boolean {
  return hasAnyPermission(session, [
    "users.view",
    "users.manage",
    "roles.manage",
  ]);
}

export function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function normalizePhoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * Matches a stored user WhatsApp/phone number against login input, tolerating
 * spacing, punctuation, and optional country/leading-zero prefixes (e.g. +91 / 0).
 */
export function phonesMatch(stored: string, input: string): boolean {
  const a = normalizePhoneDigits(stored);
  const b = normalizePhoneDigits(input);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 10 && b.length >= 10) {
    return a.slice(-10) === b.slice(-10);
  }
  return false;
}
