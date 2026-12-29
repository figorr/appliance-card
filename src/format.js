/** Utilidades de formato compartidas por la tarjeta y el editor. */

const LANG_TAGS = { es: "es-ES", ca: "ca-ES", en: "en-GB" };

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}

/** Convierte un valor en número finito o devuelve null. */
export function toFinite(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  if (typeof value === "boolean") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function languageTag(lang) {
  return LANG_TAGS[lang] || "en-GB";
}

/**
 * Formatea un número con la configuración regional del idioma.
 * Si no se indican decimales usa una precisión automática razonable.
 */
export function formatNumber(value, lang, options = {}) {
  const num = toFinite(value);
  if (num === null) return null;
  let digits = Number.isFinite(options.digits)
    ? clamp(Math.trunc(options.digits), 0, 6)
    : null;
  if (digits === null) {
    const abs = Math.abs(num);
    digits = abs !== 0 && abs < 10 ? 2 : abs !== 0 && abs < 100 ? 1 : 0;
  }
  const minDigits = Number.isFinite(options.minDigits)
    ? clamp(Math.trunc(options.minDigits), 0, digits)
    : 0;
  try {
    return new Intl.NumberFormat(languageTag(lang), {
      minimumFractionDigits: minDigits,
      maximumFractionDigits: digits,
    }).format(num);
  } catch {
    return String(Math.round(num * 10 ** digits) / 10 ** digits);
  }
}

/**
 * Convierte una duración textual de Home Assistant ("1:30:00",
 * "0:45:30", "1 day, 2:00:00", "0:00:45.123") a segundos.
 */
export function parseDurationText(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") return Number.isFinite(raw) ? Math.max(0, raw) : null;
  const text = String(raw).trim();
  if (!text) return null;
  const dayMatch = /^(\d+)\s+days?,\s*(.+)$/i.exec(text);
  const days = dayMatch ? Number(dayMatch[1]) : 0;
  const rest = dayMatch ? dayMatch[2] : text;
  const parts = rest.split(":").map((part) => Number(part));
  if (parts.length < 1 || parts.length > 3) return null;
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
  let seconds = 0;
  if (parts.length === 3) seconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
  else if (parts.length === 2) seconds = parts[0] * 60 + parts[1];
  else seconds = parts[0];
  return days * 86400 + seconds;
}

/** Cuenta atrás compacta: "MM:SS" o "H:MM:SS". */
export function formatCountdown(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n) => String(n).padStart(2, "0");
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}

/** Duración compacta para el gauge y los segmentos: "1h 30m", "45 min", "30 s". */
export function formatDurationCompact(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m`;
  if (m > 0) return `${m} min`;
  return `${s} s`;
}

/** Duración legible: "1 h 30 min", "45 min", "1 min 5 s". */
export function formatDurationLong(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const parts = [];
  if (h > 0) parts.push(`${h} h`);
  if (m > 0) parts.push(`${m} min`);
  if (s > 0) parts.push(`${s} s`);
  return parts.length ? parts.join(" ") : "0 min";
}

/** Convierte el nombre de un programa en una clave de entidad. */
export function slugifyProgram(label) {
  const slug = String(label ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return slug || "programa";
}

/** "programa_1" -> "Programa 1". */
export function humanizeSlug(slug) {
  return String(slug ?? "")
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** Extrae "HH:MM" de estados tipo "03:00:00" o "2026-01-01 03:00:00". */
export function formatTimeValue(raw) {
  const match = /(\d{1,2}):(\d{2})(?::\d{2})?\s*$/.exec(String(raw ?? "").trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Hora local "HH:MM" (24 h) de una fecha. */
export function formatClockFromDate(date, lang) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) return "--:--";
  try {
    return new Intl.DateTimeFormat(languageTag(lang), {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date);
  } catch {
    const h = String(date.getHours()).padStart(2, "0");
    const m = String(date.getMinutes()).padStart(2, "0");
    return `${h}:${m}`;
  }
}

export function isSameLocalDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isTomorrow(date, now = new Date()) {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return isSameLocalDay(date, tomorrow);
}

/**
 * Próxima vez que ocurre una hora "HH:MM": hoy si aún está por llegar,
 * mañana en caso contrario. `dayOffset` es 0 (hoy) o 1 (mañana).
 */
export function nextOccurrence(timeStr, now = Date.now()) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(timeStr ?? "").trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  const base = now instanceof Date ? new Date(now.getTime()) : new Date(now);
  if (!Number.isFinite(base.getTime())) return null;
  const candidate = new Date(base.getTime());
  candidate.setHours(h, m, 0, 0);
  if (candidate.getTime() <= base.getTime()) candidate.setDate(candidate.getDate() + 1);
  return {
    date: candidate,
    dayOffset: isSameLocalDay(candidate, base) ? 0 : 1,
  };
}
