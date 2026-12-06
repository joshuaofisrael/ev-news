import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import slugify from "@sindresorhus/slugify";
import { coerceDate, formatDisplayDate, isFuturePublication } from "./dates.js";
import { isHoldReview, isReleasedFile } from "./legal-hold.js";

export const MIN_TAG_STORIES = 3;

const POSTS_DIR = path.resolve("src/content/posts");
const includeScheduled = process.env.ELEVENTY_ENV === "development";

const CATEGORY_SLUG = {
  Cars: "cars",
  Batteries: "batteries",
  Charging: "charging",
  Policy: "policy",
  "Industry/Business": "industry",
};

const CATEGORY_LABEL = {
  Cars: "cars",
  Batteries: "batteries",
  Charging: "charging",
  Policy: "policy",
  "Industry/Business": "industry",
};

let cache;

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function soften(value) {
  return String(value ?? "")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\s+-\s+/g, ", ")
    .replace(/\s+/g, " ")
    .trim();
}

function loadStories() {
  const stories = [];
  for (const name of fs.readdirSync(POSTS_DIR)) {
    if (!name.endsWith(".md")) continue;
    const filePath = path.join(POSTS_DIR, name);
    const parsed = matter(fs.readFileSync(filePath, "utf8"));
    const data = parsed.data;
    if (data.draft === true || data.sample === true) continue;
    if (!includeScheduled && isFuturePublication(data.publishAt)) continue;
    if (isHoldReview(data.status) && !isReleasedFile(filePath)) continue;
    const when = coerceDate(data.date);
    stories.push({
      slug: name.replace(/\.md$/, ""),
      title: soften(data.title),
      summary: soften(data.summary),
      category: data.category,
      iso: when ? when.toISOString().slice(0, 10) : "",
      displayDate: when ? formatDisplayDate(when) : "",
      tags: (data.tags || []).filter((tag) => typeof tag === "string" && tag.trim() && tag !== "post"),
    });
  }
  stories.sort((a, b) => b.iso.localeCompare(a.iso) || b.slug.localeCompare(a.slug));
  return stories;
}

function topicSlug(stories) {
  const counts = {};
  for (const story of stories) counts[story.category] = (counts[story.category] || 0) + 1;
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const top = ranked[0][1];
  const tied = ranked.filter((entry) => entry[1] === top).map((entry) => entry[0]);
  const chosen = tied.length === 1 ? tied[0] : stories.find((story) => tied.includes(story.category)).category;
  const slug = CATEGORY_SLUG[chosen];
  if (!slug) throw new Error(`No topic slug for category ${chosen}`);
  return slug;
}

function buildIndex() {
  const byTag = {};
  for (const story of loadStories()) {
    for (const tag of story.tags) {
      const key = tag.trim();
      if (!byTag[key]) byTag[key] = [];
      byTag[key].push(story);
    }
  }
  const tags = {};
  for (const [tag, stories] of Object.entries(byTag)) {
    const ordered = [...stories].sort((a, b) => b.iso.localeCompare(a.iso) || a.slug.localeCompare(b.slug));
    tags[tag] = {
      tag,
      stories: ordered,
      topic: topicSlug(ordered),
    };
  }
  return tags;
}

export function getTagIndex() {
  if (!cache) cache = buildIndex();
  return cache;
}

export function tagCounts() {
  const counts = {};
  for (const [tag, info] of Object.entries(getTagIndex())) counts[tag] = info.stories.length;
  return counts;
}

export function tagSummary(tag) {
  const text = `How EV News Desk has covered ${tag}: every published story with that tag, newest first.`;
  if (text.length <= 155) return text;
  const shorter = `EV News Desk stories tagged ${tag}, newest first.`;
  if (shorter.length <= 155) return shorter;
  return shorter.slice(0, 155);
}

function categoryPhrase(stories) {
  const labels = [...new Set(stories.map((story) => CATEGORY_LABEL[story.category] || story.category))];
  if (labels.length === 1) return `the ${labels[0]} desk`;
  if (labels.length === 2) return `the ${labels[0]} and ${labels[1]} desks`;
  return `the ${labels.slice(0, -1).join(", ")} and ${labels.at(-1)} desks`;
}

export function tagEssayHtml(tag) {
  const info = getTagIndex()[tag];
  if (!info) return "";
  const { stories, topic } = info;
  const newest = stories[0];
  const oldest = stories[stories.length - 1];
  const shown = stories.slice(0, 6);
  const rest = stories.slice(6);
  const storyParas = shown
    .map((story) => {
      return `<p>On ${esc(story.displayDate)}, <a href="/articles/${esc(story.slug)}/">${esc(story.title)}</a>. ${esc(story.summary)}</p>`;
    })
    .join("\n");
  const restHtml = rest.length
    ? `<p>Other stories with this tag include ${rest
        .map((story) => `<a href="/articles/${esc(story.slug)}/">${esc(story.title)}</a>`)
        .join(", ")}.</p>`
    : "";
  return `<p>${esc(tag)} is on ${stories.length} published stories, from ${esc(oldest.displayDate)} through ${esc(newest.displayDate)}, filed on ${esc(categoryPhrase(stories))}. This page is that tag file. It does not add facts beyond those stories. Each summary below is the desk's own summary. The sources sit on the article.</p>
${storyParas}
${restHtml}
<p>The list under this note is every story with the tag, newest first. Open a story before repeating a figure. The broader file is the <a href="/topics/${esc(topic)}/">${esc(topic)} desk</a>. Tags with only one or two stories are not given a separate page. Those addresses redirect to the desk the stories belong to, so a single article is not copied onto a thin URL.</p>`;
}

export function tagPages() {
  const pages = {};
  for (const [tag, info] of Object.entries(getTagIndex())) {
    if (info.stories.length < MIN_TAG_STORIES) continue;
    pages[tag] = { html: tagEssayHtml(tag), summary: tagSummary(tag) };
  }
  return pages;
}

export function redirectLines() {
  const lines = [
    "# Thin tag pages are merged into the desk that holds their stories.",
  ];
  const tags = Object.keys(getTagIndex()).sort((a, b) => a.localeCompare(b, "en"));
  for (const tag of tags) {
    const info = getTagIndex()[tag];
    if (info.stories.length >= MIN_TAG_STORIES) continue;
    const slug = slugify(tag, { decamelize: false });
    lines.push(`/tags/${slug}/ /topics/${info.topic}/ 301`);
  }
  return lines;
}
