import test from "node:test";
import assert from "node:assert/strict";

import { PRESET_ENTITIES } from "../src/constants.js";
import {
  configuredEntityIds,
  normalizePreset,
  presetDefaults,
  resolveConfig,
} from "../src/config.js";

test("normalizePreset falls back to lavadora", () => {
  assert.equal(normalizePreset(undefined), "lavadora");
  assert.equal(normalizePreset("  LAVAVAJILLAS "), "lavavajillas");
  assert.equal(normalizePreset("custom"), "custom");
  assert.equal(normalizePreset("tostadora"), "lavadora");
  assert.equal(normalizePreset(42), "lavadora");
});

test("minimal config defaults to the lavadora preset", () => {
  const resolved = resolveConfig({});
  assert.equal(resolved.preset, "lavadora");
  assert.deepEqual(resolved.entities, PRESET_ENTITIES.lavadora);
  assert.equal(resolved.entities.power, "switch.lavadora");
  assert.equal(resolved.entities.boton, "switch.boton_lavadora");
  assert.equal(resolved.entities.hora, "input_datetime.lavadora_horas");
  assert.equal(resolved.entities.ciclos_mes, "counter.numero_lavadoras_mes");
  assert.equal(resolved.show_programs, true);
  assert.equal(resolved.show_durations, true);
  assert.equal(resolved.show_controls, true);
  assert.equal(resolved.show_schedule, true);
  assert.equal(resolved.show_energy, true);
  assert.equal(resolved.language, "auto");
  assert.equal(resolved.title, "");
  assert.equal(resolved.icon, "");
});

test("lavavajillas preset uses its own entities and hides the button", () => {
  const resolved = resolveConfig({ preset: "lavavajillas" });
  assert.equal(resolved.preset, "lavavajillas");
  assert.equal(resolved.entities.power, "switch.lavavajillas");
  assert.equal(resolved.entities.boton, "");
  assert.equal(resolved.entities.hora, "input_datetime.lavavajillas_horas");
  assert.equal(resolved.entities.duracion_normal_min, "input_number.lavavajillas_normal_duracion_min");
  assert.equal(resolved.entities.ciclos_mes, "counter.numero_lavavajillas_mes");
});

test("entities override preset values and empty strings disable features", () => {
  const resolved = resolveConfig({
    preset: "lavadora",
    entities: {
      power: "switch.lavadora_nueva",
      boton: "",
      potencia: "sensor.otra_potencia",
      duracion_extra_min: "input_number.extra_min",
      duracion_extra_seg: "input_number.extra_seg",
    },
  });
  assert.equal(resolved.entities.power, "switch.lavadora_nueva");
  assert.equal(resolved.entities.boton, "");
  assert.equal(resolved.entities.potencia, "sensor.otra_potencia");
  // Untouched keys keep the preset defaults.
  assert.equal(resolved.entities.timer, "timer.lavadora_tiempo");
  assert.equal(resolved.entities.duracion_extra_min, "input_number.extra_min");
  assert.equal(resolved.entities.duracion_extra_seg, "input_number.extra_seg");
});

test("custom preset has no default entities", () => {
  const resolved = resolveConfig({ preset: "custom" });
  assert.equal(resolved.preset, "custom");
  assert.equal(Object.values(resolved.entities).some(Boolean), false);
  assert.equal(resolved.entities.boton, "");
});

test("optional boton override works for the dishwasher preset", () => {
  const resolved = resolveConfig({
    preset: "lavavajillas",
    entities: { boton: "switch.boton_lavavajillas" },
  });
  assert.equal(resolved.entities.boton, "switch.boton_lavavajillas");
});

test("appearance and section flags are normalised", () => {
  const resolved = resolveConfig({
    preset: "lavadora",
    title: "  Lavadora cocina  ",
    icon: " mdi:washing-machine ",
    language: "ES",
    show_programs: false,
    show_durations: false,
    show_controls: false,
    show_schedule: false,
    show_energy: false,
  });
  assert.equal(resolved.title, "Lavadora cocina");
  assert.equal(resolved.icon, "mdi:washing-machine");
  assert.equal(resolved.language, "es");
  assert.equal(resolved.show_programs, false);
  assert.equal(resolved.show_durations, false);
  assert.equal(resolved.show_controls, false);
  assert.equal(resolved.show_schedule, false);
  assert.equal(resolved.show_energy, false);
});

test("unknown language falls back to auto and non boolean flags stay enabled", () => {
  const resolved = resolveConfig({ language: "fr", show_energy: "no", show_controls: 0 });
  assert.equal(resolved.language, "auto");
  assert.equal(resolved.show_energy, true);
  assert.equal(resolved.show_controls, true);
});

test("invalid config shapes are tolerated", () => {
  assert.equal(resolveConfig(null).preset, "lavadora");
  assert.equal(resolveConfig("bad").preset, "lavadora");
  assert.equal(resolveConfig({ entities: ["switch.lavadora"] }).entities.power, "switch.lavadora");
});

test("presetDefaults returns a copy-safe default map", () => {
  assert.equal(presetDefaults("lavavajillas").power, "switch.lavavajillas");
  assert.deepEqual(presetDefaults("custom"), {});
});

test("configuredEntityIds lists only non empty entities", () => {
  const resolved = resolveConfig({ preset: "lavavajillas" });
  const list = configuredEntityIds(resolved);
  assert.equal(list.some((item) => item.key === "boton"), false);
  assert.equal(list.length, Object.values(resolved.entities).filter(Boolean).length);
  assert.ok(list.some((item) => item.key === "timer" && item.id === "timer.lavavajillas_tiempo"));
});
