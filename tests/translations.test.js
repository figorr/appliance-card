import test from "node:test";
import assert from "node:assert/strict";

import { TRANSLATIONS, resolveLanguage, t } from "../src/translations.js";

const LANGS = Object.keys(TRANSLATIONS);

test("all languages define the same keys with non empty strings", () => {
  const baseKeys = Object.keys(TRANSLATIONS.en).sort();
  for (const lang of LANGS) {
    const keys = Object.keys(TRANSLATIONS[lang]).sort();
    assert.deepEqual(keys, baseKeys, `keys differ for ${lang}`);
    for (const key of keys) {
      assert.equal(typeof TRANSLATIONS[lang][key], "string", `${lang}.${key}`);
      assert.ok(TRANSLATIONS[lang][key].length > 0, `${lang}.${key} is empty`);
    }
  }
});

test("placeholders match across languages", () => {
  const placeholders = (text) =>
    [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const key of Object.keys(TRANSLATIONS.en)) {
    const expected = placeholders(TRANSLATIONS.en[key]);
    for (const lang of LANGS) {
      assert.deepEqual(placeholders(TRANSLATIONS[lang][key]), expected, `${lang}.${key}`);
    }
  }
});

test("resolveLanguage follows Home Assistant unless overridden", () => {
  assert.equal(resolveLanguage({ language: "es-ES" }, "auto"), "es");
  assert.equal(resolveLanguage({ language: "ca" }, "auto"), "ca");
  assert.equal(resolveLanguage({ language: "fr" }, "auto"), "en");
  assert.equal(resolveLanguage({ locale: { language: "es-ES" } }, undefined), "es");
  assert.equal(resolveLanguage(null, "auto"), "en");
  assert.equal(resolveLanguage({ language: "es" }, "en"), "en");
  assert.equal(resolveLanguage({ language: "en" }, "ca"), "ca");
  assert.equal(resolveLanguage({ language: "es" }, "fr"), "es");
});

test("t interpolates variables and falls back to English", () => {
  assert.equal(t("es", "edit_min"), "min");
  assert.equal(t("es", "hero_finish_at", { time: "03:00" }), "Termina a las 03:00");
  assert.equal(t("en", "hero_finish_at", { time: "03:00" }), "Ends at 03:00");
  assert.equal(t("ca", "field_duration_min", { program: "Extra" }), "Extra · minuts");
  assert.equal(t("fr", "status_running"), "Running");
  assert.equal(t("es", "missing_key"), "missing_key");
});
