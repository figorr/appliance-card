import test from "node:test";
import assert from "node:assert/strict";

import { resolveConfig } from "../src/config.js";
import {
  buildDurationRows,
  buildViewModel,
  clamp01,
  draftFromRows,
  draftSeconds,
  durationSeconds,
  heroInfo,
  isUnavailable,
  normalizeDraftValue,
  programChoices,
  scheduleSegment,
  timerInfo,
} from "../src/logic.js";
import { t } from "../src/translations.js";

const lavadora = resolveConfig({ preset: "lavadora" });
const lavavajillas = resolveConfig({ preset: "lavavajillas" });

function st(state, attributes = {}) {
  return { entity_id: "dummy", state, attributes };
}

function baseStates() {
  return {
    "switch.lavadora": st("off", { friendly_name: "Lavadora" }),
    "timer.lavadora_tiempo": st("idle", { duration: "1:30:00" }),
    "input_select.lavadora_programa": st("Normal", { options: ["Normal", "Express"] }),
    "input_boolean.lavadora_auto_hoy": st("off"),
    "input_boolean.lavadora_auto_manana": st("off"),
    "input_boolean.lavadora_horas": st("off"),
    "input_datetime.lavadora_horas": st("03:00:00"),
    "sensor.lavadora_power": st("0", { unit_of_measurement: "W" }),
    "sensor.lavadora_consumo_diario": st("1.25", { unit_of_measurement: "kWh" }),
    "sensor.lavadora_consumo_mensual": st("25.4", { unit_of_measurement: "kWh" }),
    "counter.numero_lavadoras_mes": st("12"),
    "input_number.lavadora_normal_duracion_min": st("90", { min: 0, max: 120, step: 1 }),
    "input_number.lavadora_normal_duracion_seg": st("0", { min: 0, max: 59, step: 1 }),
    "input_number.lavadora_express_duracion_min": st("30", { min: 0, max: 120, step: 1 }),
    "input_number.lavadora_express_duracion_seg": st("0", { min: 0, max: 59, step: 1 }),
    "switch.boton_lavadora": st("off"),
  };
}

test("isUnavailable and clamp01 handle missing or non numeric values", () => {
  assert.equal(isUnavailable(null), true);
  assert.equal(isUnavailable(st("unavailable")), true);
  assert.equal(isUnavailable(st("unknown")), true);
  assert.equal(isUnavailable(st("off")), false);
  assert.equal(clamp01(0.4), 0.4);
  assert.equal(clamp01(-1), 0);
  assert.equal(clamp01(5), 1);
  assert.equal(clamp01("abc"), 0);
});

test("timerInfo computes remaining and progress from finishes_at", () => {
  const now = Date.UTC(2026, 0, 15, 12, 0, 0);
  const info = timerInfo(
    st("active", {
      duration: "1:30:00",
      finishes_at: new Date(now + 45 * 60000).toISOString(),
    }),
    now
  );
  assert.equal(info.active, true);
  assert.equal(info.paused, false);
  assert.equal(info.total, 5400);
  assert.equal(Math.round(info.remaining), 2700);
  assert.equal(info.progress, 0.5);
  assert.ok(info.finishAt instanceof Date);
});

test("timerInfo falls back to remaining attribute when finishes_at is missing", () => {
  const info = timerInfo(
    st("active", { duration: "0:20:00", remaining: "0:10:00" }),
    Date.now()
  );
  assert.equal(info.active, true);
  assert.equal(info.remaining, 600);
  assert.equal(info.progress, 0.5);
  assert.equal(info.finishAt, null);
});

test("timerInfo never reports negative remaining time", () => {
  const now = Date.UTC(2026, 0, 15, 12, 0, 0);
  const info = timerInfo(
    st("active", { duration: "0:10:00", finishes_at: new Date(now - 5000).toISOString() }),
    now
  );
  assert.equal(info.remaining, 0);
  assert.equal(info.progress, 0);
});

test("timerInfo handles paused, idle and missing states", () => {
  const paused = timerInfo(
    st("paused", { duration: "0:10:00", remaining: "0:05:00" }),
    Date.now()
  );
  assert.equal(paused.paused, true);
  assert.equal(paused.active, false);
  assert.equal(paused.remaining, 300);
  assert.equal(paused.progress, 0.5);
  assert.equal(paused.finishAt, null);

  const idle = timerInfo(st("idle", { duration: "0:10:00" }), Date.now());
  assert.equal(idle.active, false);
  assert.equal(idle.paused, false);
  assert.equal(idle.remaining, null);
  assert.equal(idle.progress, 0);

  const missing = timerInfo(null, Date.now());
  assert.equal(missing.status, "missing");
  assert.equal(missing.total, null);
});

test("buildDurationRows follows the program options and adds extra slugs", () => {
  const states = baseStates();
  const entities = {
    ...lavadora.entities,
    duracion_extra_min: "input_number.extra_min",
    duracion_extra_seg: "input_number.extra_seg",
  };
  states["input_number.extra_min"] = st("15", { min: 0, max: 120, step: 1 });
  states["input_number.extra_seg"] = st("30", { min: 0, max: 59, step: 1 });

  const rows = buildDurationRows(entities, states);
  assert.deepEqual(
    rows.map((row) => [row.slug, row.label]),
    [
      ["normal", "Normal"],
      ["express", "Express"],
      ["extra", "Extra"],
    ]
  );
  assert.equal(rows[0].min.value, 90);
  assert.equal(rows[0].min.min, 0);
  assert.equal(rows[0].min.max, 120);
  assert.equal(rows[0].min.step, 1);
  assert.equal(rows[2].min.value, 15);
  assert.equal(rows[2].seg.value, 30);
});

test("buildDurationRows marks unavailable helpers and skips unconfigured rows", () => {
  const states = baseStates();
  const entities = {
    ...lavadora.entities,
    duracion_normal_seg: "",
    duracion_extra_min: "input_number.extra_min",
  };
  states["input_number.extra_min"] = st("unavailable", { min: 0, max: 120, step: 1 });

  const rows = buildDurationRows(entities, states);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].seg, null);
  assert.equal(rows[2].min.available, false);
  assert.equal(rows[2].min.value, null);
});

test("buildDurationRows works without a program selector (extra entities only)", () => {
  const entities = {
    duracion_extra_min: "input_number.extra_min",
    duracion_extra_seg: "input_number.extra_seg",
  };
  const states = {
    "input_number.extra_min": st("5", { min: 0, max: 120, step: 1 }),
    "input_number.extra_seg": st("10", { min: 0, max: 59, step: 1 }),
  };
  const rows = buildDurationRows(entities, states);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].slug, "extra");
  assert.equal(rows[0].label, "Extra");
  assert.equal(durationSeconds(rows[0]), 310);
});

test("buildDurationRows clamps out of range helper values and handles missing attributes", () => {
  const entities = {
    duracion_x_min: "input_number.x_min",
    duracion_x_seg: "input_number.x_seg",
  };
  const states = {
    "input_number.x_min": st("200", { min: 0, max: 120, step: 1 }),
    "input_number.x_seg": st("12"),
  };
  const rows = buildDurationRows(entities, states);
  assert.equal(rows[0].min.value, 120);
  assert.equal(rows[0].seg.value, 12);
  assert.equal(rows[0].seg.max, 59);
  assert.equal(rows[0].seg.min, 0);
  assert.equal(durationSeconds(rows[0]), 120 * 60 + 12);
});

test("durationSeconds returns null when no piece has a value", () => {
  assert.equal(durationSeconds(null), null);
  assert.equal(
    durationSeconds({ slug: "x", label: "X", min: null, seg: { value: null } }),
    null
  );
  assert.equal(
    durationSeconds({
      slug: "x",
      label: "X",
      min: { value: 2 },
      seg: { value: 5 },
    }),
    125
  );
});

test("draft helpers normalise, clamp and sum draft durations", () => {
  assert.equal(normalizeDraftValue("abc", 0, 59, 20), 20);
  assert.equal(normalizeDraftValue("", 0, 59, null), 0);
  assert.equal(normalizeDraftValue(-5, 0, 59, 20), 0);
  assert.equal(normalizeDraftValue(999, 0, 59, 20), 59);
  assert.equal(normalizeDraftValue("12.6", 0, 59, 0), 13);

  const rows = buildDurationRows(lavadora.entities, baseStates());
  const draft = draftFromRows(rows);
  assert.deepEqual(draft, {
    normal_min: "90",
    normal_seg: "0",
    express_min: "30",
    express_seg: "0",
  });
  assert.equal(draftSeconds(rows[0], draft), 5400);
  assert.equal(
    draftSeconds(rows[0], { ...draft, normal_min: "100", normal_seg: "5" }),
    6005
  );
  assert.equal(
    draftSeconds(rows[0], { ...draft, normal_min: "999", normal_seg: "-3" }),
    120 * 60
  );
  assert.equal(draftSeconds(rows[0], { ...draft, normal_min: "oops" }), 5400);
});

test("programChoices maps options to slugified values", () => {
  assert.deepEqual(programChoices(lavadora.entities, baseStates()), [
    { value: "Normal", slug: "normal" },
    { value: "Express", slug: "express" },
  ]);
  assert.deepEqual(programChoices(lavadora.entities, {}), []);
});

test("buildViewModel off state exposes duration of the selected program", () => {
  const states = baseStates();
  const now = new Date(2026, 0, 15, 10, 0, 0).getTime();
  const view = buildViewModel(lavadora, states, now);
  assert.equal(view.configured, true);
  assert.equal(view.status, "off");
  assert.equal(view.program, "Normal");
  assert.equal(view.currentDuration, 5400);
  assert.equal(view.selectedRow.slug, "normal");
  assert.equal(view.hora.time, "03:00");
  assert.equal(view.power.on, false);
  assert.equal(view.power.available, true);

  // Con la lavadora apagada el gauge no muestra la duración: marca 0h 00m.
  const hero = heroInfo(view, now);
  assert.equal(hero.kind, "zero");
  assert.equal(hero.seconds, undefined);
  assert.equal(hero.progress, null);
  assert.equal(hero.tone, "idle");
});

test("buildViewModel running state prefers the active timer", () => {
  const states = baseStates();
  const now = new Date(2026, 0, 15, 10, 0, 0).getTime();
  states["switch.lavadora"] = st("on");
  states["timer.lavadora_tiempo"] = st("active", {
    duration: "1:30:00",
    finishes_at: new Date(now + 45 * 60000).toISOString(),
  });
  const view = buildViewModel(lavadora, states, now);
  assert.equal(view.status, "running");
  assert.equal(view.timer.active, true);
  assert.equal(view.power.on, true);
  const hero = heroInfo(view, now);
  assert.equal(hero.kind, "countdown");
  assert.equal(hero.paused, false);
  assert.equal(Math.round(hero.seconds), 2700);
  assert.equal(hero.progress, 0.5);
  assert.equal(hero.tone, "run");
});

test("buildViewModel running from power alone without a timer", () => {
  const states = baseStates();
  states["switch.lavadora"] = st("on");
  const view = buildViewModel(lavadora, states, Date.now());
  assert.equal(view.status, "running");
  assert.equal(view.timer.active, false);
  assert.equal(heroInfo(view).kind, "zero");
});

test("buildViewModel paused timer", () => {
  const states = baseStates();
  const now = new Date(2026, 0, 15, 10, 0, 0).getTime();
  states["timer.lavadora_tiempo"] = st("paused", {
    duration: "1:30:00",
    remaining: "0:45:00",
  });
  const view = buildViewModel(lavadora, states, now);
  assert.equal(view.status, "paused");
  const hero = heroInfo(view, now);
  assert.equal(hero.kind, "countdown");
  assert.equal(hero.paused, true);
  assert.equal(hero.tone, "paused");
  assert.equal(hero.seconds, 2700);
  assert.equal(hero.progress, 0.5);
});

test("buildViewModel scheduled with fixed time (Horas)", () => {
  const states = baseStates();
  states["input_boolean.lavadora_horas"] = st("on");
  const early = new Date(2026, 0, 15, 1, 0, 0);
  const viewEarly = buildViewModel(lavadora, states, early.getTime());
  assert.equal(viewEarly.status, "scheduled");
  const heroEarly = heroInfo(viewEarly, early.getTime());
  assert.equal(heroEarly.kind, "scheduled-time");
  assert.equal(heroEarly.time, "03:00");
  assert.equal(heroEarly.dayOffset, 0);

  const late = new Date(2026, 0, 15, 4, 0, 0);
  const viewLate = buildViewModel(lavadora, states, late.getTime());
  const heroLate = heroInfo(viewLate, late.getTime());
  assert.equal(heroLate.dayOffset, 1);
});

test("buildViewModel scheduled by day (Hoy / Mañana)", () => {
  const states = baseStates();
  states["input_boolean.lavadora_auto_manana"] = st("on");
  const now = Date.now();
  const view = buildViewModel(lavadora, states, now);
  assert.equal(view.status, "scheduled");
  assert.equal(view.activeSchedules.length, 1);
  assert.equal(view.activeSchedules[0].key, "auto_manana");
  const hero = heroInfo(view, now);
  assert.equal(hero.kind, "scheduled-day");
  assert.equal(hero.dayKey, "mode_manana");

  states["input_boolean.lavadora_auto_manana"] = st("off");
  states["input_boolean.lavadora_auto_hoy"] = st("on");
  const viewHoy = buildViewModel(lavadora, states, now);
  assert.equal(heroInfo(viewHoy, now).dayKey, "mode_hoy");
});

test("buildViewModel prefers fixed time when several schedules are on", () => {
  const states = baseStates();
  states["input_boolean.lavadora_auto_hoy"] = st("on");
  states["input_boolean.lavadora_horas"] = st("on");
  const now = new Date(2026, 0, 15, 1, 0, 0).getTime();
  const view = buildViewModel(lavadora, states, now);
  const hero = heroInfo(view, now);
  assert.equal(hero.kind, "scheduled-time");
});

test("timer wins over active schedules while running", () => {
  const states = baseStates();
  const now = new Date(2026, 0, 15, 1, 0, 0).getTime();
  states["input_boolean.lavadora_horas"] = st("on");
  states["timer.lavadora_tiempo"] = st("active", {
    duration: "0:30:00",
    finishes_at: new Date(now + 600000).toISOString(),
  });
  const view = buildViewModel(lavadora, states, now);
  assert.equal(view.status, "running");
  assert.equal(heroInfo(view, now).kind, "countdown");
});

test("buildViewModel unavailable plug", () => {
  const states = baseStates();
  states["switch.lavadora"] = st("unavailable");
  const view = buildViewModel(lavadora, states, Date.now());
  assert.equal(view.status, "unavailable");
  assert.equal(view.power.unavailable, true);
  assert.equal(view.power.available, false);
  const hero = heroInfo(view);
  assert.equal(hero.kind, "unavailable");
});

test("buildViewModel handles missing entities and empty custom config", () => {
  const view = buildViewModel(lavadora, {}, Date.now());
  assert.equal(view.configured, true);
  assert.equal(view.status, "unavailable");
  assert.equal(view.program, null);
  assert.equal(view.programChoices.length, 0);
  assert.equal(view.power.available, false);
  assert.equal(view.power.unavailable, true);
  assert.equal(view.hora.available, false);
  assert.equal(heroInfo(view).kind, "unavailable");

  // With the plug entity missing, a view without a power entity is "off".
  const noPower = resolveConfig({
    preset: "custom",
    entities: { timer: "timer.lavadora_tiempo" },
  });
  const timerOnly = buildViewModel(noPower, {}, Date.now());
  assert.equal(timerOnly.status, "off");
  assert.equal(heroInfo(timerOnly).kind, "zero");

  const empty = buildViewModel(resolveConfig({ preset: "custom" }), {}, Date.now());
  assert.equal(empty.configured, false);
});

test("program falls back to null when the select state is not an option", () => {
  const states = baseStates();
  states["input_select.lavadora_programa"] = st("Delicados", { options: ["Normal", "Express"] });
  const view = buildViewModel(lavadora, states, Date.now());
  assert.equal(view.program, null);
  assert.equal(view.currentDuration, null);
  assert.equal(view.selectedRow, null);
});

test("lavavajillas without boton builds a view without power errors", () => {
  const states = {
    "switch.lavavajillas": st("off"),
    "input_select.lavavajillas_programa": st("Normal", { options: ["Normal"] }),
  };
  const view = buildViewModel(lavavajillas, states, Date.now());
  assert.equal(view.configured, true);
  assert.equal(view.status, "off");
  assert.equal(view.program, "Normal");
});

test("secadora preset builds a view from its own entities", () => {
  const secadora = resolveConfig({ preset: "secadora" });
  const now = new Date(2026, 0, 15, 10, 0, 0).getTime();
  const states = {
    "switch.secadora": st("on"),
    "timer.secadora_tiempo": st("active", {
      duration: "0:45:00",
      finishes_at: new Date(now + 30 * 60000).toISOString(),
    }),
    "input_select.secadora_programa": st("Normal", { options: ["Normal", "Express"] }),
    "input_number.secadora_normal_duracion_min": st("45", { min: 0, max: 120, step: 1 }),
    "input_number.secadora_normal_duracion_seg": st("0", { min: 0, max: 59, step: 1 }),
    "input_number.secadora_express_duracion_min": st("20", { min: 0, max: 120, step: 1 }),
    "input_number.secadora_express_duracion_seg": st("0", { min: 0, max: 59, step: 1 }),
  };
  const view = buildViewModel(secadora, states, now);
  assert.equal(view.status, "running");
  assert.equal(view.program, "Normal");
  assert.equal(view.currentDuration, 2700);
  assert.equal(view.power.on, true);
  assert.deepEqual(programChoices(secadora.entities, states).map((c) => c.value), ["Normal", "Express"]);
  const hero = heroInfo(view, now);
  assert.equal(hero.kind, "countdown");
  assert.equal(Math.round(hero.seconds), 1800);
  assert.ok(Math.abs(hero.progress - 1800 / 2700) < 1e-9);
});

test("scheduleSegment builds readable summaries", () => {
  const tr = (key, vars) => t("es", key, vars);
  const view = {
    hora: { time: "03:00" },
  };
  const now = new Date(2026, 0, 15, 1, 0, 0).getTime();
  const item = (key) => ({ key });
  assert.equal(scheduleSegment(item("auto_hoy"), view, now, tr), "Hoy (mejor hora)");
  assert.equal(scheduleSegment(item("auto_manana"), view, now, tr), "Mañana (mejor hora)");
  assert.equal(scheduleSegment(item("auto_horas"), view, now, tr), "Horaria 03:00 (hoy)");
  assert.equal(
    scheduleSegment(item("auto_horas"), { hora: { time: "03:00" } }, new Date(2026, 0, 15, 4, 0, 0).getTime(), tr),
    "Horaria 03:00 (mañana)"
  );
  assert.equal(
    scheduleSegment(item("auto_horas"), { hora: { time: null } }, now, tr),
    "Horaria"
  );
  assert.equal(
    scheduleSegment(item("auto_horas"), { hora: { time: "03:00" } }, now, (key, vars) => t("en", key, vars)),
    "Fixed time 03:00 (today)"
  );
  assert.equal(scheduleSegment(item("otro"), view, now, tr), "");
});
