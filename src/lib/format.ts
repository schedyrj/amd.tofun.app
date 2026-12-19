const MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avq", "sen", "okt", "noy", "dek"];
const MONTHS_LONG = ["Yanvar", "Fevral", "Mart", "Aprel", "May", "İyun", "İyul", "Avqust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr"];

const pad = (n: number) => String(n).padStart(2, "0");

/** Postgres writes `+00` / `+0400`; JavaScript only reads `+00:00`. */
export function toDate(value: string): Date {
  const iso = value
    .trim()
    .replace(" ", "T")
    .replace(/([+-]\d{2})$/, "$1:00")
    .replace(/([+-]\d{2})(\d{2})$/, "$1:$2");
  return new Date(iso);
}

const WEEKDAYS = ["bazar", "bazar ertəsi", "çərşənbə axşamı", "çərşənbə", "cümə axşamı", "cümə", "şənbə"];

/** "Cümə, 18 dekabr" — on Baku's clock, without relying on the browser having Azerbaijani. */
export function todayLong(now = new Date()): string {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Baku", year: "numeric", month: "numeric", day: "numeric", weekday: "short" }).formatToParts(now);
  const get = (t: string) => f.find((p) => p.type === t)?.value ?? "";
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const day = WEEKDAYS[wd] ?? "";
  return `${day.charAt(0).toLocaleUpperCase("az")}${day.slice(1)}, ${get("day")} ${MONTHS_LONG[Number(get("month")) - 1]?.toLocaleLowerCase("az")} ${get("year")}`;
}

/**
 * Database times come in two kinds. A real instant carries an offset
 * (`2026-12-18 15:55:39+00`) and is shown on Baku's clock. A booking time has
 * none (`2026-12-18 09:00:00`) — it is the salon's wall clock already, and
 * converting it would move every appointment by four hours.
 */
function parts(value: string): { y: number; m: number; d: number; h: number; i: number } | null {
  const hasOffset = /\d{2}:\d{2}(:\d{2}(\.\d+)?)?([+-]\d{2}(:?\d{2})?|Z)$/.test(value.trim());
  if (hasOffset) {
    const date = toDate(value);
    if (Number.isNaN(date.getTime())) return null;
    const f = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Baku", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
    }).formatToParts(date);
    const get = (t: string) => Number(f.find((p) => p.type === t)?.value ?? 0);
    return { y: get("year"), m: get("month"), d: get("day"), h: get("hour") % 24, i: get("minute") };
  }
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
  if (!m) return null;
  return { y: +m[1], m: +m[2], d: +m[3], h: m[4] ? +m[4] : 0, i: m[5] ? +m[5] : 0 };
}

export function formatDate(value: unknown): string {
  if (typeof value !== "string" || !value) return "—";
  const p = parts(value);
  return p ? `${pad(p.d)}.${pad(p.m)}.${p.y}` : value;
}

export function formatDateTime(value: unknown): string {
  if (typeof value !== "string" || !value) return "—";
  const p = parts(value);
  return p ? `${pad(p.d)}.${pad(p.m)}.${p.y} ${pad(p.h)}:${pad(p.i)}` : value;
}

export function formatDayMonth(value: string): string {
  const p = parts(value);
  return p ? `${p.d} ${MONTHS[p.m - 1]}` : value;
}

export function monthLabel(ym: string, long = false): string {
  const [, m] = ym.split("-").map(Number);
  return (long ? MONTHS_LONG : MONTHS)[(m || 1) - 1] ?? ym;
}

export function relativeTime(value: unknown): string {
  if (typeof value !== "string" || !value) return "—";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return formatDateTime(value);
  const diff = (Date.now() - date.getTime()) / 1000;
  if (Math.abs(diff) < 60) return "indicə";
  const fmt = (n: number, unit: string) => (diff > 0 ? `${n} ${unit} əvvəl` : `${n} ${unit} sonra`);
  const a = Math.abs(diff);
  if (a < 3600) return fmt(Math.round(a / 60), "dəq");
  if (a < 86400) return fmt(Math.round(a / 3600), "saat");
  if (a < 86400 * 30) return fmt(Math.round(a / 86400), "gün");
  return formatDate(value);
}

export function formatNumber(value: unknown, digits = 0): string {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("az-Latn-AZ", { minimumFractionDigits: digits, maximumFractionDigits: digits }).replace(/\u00a0/g, " ");
}

/** Money arrives as a decimal string ("45.00") and is shown, never re-computed. */
export function formatMoney(value: unknown, currency = "₼"): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  return `${formatNumber(n, 2)} ${currency}`;
}

export function compactNumber(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(value);
}

export function minutesToTime(value: unknown): string {
  const n = Number(value);
  if (!Number.isFinite(n) || value === null || value === "") return "";
  return `${pad(Math.floor(n / 60))}:${pad(n % 60)}`;
}

export function timeToMinutes(value: string): number | null {
  const m = value.match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase("az"))
    .join("") || "?";
}
