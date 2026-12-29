/** Lógica pura de la tarjeta: estado, temporizador, programas y duraciones. */

import { SCHEDULE_MODES, UNAVAILABLE_STATES } from "./constants.js";
import {
  clamp,
  formatTimeValue,
  humanizeSlug,
  nextOccurrence,
  parseDurationText,
  slugifyProgram,
  toFinite,
} from "./format.js";

export function isUnavailable(stateObj) {
  return !stateObj || UNAVAILABLE_STATES.has(stateObj.state);
}

export function clamp01(value) {
  const num = toFinite(value);
  return num === null ? 0 : clamp(num, 0, 1);
}

/** Interpreta el estado y atributos de un `timer.*` de Home Assistant. */
export function timerInfo(stateObj, now = Date.now()) {
  const empty = {
    status: stateObj?.state || "missing",
    active: false,
    paused: false,
    remaining: null,
    total: null,
    progress: 0,
    finishAt: null,
  };
  if (!stateObj) return empty;
  const attrs = stateObj.attributes || {};
  const total = parseDurationText(attrs.duration);
  const status = String(stateObj.state ?? "");

  if (status === "active") {
    const finishMs = Date.parse(attrs.finishes_at);
    let remaining = null;
    if (Number.isFinite(finishMs)) {
      remaining = Math.max(0, (finishMs - now) / 1000);
    } else {
      const fromAttr = parseDurationText(attrs.remaining);
      if (fromAttr !== null) remaining = fromAttr;
      else if (total !== null) remaining = total;
    }
    const progress =
      total !== null && total > 0 && remaining !== null
        ? clamp01(remaining / total)
        : 0;
    return {
      status,
      active: true,
      paused: false,
      remaining,
      total,
      progress,
      finishAt: Number.isFinite(finishMs) ? new Date(finishMs) : null,
    };
  }

  if (status === "paused") {
    const remaining = parseDurationText(attrs.remaining);
    const progress =
      total !== null && total > 0 && remaining !== null
        ? clamp01(remaining / total)
        : 0;
    return {
      status,
      active: false,
      paused: true,
      remaining,
      total,
      progress,
      finishAt: null,
    };
  }

  return { ...empty, status, total };
}

function numberAttr(attrs, key, fallback) {
  const value = toFinite(attrs?.[key]);
  return value === null ? fallback : value;
}

function buildDurationPart(entityId, part, states) {
  if (!entityId) return null;
  const st = states[entityId];
  const attrs = st?.attributes || {};
  const maxDefault = part === "seg" ? 59 : 120;
  const available = Boolean(st) && !UNAVAILABLE_STATES.has(st.state);
  const rawValue = available ? toFinite(st.state) : null;
  const min = numberAttr(attrs, "min", 0);
  const max = Math.max(min, numberAttr(attrs, "max", maxDefault));
  return {
    entity: entityId,
    available,
    value: rawValue === null ? null : clamp(Math.round(rawValue), min, max),
    min,
    max,
    step: Math.max(1, Math.trunc(numberAttr(attrs, "step", 1)) || 1),
  };
}

/**
 * Construye las filas de duración (una por programa). El orden y las
 * etiquetas salen de las opciones de `input_select.*_programa`; cualquier
 * entidad `duracion_<slug>_(min|seg)` adicional se añade al final.
 */
export function buildDurationRows(entities, states = {}) {
  const programSt = entities.programa ? states[entities.programa] : null;
  const options = Array.isArray(programSt?.attributes?.options)
    ? programSt.attributes.options.map(String)
    : [];

  const seen = new Set();
  const rows = [];

  const addRow = (slug, label) => {
    if (seen.has(slug)) return;
    seen.add(slug);
    const min = buildDurationPart(entities[`duracion_${slug}_min`] || "", "min", states);
    const seg = buildDurationPart(entities[`duracion_${slug}_seg`] || "", "seg", states);
    if (!min && !seg) return;
    rows.push({ slug, label, min, seg });
  };

  for (const option of options) addRow(slugifyProgram(option), option);

  const extraSlugs = [];
  for (const key of Object.keys(entities)) {
    const match = /^duracion_(.+)_(min|seg)$/.exec(key);
    if (!match || !entities[key]) continue;
    if (!extraSlugs.includes(match[1])) extraSlugs.push(match[1]);
  }
  extraSlugs.sort((a, b) => a.localeCompare(b));
  for (const slug of extraSlugs) addRow(slug, humanizeSlug(slug));

  return rows;
}

/** Duración total (segundos) de una fila con los valores reales de HA. */
export function durationSeconds(row) {
  if (!row) return null;
  let seconds = 0;
  let any = false;
  if (row.min && row.min.value !== null) {
    seconds += row.min.value * 60;
    any = true;
  }
  if (row.seg && row.seg.value !== null) {
    seconds += row.seg.value;
    any = true;
  }
  return any ? seconds : null;
}

/** Normaliza el valor de un borrador de duración (min/seg). */
export function normalizeDraftValue(raw, min, max, fallback = null) {
  let num = toFinite(raw);
  if (num === null) num = toFinite(fallback);
  if (num === null) num = min;
  return clamp(Math.round(num), min, max);
}

/** Duración total (segundos) de una fila usando el borrador en edición. */
export function draftSeconds(row, draft) {
  if (!row) return 0;
  let seconds = 0;
  for (const part of ["min", "seg"]) {
    const info = row[part];
    if (!info) continue;
    const value = normalizeDraftValue(
      draft?.[`${row.slug}_${part}`],
      info.min,
      info.max,
      info.value ?? 0
    );
    seconds += part === "min" ? value * 60 : value;
  }
  return seconds;
}

/** Crea el borrador inicial de duraciones a partir de las filas actuales. */
export function draftFromRows(rows) {
  const draft = {};
  for (const row of rows) {
    for (const part of ["min", "seg"]) {
      const info = row[part];
      if (!info) continue;
      draft[`${row.slug}_${part}`] = String(
        normalizeDraftValue(info.value, info.min, info.max, 0)
      );
    }
  }
  return draft;
}

/** Lista de programas seleccionables a partir del `input_select`. */
export function programChoices(entities, states = {}) {
  const st = entities.programa ? states[entities.programa] : null;
  const options = Array.isArray(st?.attributes?.options)
    ? st.attributes.options.map(String)
    : [];
  return options.map((value) => ({ value, slug: slugifyProgram(value) }));
}

/**
 * Modelo de vista completo de la tarjeta. Es una función pura para poder
 * probarla sin DOM.
 */
export function buildViewModel(resolved, states = {}, now = Date.now()) {
  const e = resolved.entities;
  const powerSt = e.power ? states[e.power] : null;
  const timerSt = e.timer ? states[e.timer] : null;
  const timer = timerInfo(timerSt, now);

  const power = {
    entity: e.power || "",
    state: powerSt || null,
    available: Boolean(powerSt) && !isUnavailable(powerSt),
    on: Boolean(powerSt) && powerSt.state === "on",
    unavailable: Boolean(e.power) && isUnavailable(powerSt),
  };

  const programSt = e.programa ? states[e.programa] : null;
  const choices = programChoices(e, states);
  const rawProgram = programSt ? String(programSt.state ?? "") : "";
  const program = choices.some((choice) => choice.value === rawProgram)
    ? rawProgram
    : null;
  const programAvailable = Boolean(programSt) && !isUnavailable(programSt);

  const rows = buildDurationRows(e, states);
  const selectedRow = program
    ? rows.find((row) => row.slug === slugifyProgram(program)) || null
    : null;
  const currentDuration = selectedRow ? durationSeconds(selectedRow) : null;

  const schedule = SCHEDULE_MODES.map((mode) => {
    const entity = e[mode.key] || "";
    const st = entity ? states[entity] : null;
    return {
      ...mode,
      entity,
      available: Boolean(st) && !isUnavailable(st),
      on: Boolean(st) && st.state === "on",
      busy: false,
    };
  });
  const activeSchedules = schedule.filter((item) => item.on);

  const horaSt = e.hora ? states[e.hora] : null;
  const horaAvailable = Boolean(horaSt) && !isUnavailable(horaSt);
  const horaTime = horaAvailable ? formatTimeValue(horaSt.state) : null;

  let status = "off";
  if (power.unavailable) status = "unavailable";
  else if (timer.active) status = "running";
  else if (power.on) status = "running";
  else if (timer.paused) status = "paused";
  else if (activeSchedules.length > 0) status = "scheduled";

  const configured = Object.values(e).some((id) => Boolean(id));

  return {
    configured,
    power,
    timer,
    program,
    programAvailable,
    programChoices: choices,
    rows,
    selectedRow,
    currentDuration,
    schedule,
    activeSchedules,
    hora: {
      entity: e.hora || "",
      available: horaAvailable,
      time: horaTime,
    },
    status,
  };
}

/**
 * Contenido del gauge central según el estado:
 *  - countdown: cuenta atrás del temporizador (activo o en pausa).
 *  - duration: duración configurada del programa seleccionado.
 *  - scheduled-time: hora fija de `input_datetime.*_horas`.
 *  - scheduled-day: Hoy / Mañana (mejor hora).
 */
export function heroInfo(view, now = Date.now()) {
  if (view.status === "unavailable") {
    return { kind: "unavailable", tone: "idle", progress: null };
  }

  const t = view.timer;
  if (t.active || t.paused) {
    return {
      kind: "countdown",
      paused: t.paused,
      seconds: t.remaining ?? 0,
      progress: clamp01(t.progress),
      finishAt: t.finishAt,
      tone: t.active ? "run" : "paused",
    };
  }

  if (view.status === "scheduled") {
    const horas = view.activeSchedules.find((item) => item.key === "auto_horas");
    if (horas && view.hora.time) {
      const occurrence = nextOccurrence(view.hora.time, now);
      return {
        kind: "scheduled-time",
        time: view.hora.time,
        dayOffset: occurrence ? occurrence.dayOffset : null,
        tone: "scheduled",
        progress: null,
      };
    }
    const manana = view.activeSchedules.some((item) => item.key === "auto_manana");
    const hoy = view.activeSchedules.some((item) => item.key === "auto_hoy");
    return {
      kind: "scheduled-day",
      dayKey: manana && !hoy ? "mode_manana" : "mode_hoy",
      tone: "scheduled",
      progress: null,
    };
  }

  if (view.currentDuration !== null) {
    return {
      kind: "duration",
      seconds: view.currentDuration,
      tone: "idle",
      progress: null,
    };
  }

  return { kind: "none", tone: "idle", progress: null };
}

/** Segmento legible del resumen de programación (sin prefijo). */
export function scheduleSegment(item, view, now, t) {
  const bestHour = t("best_hour").toLowerCase();
  if (item.key === "auto_hoy") return `${t("mode_hoy")} (${bestHour})`;
  if (item.key === "auto_manana") return `${t("mode_manana")} (${bestHour})`;
  if (item.key === "auto_horas") {
    if (!view.hora.time) return t("mode_horas");
    const occurrence = nextOccurrence(view.hora.time, now);
    const day = occurrence ? t(occurrence.dayOffset === 1 ? "tomorrow" : "today") : "";
    return `${t("mode_horas")} ${view.hora.time}${day ? ` (${day})` : ""}`;
  }
  return "";
}
