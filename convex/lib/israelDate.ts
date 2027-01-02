export const ISRAEL_TIMEZONE = "Asia/Jerusalem";

const israelPartsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: ISRAEL_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
});

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export function getIsraelDateParts(input: Date | number = Date.now()) {
  const date = typeof input === "number" ? new Date(input) : input;
  const parts = israelPartsFormatter.formatToParts(date);
  const year = Number(parts.find((p) => p.type === "year")?.value ?? 1970);
  const month = Number(parts.find((p) => p.type === "month")?.value ?? 1);
  const day = Number(parts.find((p) => p.type === "day")?.value ?? 1);
  const weekdayStr = parts.find((p) => p.type === "weekday")?.value ?? "Sun";
  const weekday = WEEKDAY_MAP[weekdayStr] ?? 0;
  return { year, month, day, weekday };
}

export function getIsraelDateKey(input: Date | number = Date.now()): string {
  const { year, month, day } = getIsraelDateParts(input);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getIsraelDayOfYear(input: Date | number = Date.now()): number {
  const { year, month, day } = getIsraelDateParts(input);
  const currentUtc = Date.UTC(year, month - 1, day);
  const startOfYearUtc = Date.UTC(year, 0, 0);
  return Math.floor((currentUtc - startOfYearUtc) / 86_400_000);
}

export function getIsraelDayOfWeek(input: Date | number = Date.now()): number {
  return getIsraelDateParts(input).weekday;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const shifted = new Date(Date.UTC(year!, month! - 1, day! + deltaDays));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}-${String(shifted.getUTCDate()).padStart(2, "0")}`;
}
