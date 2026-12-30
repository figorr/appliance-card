import test from "node:test";
import assert from "node:assert/strict";

import {
  ACCENT_COLORS,
  PRESET_ENTITIES,
  SECTION_KEYS,
  SECTIONS_STORAGE_PREFIX,
} from "../src/constants.js";
import {
  configuredEntityIds,
  entitiesFromPrefix,
  normalizeColor,
  normalizeEntityPrefix,
  normalizePreset,
  presetDefaults,
  resolveConfig,
} from "../src/config.js";
import { CARD_CSS } from "../src/styles.js";

test("normalizePreset falls back to lavadora", () => {
  assert.equal(normalizePreset(undefined), "lavadora");
  assert.equal(normalizePreset("  LAVAVAJILLAS "), "lavavajillas");
  assert.equal(normalizePreset(" Secadora "), "secadora");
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

test("secadora preset uses its own entities and hides the button", () => {
  const resolved = resolveConfig({ preset: "secadora" });
  assert.equal(resolved.preset, "secadora");
  assert.equal(resolved.entities.power, "switch.secadora");
  assert.equal(resolved.entities.boton, "");
  assert.equal(resolved.entities.timer, "timer.secadora_tiempo");
  assert.equal(resolved.entities.programa, "input_select.secadora_programa");
  assert.equal(resolved.entities.auto_hoy, "input_boolean.secadora_auto_hoy");
  assert.equal(resolved.entities.auto_manana, "input_boolean.secadora_auto_manana");
  assert.equal(resolved.entities.auto_horas, "input_boolean.secadora_horas");
  assert.equal(resolved.entities.hora, "input_datetime.secadora_horas");
  assert.equal(resolved.entities.potencia, "sensor.secadora_power");
  assert.equal(resolved.entities.consumo_hoy, "sensor.secadora_consumo_diario");
  assert.equal(resolved.entities.consumo_mes, "sensor.secadora_consumo_mensual");
  assert.equal(resolved.entities.ciclos_mes, "counter.numero_secadoras_mes");
  assert.equal(resolved.entities.duracion_normal_min, "input_number.secadora_normal_duracion_min");
  assert.equal(resolved.entities.duracion_normal_seg, "input_number.secadora_normal_duracion_seg");
  assert.equal(resolved.entities.duracion_express_min, "input_number.secadora_express_duracion_min");
  assert.equal(resolved.entities.duracion_express_seg, "input_number.secadora_express_duracion_seg");
  assert.equal(resolved.color, "");
  // Optional button can still be assigned to the dryer.
  const withBoton = resolveConfig({
    preset: "secadora",
    entities: { boton: "switch.boton_secadora" },
  });
  assert.equal(withBoton.entities.boton, "switch.boton_secadora");
});

test("named presets match the entity prefix generator", () => {
  for (const preset of ["lavadora", "lavavajillas", "secadora"]) {
    const generated = entitiesFromPrefix(preset);
    const stored = PRESET_ENTITIES[preset];
    assert.equal(stored.boton, preset === "lavadora" ? "switch.boton_lavadora" : "");
    for (const [key, value] of Object.entries(generated)) {
      assert.equal(stored[key], value, `${preset}.${key}`);
    }
  }
  assert.deepEqual(Object.keys(PRESET_ENTITIES), ["lavadora", "lavavajillas", "secadora", "custom"]);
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

test("accent colors define unique ids and a CSS rule each", () => {
  const ids = ACCENT_COLORS.map((color) => color.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= 10);
  assert.ok(ids.includes("blue") && ids.includes("teal") && ids.includes("violet"));
  for (const color of ACCENT_COLORS) {
    assert.match(color.accent, /^#[0-9a-f]{6}$/i);
    assert.equal(color.stops.length, 3);
    assert.ok(CARD_CSS.includes(`.card.${color.id} { --accent: ${color.accent};`), color.id);
  }
});

test("color option is normalised against the palette", () => {
  assert.equal(normalizeColor("pink"), "pink");
  assert.equal(normalizeColor("  TEAL "), "teal");
  assert.equal(normalizeColor("magenta"), "");
  assert.equal(normalizeColor(""), "");
  assert.equal(normalizeColor(null), "");
  assert.equal(normalizeColor(42), "");
  assert.equal(resolveConfig({}).color, "");
  assert.equal(resolveConfig({ color: "pink" }).color, "pink");
  assert.equal(resolveConfig({ color: "nope" }).color, "");
  assert.equal(resolveConfig({ preset: "lavavajillas", color: "orange" }).color, "orange");
});

test("collapsible section keys and storage prefix are defined", () => {
  assert.deepEqual(SECTION_KEYS, ["programs", "controls", "schedule", "energy"]);
  assert.equal(SECTIONS_STORAGE_PREFIX, "appliance-card-sections");
});

test("storage_key is trimmed and defaults to empty", () => {
  assert.equal(resolveConfig({}).storage_key, "");
  assert.equal(resolveConfig({ storage_key: "  salon  " }).storage_key, "salon");
  assert.equal(resolveConfig({ storage_key: 12 }).storage_key, "");
  assert.equal(resolveConfig({ storage_key: null }).storage_key, "");
});

test("normalizeEntityPrefix produces valid entity prefixes", () => {
  assert.equal(normalizeEntityPrefix("Secadora"), "secadora");
  assert.equal(normalizeEntityPrefix("  Lavadora Cocina  "), "lavadora_cocina");
  assert.equal(normalizeEntityPrefix("Rápido 30º"), "rapido_30");
  assert.equal(normalizeEntityPrefix(""), "");
  assert.equal(normalizeEntityPrefix(null), "");
  assert.equal(normalizeEntityPrefix("!!!"), "");
});

test("entitiesFromPrefix generates the standard entity map", () => {
  const entities = entitiesFromPrefix("Secadora");
  assert.equal(entities.power, "switch.secadora");
  assert.equal(entities.timer, "timer.secadora_tiempo");
  assert.equal(entities.programa, "input_select.secadora_programa");
  assert.equal(entities.auto_hoy, "input_boolean.secadora_auto_hoy");
  assert.equal(entities.auto_manana, "input_boolean.secadora_auto_manana");
  assert.equal(entities.auto_horas, "input_boolean.secadora_horas");
  assert.equal(entities.hora, "input_datetime.secadora_horas");
  assert.equal(entities.potencia, "sensor.secadora_power");
  assert.equal(entities.consumo_hoy, "sensor.secadora_consumo_diario");
  assert.equal(entities.consumo_mes, "sensor.secadora_consumo_mensual");
  assert.equal(entities.ciclos_mes, "counter.numero_secadoras_mes");
  assert.equal(entities.duracion_normal_min, "input_number.secadora_normal_duracion_min");
  assert.equal(entities.duracion_normal_seg, "input_number.secadora_normal_duracion_seg");
  assert.equal(entities.duracion_express_min, "input_number.secadora_express_duracion_min");
  assert.equal(entities.duracion_express_seg, "input_number.secadora_express_duracion_seg");
  assert.equal("boton" in entities, false);
  // Every generated key must be a known entity role.
  assert.deepEqual(Object.keys(entities).sort(), [
    "auto_horas",
    "auto_hoy",
    "auto_manana",
    "ciclos_mes",
    "consumo_hoy",
    "consumo_mes",
    "duracion_express_min",
    "duracion_express_seg",
    "duracion_normal_min",
    "duracion_normal_seg",
    "hora",
    "potencia",
    "power",
    "programa",
    "timer",
  ]);
});

test("entitiesFromPrefix pluralises the cycles counter name", () => {
  assert.equal(entitiesFromPrefix("secadora").ciclos_mes, "counter.numero_secadoras_mes");
  assert.equal(entitiesFromPrefix("horno").ciclos_mes, "counter.numero_hornos_mes");
  assert.equal(entitiesFromPrefix("lavavajillas").ciclos_mes, "counter.numero_lavavajillas_mes");
  assert.equal(entitiesFromPrefix("lavadora").ciclos_mes, "counter.numero_lavadoras_mes");
  assert.equal(entitiesFromPrefix(""), null);
  assert.equal(entitiesFromPrefix("   "), null);
});

test("prefix-generated entities resolve under the custom preset", () => {
  const resolved = resolveConfig({
    preset: "custom",
    title: "Secadora",
    entities: entitiesFromPrefix("secadora"),
  });
  assert.equal(resolved.title, "Secadora");
  assert.equal(resolved.entities.power, "switch.secadora");
  assert.equal(resolved.entities.boton, "");
  assert.equal(resolved.entities.duracion_express_seg, "input_number.secadora_express_duracion_seg");
});

test("configuredEntityIds lists only non empty entities", () => {
  const resolved = resolveConfig({ preset: "lavavajillas" });
  const list = configuredEntityIds(resolved);
  assert.equal(list.some((item) => item.key === "boton"), false);
  assert.equal(list.length, Object.values(resolved.entities).filter(Boolean).length);
  assert.ok(list.some((item) => item.key === "timer" && item.id === "timer.lavavajillas_tiempo"));
});
