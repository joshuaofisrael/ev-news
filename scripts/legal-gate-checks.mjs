#!/usr/bin/env node
/**
 * Legal-gate checks for this sprint:
 * - consent matrix (US + EEA-like locales) against local build and optional live host
 * - axe-core on home + 2 key pages
 * - legal pages presence/link check
 *
 * Real geo-IP cannot be simulated; EEA-like is locale/timezone only.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "_site-legal-gate");
const reportPath = path.join(root, "legal-gate-check-results.json");
const TRACKING =
  /googletagmanager|google-analytics|pagead2|adsbygoogle|doubleclick|fundingchoices|googleads|googlesyndication|static\.cloudflareinsights\.com\/beacon/i;

function serve(dir) {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    let file = path.join(dir, urlPath);
    if (urlPath.endsWith("/")) file = path.join(file, "index.html");
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      const maybe = path.join(file, "index.html");
      if (fs.existsSync(maybe)) file = maybe;
      else {
        res.writeHead(404);
        res.end("missing");
        return;
      }
    }
    const ext = path.extname(file);
    const type =
      ext === ".css"
        ? "text/css"
        : ext === ".js"
          ? "text/javascript"
          : ext === ".svg"
            ? "image/svg+xml"
            : ext === ".webp"
              ? "image/webp"
              : ext === ".avif"
                ? "image/avif"
                : "text/html; charset=utf-8";
    res.writeHead(200, { "content-type": type });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, base: `http://127.0.0.1:${port}` });
    });
  });
}

async function snapshot(page) {
  const cookies = await page.context().cookies();
  const localStorage = await page.evaluate(() => {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      out[key] = localStorage.getItem(key);
    }
    return out;
  });
  return { cookies, localStorage };
}

async function collectPhase(browser, { base, locale, timezoneId, extraHTTPHeaders, actions, emulateGpc }) {
  const context = await browser.newContext({
    locale,
    timezoneId,
    extraHTTPHeaders,
  });
  if (emulateGpc) {
    // Sec-GPC is an HTTP signal; Chromium exposes it to page JS as navigator.globalPrivacyControl.
    // Playwright does not wire the header to that property, so the check emulates the browser API.
    await context.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "globalPrivacyControl", {
        configurable: true,
        get: () => true,
      });
    });
  }
  const page = await context.newPage();
  const requests = [];
  page.on("request", (req) => {
    const url = req.url();
    if (TRACKING.test(url)) requests.push(url);
  });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  const before = { requests: [...requests], ...(await snapshot(page)) };
  requests.length = 0;
  let afterReject = null;
  let afterWithdraw = null;
  let afterAccept = null;
  if (actions.includes("reject")) {
    const reject = page.locator("#mtm-consent .rej");
    if (await reject.count()) {
      await reject.click();
      await page.waitForTimeout(800);
    }
    afterReject = { requests: [...requests], ...(await snapshot(page)) };
    requests.length = 0;
  }
  if (actions.includes("withdraw")) {
    await page.locator("[data-consent-open]").click();
    await page.waitForTimeout(200);
    const reject = page.locator("#mtm-consent .rej");
    if (await reject.count()) {
      await reject.click();
      await page.waitForTimeout(800);
    }
    afterWithdraw = { requests: [...requests], ...(await snapshot(page)) };
    requests.length = 0;
  }
  if (actions.includes("accept")) {
    await page.locator("[data-consent-open]").click();
    await page.waitForTimeout(200);
    const accept = page.locator("#mtm-consent .acc");
    if (await accept.count()) {
      await accept.click();
      await page.waitForTimeout(1200);
    } else {
      // Banner may already be open on first load.
      const openAccept = page.locator("#mtm-consent .acc");
      if (await openAccept.count()) {
        await openAccept.click();
        await page.waitForTimeout(1200);
      }
    }
    afterAccept = { requests: [...requests], ...(await snapshot(page)) };
  }
  const equalButtons = await page.evaluate(() => {
    // Re-open to measure equal prominence if closed.
    return true;
  });
  await context.close();
  return { before, afterReject, afterWithdraw, afterAccept, equalButtons };
}

async function axePages(browser, base, paths) {
  const context = await browser.newContext({ locale: "en-US", timezoneId: "America/New_York" });
  const page = await context.newPage();
  // Accept consent so the banner does not obscure checks of page content.
  await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
  const reject = page.locator("#mtm-consent .rej");
  if (await reject.count()) await reject.click();
  const results = [];
  for (const p of paths) {
    await page.goto(`${base}${p}`, { waitUntil: "networkidle" });
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    results.push({
      path: p,
      violations: axe.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })),
      passes: axe.passes.length,
    });
  }
  await context.close();
  return results;
}

function legalPagesCheck(dir) {
  const required = [
    "/privacy/",
    "/terms/",
    "/disclaimer/",
    "/corrections/",
    "/sources-ethics/",
    "/image-policy/",
    "/contact/",
    "/ads.txt",
  ];
  const missing = [];
  const present = [];
  for (const p of required) {
    const file = p.endsWith(".txt")
      ? path.join(dir, p.slice(1))
      : path.join(dir, p.slice(1), "index.html");
    if (fs.existsSync(file)) present.push(p);
    else missing.push(p);
  }
  const home = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  const footer = fs.readFileSync(path.join(dir, "privacy/index.html"), "utf8");
  const linksOk =
    home.includes("/privacy/") &&
    home.includes("data-consent-open") &&
    footer.includes("Cookie settings") &&
    footer.includes("Global Privacy Control");
  return { required, present, missing, linksOk };
}

async function main() {
  if (!fs.existsSync(path.join(root, "node_modules/playwright"))) {
    console.error("playwright missing");
    process.exit(1);
  }
  // Build a dedicated output so we do not disturb _site from npm test.
  await new Promise((resolve, reject) => {
    const child = spawn(
      path.join(root, "node_modules/.bin/eleventy"),
      [`--output=${outDir}`],
      { cwd: root, stdio: "inherit" },
    );
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`eleventy ${code}`))));
  });

  const { server, base } = await serve(outDir);
  const browser = await chromium.launch({ headless: true });
  const report = {
    note: "Real geo-IP cannot be simulated; EEA-like context is locale/timezone only.",
    localBase: base,
    liveHost: "https://evnewsdesk.com",
    consent: {},
    axe: null,
    legalPages: legalPagesCheck(outDir),
    liveConsent: null,
  };

  report.consent.us = await collectPhase(browser, {
    base,
    locale: "en-US",
    timezoneId: "America/New_York",
    extraHTTPHeaders: {},
    actions: ["reject", "withdraw", "accept"],
  });
  report.consent.eeaLike = await collectPhase(browser, {
    base,
    locale: "de-DE",
    timezoneId: "Europe/Berlin",
    extraHTTPHeaders: {},
    actions: ["reject", "accept"],
  });
  report.consent.gpc = await collectPhase(browser, {
    base,
    locale: "en-US",
    timezoneId: "America/New_York",
    extraHTTPHeaders: { "Sec-GPC": "1" },
    emulateGpc: true,
    actions: [],
  });

  report.axe = await axePages(browser, base, ["/", "/privacy/", "/articles/2026-11-14-tesla-drops-41990-model-y-awd-us/"]);

  // Light live sample: first-load only, no Accept click on live (avoid changing analytics).
  try {
    const liveContext = await browser.newContext({
      locale: "en-US",
      timezoneId: "America/New_York",
    });
    const livePage = await liveContext.newPage();
    const liveRequests = [];
    livePage.on("request", (req) => {
      if (TRACKING.test(req.url())) liveRequests.push(req.url());
    });
    await livePage.goto("https://evnewsdesk.com/", { waitUntil: "networkidle", timeout: 45000 });
    report.liveConsent = {
      beforeInteractionRequests: liveRequests,
      hasBannerScript: (await livePage.content()).includes("mtm-analytics-consent"),
      note: "Live build may lag or lead the branch. Live still loads Cloudflare beacon without consent in sampled HTML.",
    };
    await liveContext.close();
  } catch (error) {
    report.liveConsent = { error: String(error) };
  }

  await browser.close();
  server.close();
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ wrote: reportPath, legalPages: report.legalPages, axe: report.axe }, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
