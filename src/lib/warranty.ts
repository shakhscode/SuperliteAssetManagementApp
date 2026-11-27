/**
 * Formats a Date instance as `YYYY-MM-DD` in the local timezone.
 */
export function formatLocalIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseIsoDateLocal(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}

/**
 * Adds a positive number of calendar months to `startDateStr` (or today)
 * and returns the resulting `YYYY-MM-DD` warranty expiry date.
 * Returns an empty string when no valid positive month count is provided.
 */
export function calculateWarrantyUntil(
  months: number | string | null | undefined,
  startDateStr?: string
): string {
  if (months === "" || months === null || months === undefined) return "";
  const count = Math.floor(Number(months));
  if (!Number.isFinite(count) || count <= 0) return "";

  const base =
    (startDateStr ? parseIsoDateLocal(startDateStr) : null) ?? new Date();
  const targetMonthTotal = base.getMonth() + count;
  const targetYear = base.getFullYear() + Math.floor(targetMonthTotal / 12);
  const targetMonth = ((targetMonthTotal % 12) + 12) % 12;
  const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  const targetDay = Math.min(base.getDate(), lastDay);

  return formatLocalIsoDate(new Date(targetYear, targetMonth, targetDay));
}

export function formatWarrantyDate(dateStr: string): string {
  const parsed = parseIsoDateLocal(dateStr);
  if (!parsed) return dateStr;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export interface WarrantyDisplay {
  state: "none" | "active" | "expired";
  label: string;
  formattedDate: string;
}

/**
 * Automatically evaluates whether an asset's warranty is active or expired
 * compared against `referenceDate` (defaults to today).
 */
export function getWarrantyDisplay(
  warrantyUntil?: string | null,
  referenceDate = new Date()
): WarrantyDisplay {
  const raw = (warrantyUntil ?? "").trim();
  if (!raw) {
    return { state: "none", label: "—", formattedDate: "" };
  }

  const formattedDate = formatWarrantyDate(raw);
  const todayStr = formatLocalIsoDate(referenceDate);

  if (raw < todayStr) {
    return {
      state: "expired",
      label: "Warranty Expired",
      formattedDate,
    };
  }

  return {
    state: "active",
    label: `Warranty Upto ${formattedDate}`,
    formattedDate,
  };
}
