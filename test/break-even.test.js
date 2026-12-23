import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import vm from "node:vm";
import { calculateBreakEven, scenarioQuery } from "../lib/break-even.js";
import breakEven from "../src/_data/breakEven.js";

const root = path.resolve(import.meta.dirname, "..");

test("default scenario matches the published worked example", () => {
  const result = calculateBreakEven({
    kwhPer100: 24,
    mpg: 36,
    milesYear: 15000,
    homeSharePct: 80,
    homeRate: 0.1864,
    publicRate: 0.437,
    gasPrice: 3.324,
  });
  assert.equal(result.ok, true);
  assert.equal(result.kwhPerMile, 0.24);
  assert.ok(Math.abs(result.blendedRate - 0.23652) < 1e-12);
  assert.ok(Math.abs(result.evPerMile - 0.0567648) < 1e-12);
  assert.ok(Math.abs(result.gasPerMile - 3.324 / 36) < 1e-12);
  assert.equal(result.milesMonth, 1250);
  assert.ok(result.evMonthly < result.gasMonthly);
  assert.ok(result.breakEvenPublicRate > 0.437);
  assert.ok(result.breakEvenHomeSharePct > 0 && result.breakEvenHomeSharePct < 80);
  assert.equal(breakEven.example.ok, true);
  assert.equal(breakEven.defaults.kwhPer100, 24);
  assert.equal(breakEven.defaults.mpg, 36);
});

test("EPA kWh/100 miles is used as entered, with no extra charging-loss factor", () => {
  const base = calculateBreakEven({
    kwhPer100: 24,
    mpg: 36,
    milesYear: 12000,
    homeSharePct: 100,
    homeRate: 0.2,
    publicRate: 0.4,
    gasPrice: 3,
  });
  const doubled = calculateBreakEven({
    kwhPer100: 48,
    mpg: 36,
    milesYear: 12000,
    homeSharePct: 100,
    homeRate: 0.2,
    publicRate: 0.4,
    gasPrice: 3,
  });
  assert.equal(base.ok, true);
  assert.equal(doubled.ok, true);
  assert.ok(Math.abs(doubled.evPerMile - base.evPerMile * 2) < 1e-12);
  assert.equal(base.publicNote, "home-only");
  assert.equal(base.breakEvenPublicRate, null);
});

test("invalid inputs are rejected", () => {
  const result = calculateBreakEven({
    kwhPer100: 0,
    mpg: 36,
    milesYear: 15000,
    homeSharePct: 80,
    homeRate: 0.18,
    publicRate: 0.44,
    gasPrice: 3.3,
  });
  assert.equal(result.ok, false);
  assert.ok(result.errors.length);
});

test("scenario query keeps the shareable inputs", () => {
  const query = scenarioQuery({
    ev: "2026-tesla-model-3-standard-rwd",
    gas: "2026-honda-civic-4dr-2-0-auto",
    kwhPer100: 24,
    mpg: 36,
    milesYear: 15000,
    homeSharePct: 80,
    homeRate: 0.1864,
    publicRate: 0.437,
    gasPrice: 3.324,
  });
  const params = new URLSearchParams(query);
  assert.equal(params.get("kwh"), "24");
  assert.equal(params.get("homeRate"), "0.1864");
  assert.equal(params.get("gasPrice"), "3.324");
});

test("browser calculator script matches the library on the default scenario", () => {
  const source = fs.readFileSync(path.join(root, "src/assets/js/break-even-calc.js"), "utf8");
  const context = { URLSearchParams, window: {} };
  vm.createContext(context);
  vm.runInContext(source, context);
  const browser = context.window.BreakEvenCalc.calculateBreakEven({
    kwhPer100: 24,
    mpg: 36,
    milesYear: 15000,
    homeSharePct: 80,
    homeRate: 0.1864,
    publicRate: 0.437,
    gasPrice: 3.324,
  });
  const library = calculateBreakEven({
    kwhPer100: 24,
    mpg: 36,
    milesYear: 15000,
    homeSharePct: 80,
    homeRate: 0.1864,
    publicRate: 0.437,
    gasPrice: 3.324,
  });
  assert.equal(browser.ok, true);
  assert.ok(Math.abs(browser.evMonthly - library.evMonthly) < 1e-12);
  assert.ok(Math.abs(browser.breakEvenPublicRate - library.breakEvenPublicRate) < 1e-12);
  assert.ok(Math.abs(browser.breakEvenHomeSharePct - library.breakEvenHomeSharePct) < 1e-12);
});
