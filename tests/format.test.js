import test from "node:test";
import assert from "node:assert/strict";

import {
  clamp,
  escapeHtml,
  formatClockFromDate,
  formatCountdown,
  formatDurationCompact,
  formatDurationLong,
  formatNumber,
  formatTimeValue,
  humanizeSlug,
  isSameLocalDay,
  isTomorrow,
  nextOccurrence,
  parseDurationText,
  slugifyProgram,
  toFinite,
} from "../src/format.js";

test("escapeHtml escapes markup characters", () => {
  assert.equal(escapeHtml(`<b class="x">Tom & 'Jerry'</b>`), "&lt;b class=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/b&gt;");
  assert.equal(escapeHtml(null), "");
});

test("toFinite parses numbers and rejects empty values", () => {
  assert.equal(toFinite("12.5"), 12.5);
  assert.equal(toFinite(0), 0);
  assert.equal(toFinite(""), null);
  assert.equal(toFinite("   "), null);
  assert.equal(toFinite(null), null);
  assert.equal(toFinite(undefined), null);
  assert.equal(toFinite("abc"), null);
  assert.equal(toFinite(true), null);
  assert.equal(toFinite("Infinity"), null);
});

test("clamp keeps values in range", () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-1, 0, 10), 0);
  assert.equal(clamp(99, 0, 10), 10);
});

test("formatNumber uses locale separators and sensible precision", () => {
  assert.equal(formatNumber(1850.4, "es"), "1850");
  assert.equal(formatNumber(1850.4, "en"), "1,850");
  assert.equal(formatNumber(1234.5, "en"), "1,235");
  assert.equal(formatNumber(12.345, "es"), "12,3");
  assert.equal(formatNumber(1.2345, "es"), "1,23");
  assert.equal(formatNumber(5.5, "es", { digits: 2 }), "5,5");
  assert.equal(formatNumber(5.5, "es", { digits: 2, minDigits: 2 }), "5,50");
  assert.equal(formatNumber(3, "es", { digits: 0 }), "3");
  assert.equal(formatNumber("abc", "es"), null);
});

test("parseDurationText understands Home Assistant timer attributes", () => {
  assert.equal(parseDurationText("1:30:00"), 5400);
  assert.equal(parseDurationText("0:45:30"), 2730);
  assert.equal(parseDurationText("1 day, 2:00:00"), 93600);
  assert.equal(parseDurationText("0:00:45.123"), 45.123);
  assert.equal(parseDurationText(120), 120);
  assert.equal(parseDurationText(""), null);
  assert.equal(parseDurationText("nope"), null);
  assert.equal(parseDurationText("-1:00:00"), null);
});

test("formatCountdown switches between MM:SS and H:MM:SS", () => {
  assert.equal(formatCountdown(0), "00:00");
  assert.equal(formatCountdown(65), "01:05");
  assert.equal(formatCountdown(3599), "59:59");
  assert.equal(formatCountdown(3600), "1:00:00");
  assert.equal(formatCountdown(3661), "1:01:01");
  assert.equal(formatCountdown(-10), "00:00");
});

test("formatDurationCompact and Long format durations", () => {
  assert.equal(formatDurationCompact(0), "0 s");
  assert.equal(formatDurationCompact(45), "45 s");
  assert.equal(formatDurationCompact(45 * 60), "45 min");
  assert.equal(formatDurationCompact(45 * 60 + 5), "45 min");
  assert.equal(formatDurationCompact(5400), "1h 30m");
  assert.equal(formatDurationCompact(7265), "2h 01m");
  assert.equal(formatDurationLong(5400), "1 h 30 min");
  assert.equal(formatDurationLong(65), "1 min 5 s");
  assert.equal(formatDurationLong(0), "0 min");
});

test("slugifyProgram handles accents, spaces and symbols", () => {
  assert.equal(slugifyProgram("Normal"), "normal");
  assert.equal(slugifyProgram("Express"), "express");
  assert.equal(slugifyProgram("Rápido 30°"), "rapido_30");
  assert.equal(slugifyProgram("  Algodón +  Prendas  "), "algodon_prendas");
  assert.equal(slugifyProgram(""), "programa");
});

test("humanizeSlug title-cases words", () => {
  assert.equal(humanizeSlug("extra_rapido"), "Extra Rapido");
  assert.equal(humanizeSlug("normal"), "Normal");
  assert.equal(humanizeSlug(""), "");
});

test("formatTimeValue extracts HH:MM", () => {
  assert.equal(formatTimeValue("03:00:00"), "03:00");
  assert.equal(formatTimeValue("2026-01-01 23:05:00"), "23:05");
  assert.equal(formatTimeValue("7:05"), "07:05");
  assert.equal(formatTimeValue("25:00:00"), null);
  assert.equal(formatTimeValue(""), null);
});

test("date helpers compare local days", () => {
  const now = new Date(2026, 0, 15, 10, 0, 0);
  const later = new Date(2026, 0, 15, 23, 59, 0);
  const tomorrow = new Date(2026, 0, 16, 0, 1, 0);
  assert.equal(isSameLocalDay(now, later), true);
  assert.equal(isSameLocalDay(now, tomorrow), false);
  assert.equal(isTomorrow(tomorrow, now), true);
  assert.equal(isTomorrow(later, now), false);
});

test("formatClockFromDate returns 24h local time", () => {
  assert.equal(formatClockFromDate(new Date(2026, 0, 15, 3, 5, 0), "es"), "03:05");
  assert.equal(formatClockFromDate(new Date(2026, 0, 15, 18, 45, 0), "en"), "18:45");
  assert.equal(formatClockFromDate(new Date("invalid"), "es"), "--:--");
});

test("nextOccurrence picks today when the time is still ahead", () => {
  const now = new Date(2026, 0, 15, 1, 0, 0);
  const next = nextOccurrence("03:00", now);
  assert.equal(next.dayOffset, 0);
  assert.equal(next.date.getDate(), 15);
  assert.equal(next.date.getHours(), 3);
  assert.equal(next.date.getMinutes(), 0);
});

test("nextOccurrence rolls over to tomorrow when the time already passed", () => {
  const now = new Date(2026, 0, 15, 4, 0, 0);
  const next = nextOccurrence("03:00", now);
  assert.equal(next.dayOffset, 1);
  assert.equal(next.date.getDate(), 16);
  assert.equal(next.date.getHours(), 3);
});

test("nextOccurrence treats the exact current minute as already passed", () => {
  const now = new Date(2026, 0, 15, 3, 0, 0);
  const next = nextOccurrence("03:00", now);
  assert.equal(next.dayOffset, 1);
  assert.equal(next.date.getDate(), 16);
});

test("nextOccurrence handles month rollover and invalid input", () => {
  const now = new Date(2026, 0, 31, 23, 0, 0);
  const next = nextOccurrence("00:30", now);
  assert.equal(next.dayOffset, 1);
  assert.equal(next.date.getMonth(), 1);
  assert.equal(next.date.getDate(), 1);
  assert.equal(nextOccurrence("nope", now), null);
  assert.equal(nextOccurrence("25:00", now), null);
});
