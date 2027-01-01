import { coerceDate } from "./dates.js";

export const VERIFICATION_STATUSES = new Set(["announced", "reported", "confirmed"]);

export const VERIFICATION_LABELS = {
  announced: "Announced",
  reported: "Reported",
  confirmed: "Confirmed",
};

export const SOURCE_KINDS = new Set(["primary", "secondary"]);

const MONEY =
  /\$\s?\d|€\s?\d|£\s?\d|\d[\d,]*\s*(?:yuan|yen|usd|eur|gbp)\b/i;
const PRICE_WORDS =
  /\b(msrp|sticker price|list price|starting (?:at|price)|base price|pricing|purchase price)\b/i;
const INCENTIVE_WORDS =
  /\b(?:purchase|buyer|consumer|ev|nev|vehicle)\s+(?:incentive|subsidy|rebate|tax credit)s?\b|\b(?:incentive|subsidy|rebate|tax credit)s?\s+of\b|\b(?:new|updated|offers?|adds?|cuts?|ends?)\s+(?:an?\s+)?(?:incentive|subsidy|rebate|tax credit)s?\b/i;
const RANGE_FIGURE =
  /\b(?:epa|wltp|cltc)\s+range\b|\brange of \d|\d[\d,]*(?:\.\d+)?\s*(?:km|miles?|mi)\b/i;

export function hasPriceRangeOrIncentiveClaim(data = {}, body = "") {
  const blob = [data.title, data.summary, data.description, body].filter(Boolean).join("\n");
  // Negations like "no price or incentive figure" are not claims.
  const cleaned = blob.replace(/\bno\s+(?:[^.\n]{0,40}\s)?(?:price|incentive|subsidy|rebate|tax credit|range)\b/gi, " ");
  return (
    MONEY.test(cleaned) ||
    PRICE_WORDS.test(cleaned) ||
    INCENTIVE_WORDS.test(cleaned) ||
    RANGE_FIGURE.test(cleaned)
  );
}

const GUARANTEE_PATTERN =
  /\b(guarantees?|guaranteed|assured outcome|will definitely|will certainly|no risk)\b/i;

export function hasAbsoluteGuaranteeLanguage(data = {}, body = "") {
  const blob = [data.title, data.summary, data.description, body].filter(Boolean).join("\n");
  return GUARANTEE_PATTERN.test(blob);
}

export function normalizeVerification(value) {
  const status = String(value ?? "")
    .trim()
    .toLowerCase();
  return VERIFICATION_STATUSES.has(status) ? status : "";
}

export function verificationLabel(value) {
  const status = normalizeVerification(value);
  return status ? VERIFICATION_LABELS[status] : "";
}

export function sourceAgeDays(articleDate, sourceDate) {
  const article = coerceDate(articleDate);
  const source = coerceDate(sourceDate);
  if (!article || !source) return null;
  const ms = article.getTime() - source.getTime();
  return Math.round(ms / 86400000);
}

export function formatSourceAge(days) {
  if (days === null || days === undefined || Number.isNaN(days)) return "";
  if (days === 0) return "same day as this article";
  if (days === 1) return "1 day before this article";
  if (days > 1) return `${days} days before this article`;
  if (days === -1) return "1 day after this article";
  return `${Math.abs(days)} days after this article`;
}

export function looksPrimarySourceUrl(url) {
  const value = String(url ?? "")
    .trim()
    .toLowerCase();
  if (!/^https?:\/\//.test(value)) return false;
  let host = "";
  try {
    host = new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return false;
  }
  if (host.endsWith(".gov") || host.endsWith(".gov.cn") || host.endsWith(".go.jp")) return true;
  if (host === "sec.gov" || host.endsWith(".sec.gov")) return true;
  const primaryHints = [
    "tesla.com",
    "byd.com",
    "volkswagen.com",
    "vw.com",
    "ford.com",
    "gm.com",
    "rivian.com",
    "toyota.com",
    "stellantis.com",
    "waymo.com",
    "bmw.com",
    "hyundai.com",
    "volvo.com",
    "nissan.com",
    "porsche.com",
    "audi.com",
    "epa.gov",
    "nhtsa.gov",
    "energy.gov",
    "catl.com",
    "zeekr.com",
    "polestar.com",
    "ionity.eu",
    "electrifyamerica.com",
  ];
  return primaryHints.some((hint) => host === hint || host.endsWith(`.${hint}`));
}
