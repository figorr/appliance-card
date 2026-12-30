#!/usr/bin/env node
/**
 * Refreshes `dev/icons.json`: MDI SVG paths used by the dev harness to mock `<ha-icon>`.
 * Usage: node scripts/fetch-dev-icons.mjs
 */
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ICONS = [
  // Presets and groups
  "washing-machine",
  "dishwasher",
  "tumble-dryer",
  "power-plug-outline",
  "tune-variant",
  "calendar-clock",
  "flash",
  // Card
  "pencil-outline",
  "minus",
  "plus",
  "close",
  "check",
  "loading",
  "alert-circle-outline",
  "alert-outline",
  "check-circle-outline",
  "timer-outline",
  "timer-edit-outline",
  "timer-cog-outline",
  "pause-circle-outline",
  "power-standby",
  "calendar-check-outline",
  "calendar-arrow-right",
  "clock-outline",
  "power-plug",
  "power-plug-off-outline",
  "gesture-tap-button",
  "calendar-today",
  "calendar-month-outline",
  "counter",
  "chevron-right",
  "chevron-up",
  "chevron-down",
  "cash-multiple",
  "auto-fix",
  // Harness extras
  "refresh",
  "play-circle-outline",
  "pause-circle-outline",
  "stop-circle-outline",
  "palette",
  "eye-outline",
];

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const result = {};

for (const name of ICONS) {
  const url = `https://cdn.jsdelivr.net/npm/@mdi/svg@latest/svg/${name}.svg`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${name}: HTTP ${response.status}`);
  }
  const svg = await response.text();
  const match = svg.match(/\sd="([^"]+)"/);
  if (!match) throw new Error(`No path found in ${name}`);
  result[name] = match[1];
}

const target = join(root, "dev", "icons.json");
await writeFile(target, `${JSON.stringify(result, null, 2)}\n`, "utf8");
console.log(`Wrote ${Object.keys(result).length} icons to ${target}`);
