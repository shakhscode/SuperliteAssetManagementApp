/**
 * Generates an Asset ID formatted as `DDMMYYYY_HHMMSS` (`datemonthyear_time`).
 */
export function generateAssetId(date = new Date()): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = String(date.getFullYear());
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  const ss = String(date.getSeconds()).padStart(2, "0");
  return `${dd}${mm}${yyyy}_${hh}${min}${ss}`;
}
