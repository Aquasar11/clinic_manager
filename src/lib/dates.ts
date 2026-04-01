import jalaali from "jalaali-js";

/** Convert a Gregorian Date to Shamsi string "YYYY/MM/DD" */
export function toShamsi(date: Date): string {
  const { jy, jm, jd } = jalaali.toJalaali(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate()
  );
  return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`;
}

/** Get today's date as Shamsi string */
export function todayShamsi(): string {
  return toShamsi(new Date());
}

/** Parse "YYYY/MM/DD" Shamsi string — returns null if invalid */
export function parseShamsi(s: string): { jy: number; jm: number; jd: number } | null {
  const match = s.match(/^(\d{4})\/(\d{2})\/(\d{2})$/);
  if (!match) return null;
  const jy = parseInt(match[1]);
  const jm = parseInt(match[2]);
  const jd = parseInt(match[3]);
  if (jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
  if (!jalaali.isValidJalaaliDate(jy, jm, jd)) return null;
  return { jy, jm, jd };
}

/** Validate a Shamsi date string */
export function isValidShamsi(s: string): boolean {
  return parseShamsi(s) !== null;
}

/** Get Shamsi year/month prefix "YYYY/MM" from a full date string */
export function monthPrefix(dateStr: string): string {
  return dateStr.substring(0, 7);
}

/** Get current Shamsi year and month as "YYYY/MM" */
export function currentMonthPrefix(): string {
  return monthPrefix(todayShamsi());
}

/** Get Shamsi month name */
const MONTH_NAMES = [
  "Farvardin", "Ordibehesht", "Khordad",
  "Tir", "Mordad", "Shahrivar",
  "Mehr", "Aban", "Azar",
  "Dey", "Bahman", "Esfand",
];

export function shamsiMonthName(month: number): string {
  return MONTH_NAMES[month - 1] ?? "";
}

/** Format number as Toman with commas */
export function formatToman(amount: number): string {
  return amount.toLocaleString("en-US") + " T";
}

/** Get list of last N months as "YYYY/MM" prefixes */
export function lastNMonths(n: number): string[] {
  const today = jalaali.toJalaali(
    new Date().getFullYear(),
    new Date().getMonth() + 1,
    new Date().getDate()
  );
  const result: string[] = [];
  let { jy, jm } = today;
  for (let i = 0; i < n; i++) {
    result.push(`${jy}/${String(jm).padStart(2, "0")}`);
    jm--;
    if (jm < 1) {
      jm = 12;
      jy--;
    }
  }
  return result;
}
