import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import site from "../src/_data/site.js";
import legalGate from "../src/_data/legalGate.js";
import {
  SOURCE_KINDS,
  VERIFICATION_STATUSES,
  hasAbsoluteGuaranteeLanguage,
  hasPriceRangeOrIncentiveClaim,
  looksPrimarySourceUrl,
  normalizeVerification,
} from "./accuracy.js";
import { coerceDate } from "./dates.js";
import { isHoldReview } from "./legal-hold.js";
import { AI_CAPTION } from "./article-images.js";

const REQUIRED_SOURCE_FIELDS = ["title", "url", "publisher", "date"];
const IMAGE_LICENSES = new Set(["Original", "CC0", "CC-BY", "CC-BY-SA", "Fair use"]);
const STOCK_HOST = /shutterstock|gettyimages|istockphoto|adobestock|depositphotos|alamy|dreamstime/i;
const PIECE_LABELS = new Set(["opinion", "analysis", "speculation"]);
const DISCLAIMERS = new Set(["health", "legal", "financial"]);
const DRAWN_ALT = /\b(illustration|cartoon|anime|vector|drawing)\b/i;
const IMAGE_DIR = "src/assets/images";
const LOGO_ALT = /\b(logo|trademark|wordmark|brand mark|badge with)\b/i;

export function isDraft(value) {
  return value === true || value === "true" || value === "yes";
}

export function validateSourceList(sources) {
  const messages = [];
  if (!Array.isArray(sources) || sources.length === 0) {
    messages.push(
      "sources must be a non-empty list. Each entry needs title, url, publisher, and date.",
    );
    return messages;
  }

  sources.forEach((source, index) => {
    const label = `sources[${index}]`;
    if (!source || typeof source !== "object" || Array.isArray(source)) {
      messages.push(`${label} must be an object with title, url, publisher, and date.`);
      return;
    }
    for (const field of REQUIRED_SOURCE_FIELDS) {
      const value = source[field];
      if (value === undefined || value === null || String(value).trim() === "") {
        messages.push(`${label}.${field} is required.`);
      }
    }
    if (source.url && !/^https?:\/\/\S+$/i.test(String(source.url).trim())) {
      messages.push(`${label}.url must be an absolute http or https URL.`);
    }
    if (
      source.date !== undefined &&
      source.date !== null &&
      String(source.date).trim() !== "" &&
      !coerceDate(source.date)
    ) {
      messages.push(`${label}.date must be a valid date (YYYY-MM-DD).`);
    }
    if (source.kind !== undefined && source.kind !== null && String(source.kind).trim() !== "") {
      const kind = String(source.kind).trim().toLowerCase();
      if (!SOURCE_KINDS.has(kind)) {
        messages.push(`${label}.kind must be primary or secondary when set.`);
      }
    }
  });

  return messages;
}

export function validatePublishedPost(data) {
  const messages = [];
  if (!data || typeof data !== "object") return ["Front matter is missing."];

  for (const field of ["title", "date", "category", "summary"]) {
    const value = data[field];
    if (value === undefined || value === null || String(value).trim() === "") {
      messages.push(`${field} is required before a story can be published.`);
    }
  }
  if (data.date && !coerceDate(data.date)) {
    messages.push("date must be a valid date (YYYY-MM-DD).");
  }
  if (
    data.publishAt !== undefined &&
    data.publishAt !== null &&
    String(data.publishAt).trim() !== "" &&
    !coerceDate(data.publishAt)
  ) {
    messages.push("publishAt must be a valid timestamp when set.");
  }

  const allowed = site.categories.map((category) => category.name);
  if (data.category && !allowed.includes(data.category)) {
    messages.push(`category must be one of: ${allowed.join(", ")}.`);
  }

  messages.push(...validateSourceList(data.sources));
  messages.push(...validateEditorial(data));
  messages.push(...validateAccuracyControls(data, data.__body || ""));
  messages.push(...validateArticleImages(data));
  messages.push(...validateImageCredit(data));

  if (data.tags !== undefined && data.tags !== null) {
    if (!Array.isArray(data.tags) || data.tags.some((tag) => typeof tag !== "string" || !tag.trim())) {
      messages.push("tags must be a list of strings when present.");
    }
  }

  return messages;
}

function validateEditorial(data) {
  const messages = [];
  if (data.updatedAt === undefined || data.updatedAt === null || String(data.updatedAt).trim() === "") {
    messages.push("updatedAt is required so the article can show Last updated and dateModified.");
  } else if (!coerceDate(data.updatedAt)) {
    messages.push("updatedAt must be a valid date (YYYY-MM-DD).");
  }

  if (data.opinion !== undefined && data.opinion !== null && typeof data.opinion !== "boolean") {
    messages.push("opinion must be true or false when set.");
  }
  const label = String(data.label ?? "").trim();
  if (label && !PIECE_LABELS.has(label)) {
    messages.push("label must be opinion, analysis, or speculation.");
  }
  const disclaimer = String(data.disclaimer ?? "").trim();
  if (disclaimer && !DISCLAIMERS.has(disclaimer)) {
    messages.push("disclaimer must be health, legal, or financial.");
  }
  return messages;
}

export function validateAccuracyControls(data, body = "") {
  const messages = [];
  const verification = normalizeVerification(data?.verification);
  if (legalGate.requireVerificationStatus) {
    if (!verification) {
      messages.push(
        "verification is required and must be announced, reported, or confirmed (company statement vs secondary report vs independently confirmed).",
      );
    }
  } else if (data?.verification !== undefined && data?.verification !== null && String(data.verification).trim() !== "") {
    if (!VERIFICATION_STATUSES.has(String(data.verification).trim().toLowerCase())) {
      messages.push("verification must be announced, reported, or confirmed when set.");
    }
  }

  if (verification === "confirmed") {
    const sources = Array.isArray(data?.sources) ? data.sources : [];
    const hasPrimary = sources.some((source) => {
      const kind = String(source?.kind ?? "")
        .trim()
        .toLowerCase();
      return kind === "primary" || looksPrimarySourceUrl(source?.url);
    });
    if (!hasPrimary) {
      messages.push(
        "verification: confirmed needs at least one primary official source URL (or sources[].kind: primary). Do not mark secondary coverage as confirmed.",
      );
    }
  }

  if (hasAbsoluteGuaranteeLanguage(data, body)) {
    messages.push(
      "Remove absolute guarantee language (guarantee/assured/will definitely). Price, range, and incentive figures are not promises.",
    );
  }

  if (legalGate.requireFinancialDisclaimerForClaims && hasPriceRangeOrIncentiveClaim(data, body)) {
    if (String(data?.disclaimer ?? "").trim() !== "financial") {
      messages.push(
        "disclaimer: financial is required when the story states a price, range, or incentive figure. Confirm the figure with the cited official source; do not guarantee it.",
      );
    }
  }

  return messages;
}

function validateRasterFile(src, label) {
  const messages = [];
  const name = String(src ?? "").trim();
  if (!/^[a-z0-9-]+$/.test(name)) {
    messages.push(`${label}.src must be a local basename, not an external URL.`);
    return messages;
  }
  for (const ext of ["webp", "avif"]) {
    const file = path.join(IMAGE_DIR, `${name}.${ext}`);
    if (!fs.existsSync(file)) messages.push(`missing ${file}.`);
  }
  return messages;
}

function validateAlt(alt, label) {
  const text = String(alt ?? "").trim();
  if (!text) return [`${label} is required.`];
  if (text.length < 20 || !text.includes(" ")) {
    return [`${label} must describe the picture in a meaningful full phrase.`];
  }
  if (text === AI_CAPTION) {
    return [`${label} must describe the picture. The AI disclosure is on the disclaimer page, not in the alt text.`];
  }
  if (DRAWN_ALT.test(text)) {
    return [`${label} must describe a photoreal photograph of the subject, not an illustration or drawing.`];
  }
  if (LOGO_ALT.test(text)) {
    return [`${label} must not describe an automaker logo, trademark, wordmark, or brand badge.`];
  }
  return [];
}

function validateDimensions(entry, label) {
  const width = Number(entry?.width);
  const height = Number(entry?.height);
  if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
    return [`${label}.width and ${label}.height must be positive integers.`];
  }
  return [];
}

function validateAiImageMeta(entry, field) {
  const messages = [];
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    messages.push(`${field} must be an object with src, alt, width, and height.`);
    return messages;
  }
  const src = String(entry.src ?? "").trim();
  if (!/^[a-z0-9-]+$/.test(src)) {
    messages.push(`${field}.src must be a local basename, not an external URL.`);
  }
  messages.push(...validateAlt(entry.alt, `${field}.alt`));
  const width = Number(entry.width);
  const height = Number(entry.height);
  if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
    messages.push(`${field}.width and ${field}.height must be positive integers.`);
  }
  return messages;
}

export function validateArticleImages(data) {
  const messages = [];
  const hero = data?.hero;
  if (!hero || typeof hero !== "object" || Array.isArray(hero)) {
    messages.push("hero is required, with src, alt, width, and height.");
  } else {
    messages.push(...validateRasterFile(hero.src, "hero"));
    messages.push(...validateAlt(hero.alt, "hero.alt"));
    messages.push(...validateDimensions(hero, "hero"));
  }

  const images = data?.images;
  if (!Array.isArray(images) || images.length < 2) {
    messages.push("images must list at least two body images, each with src and alt.");
    return messages;
  }
  images.forEach((image, index) => {
    const label = `images[${index}]`;
    if (!image || typeof image !== "object" || Array.isArray(image)) {
      messages.push(`${label} must be an object with src and alt.`);
      return;
    }
    messages.push(...validateRasterFile(image.src, label));
    messages.push(...validateAlt(image.alt, `${label}.alt`));
    messages.push(...validateDimensions(image, label));
    const after = image.after ?? image.afterParagraph;
    if (after !== undefined && after !== null && String(after).trim() !== "") {
      const value = Number(after);
      if (!Number.isInteger(value) || value < 1) {
        messages.push(`${label}.after must be a paragraph number starting at 1.`);
      }
    }
  });
  return messages;
}

export function validateImageCredit(data) {
  const image = String(data?.image ?? "").trim();
  if (!image) return [];
  const messages = [];
  if (!/^[a-z0-9-]+$/.test(image)) {
    messages.push("image must be a local basename such as cars, not an external URL.");
  } else {
    for (const ext of ["webp", "avif"]) {
      const file = path.join(IMAGE_DIR, `${image}.${ext}`);
      if (!fs.existsSync(file)) messages.push(`missing ${file}.`);
    }
  }
  for (const field of ["imageAlt", "imageCaption", "imageCredit", "imageLicense"]) {
    const value = data[field];
    if (value === undefined || value === null || String(value).trim() === "") {
      messages.push(`${field} is required when image is set.`);
    }
  }
  const license = String(data.imageLicense ?? "").trim();
  if (license && !IMAGE_LICENSES.has(license)) {
    messages.push("imageLicense must be Original, CC0, CC-BY, CC-BY-SA, or Fair use.");
  }
  const width = Number(data.imageWidth);
  const height = Number(data.imageHeight);
  if (!Number.isInteger(width) || width < 1 || !Number.isInteger(height) || height < 1) {
    messages.push("imageWidth and imageHeight must be positive integers.");
  }
  const source = String(data.imageSource ?? "").trim();
  if (license !== "Original" && !/^https?:\/\/\S+$/i.test(source)) {
    messages.push("imageSource must be an absolute http or https URL unless the licence is Original.");
  } else if (source && !/^https?:\/\/\S+$/i.test(source)) {
    messages.push("imageSource must be an absolute http or https URL.");
  }
  if (STOCK_HOST.test(source)) {
    messages.push("imageSource must not be a stock-agency URL.");
  }
  if (license === "Fair use" && !(width <= 640 && height <= 480)) {
    messages.push("Fair use images must stay small: imageWidth <= 640 and imageHeight <= 480.");
  }
  return messages;
}

export function validateImages(data) {
  const messages = [];
  if (!data || typeof data !== "object") return messages;
  if (data.hero !== undefined && data.hero !== null) {
    messages.push(...validateAiImageMeta(data.hero, "hero"));
  }
  if (data.images !== undefined && data.images !== null) {
    if (!Array.isArray(data.images)) {
      messages.push("images must be a list of AI-generated pictures.");
    } else {
      data.images.forEach((entry, index) => {
        messages.push(...validateAiImageMeta(entry, `images[${index}]`));
      });
    }
  }

  const image = String(data.image ?? "").trim();
  if (!image) return messages;
  if (!/^[a-z0-9-]+$/.test(image)) {
    messages.push("image must be a local basename, not an external URL.");
  }
  messages.push(...validateAlt(data.imageAlt, "imageAlt"));
  for (const field of ["imageCaption", "imageCredit"]) {
    const value = data[field];
    if (value === undefined || value === null || String(value).trim() === "") {
      messages.push(`${field} is required when image is set.`);
    }
  }
  if (String(data.imageLicense ?? "").trim() !== "Fair use") {
    messages.push("imageLicense must be Fair use for a third-party press image.");
  }
  const width = Number(data.imageWidth);
  const height = Number(data.imageHeight);
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    width > 640 ||
    height > 480
  ) {
    messages.push("A fair-use press image must stay small: imageWidth <= 640 and imageHeight <= 480.");
  }
  const source = String(data.imageSource ?? "").trim();
  if (!/^https?:\/\/\S+$/i.test(source)) {
    messages.push("imageSource must be an absolute http or https URL for a press image.");
  } else if (STOCK_HOST.test(source)) {
    messages.push("imageSource must not be a stock-agency URL.");
  }
  return messages;
}

export function inlineCitationWarning(body) {
  if (!/\]\(\s*https?:\/\//i.test(body || "")) {
    return "No inline http(s) citation link found in the body. Link the phrase you are citing. See the README section “Inline citations”.";
  }
  return null;
}

export function validatePostsDir(dir) {
  const errors = [];
  const warnings = [];
  if (!fs.existsSync(dir)) {
    return {
      ok: false,
      errors: [{ file: dir, messages: ["Posts directory does not exist."] }],
      warnings,
    };
  }

  const files = fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".md") && !name.startsWith("_"))
    .sort();

  for (const name of files) {
    const file = path.join(dir, name);
    let parsed;
    try {
      parsed = matter(fs.readFileSync(file, "utf8"));
    } catch (error) {
      errors.push({ file, messages: [`Could not parse front matter: ${error.message}`] });
      continue;
    }

    if (parsed.data.sample === true && !isDraft(parsed.data.draft)) {
      errors.push({
        file,
        messages: [
          "This is a sample post and must stay unpublished (draft: true). Create a new Markdown file for a real story.",
        ],
      });
      continue;
    }
    if (isDraft(parsed.data.draft)) continue;
    // Held copy stays out of the public site until unlocked; do not rewrite it to pass new gates.
    if (isHoldReview(parsed.data.status)) continue;

    const messages = validatePublishedPost({ ...parsed.data, __body: parsed.content });
    if (messages.length) {
      errors.push({ file, messages });
      continue;
    }
    const warning = inlineCitationWarning(parsed.content);
    if (warning) warnings.push(`${file}: ${warning}`);
  }

  return { ok: errors.length === 0, errors, warnings };
}

export function formatValidationErrors(result) {
  return result.errors
    .map((entry) => `${entry.file}\n  - ${entry.messages.join("\n  - ")}`)
    .join("\n");
}
