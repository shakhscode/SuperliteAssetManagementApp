import { UserProfile } from "@/types/management";

export function getCompanyInitials(company: string): string {
  const words = company
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-zA-Z0-9]/g, ""))
    .filter(Boolean);

  if (words.length === 0) return "SL";
  if (words.length === 1) {
    return words[0].slice(0, 3).toUpperCase();
  }
  return words.map((w) => w[0].toUpperCase()).join("");
}

export function formatLocalDateStamp(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Generates an Employee ID formatted as `<COMPANY_INITIALS>-<YYYY>-<MM>-<DD>-<SERIAL>`
 * where `<SERIAL>` increments based on how many users have been added on that date.
 */
export function generateEmployeeId(
  company: string,
  existingUsers: UserProfile[],
  date = new Date()
): string {
  const initials = getCompanyInitials(company);
  const dateStamp = formatLocalDateStamp(date);

  const createdTodayCount = existingUsers.filter(
    (u) => u.createdAt === dateStamp
  ).length;

  let maxSerialOnDate = 0;
  const datePattern = new RegExp(`-${dateStamp}-(\\d+)$`);
  for (const user of existingUsers) {
    const match = user.employeeId.match(datePattern);
    if (match?.[1]) {
      const parsed = Number.parseInt(match[1], 10);
      if (!Number.isNaN(parsed) && parsed > maxSerialOnDate) {
        maxSerialOnDate = parsed;
      }
    }
  }

  const nextSerial = Math.max(createdTodayCount, maxSerialOnDate) + 1;
  return `${initials}-${dateStamp}-${String(nextSerial).padStart(3, "0")}`;
}
