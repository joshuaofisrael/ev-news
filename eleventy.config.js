import fs from "node:fs";
import site from "./src/_data/site.js";
import { coerceDate, formatDisplayDate, isFreshNews, isFuturePublication, toIso, toRfc822 } from "./lib/dates.js";
import { freshNewsPosts, renderNewsSitemap } from "./lib/news-sitemap.js";
import { absoluteUrl, pathPrefixFromSiteUrl, prefixRootUrls } from "./lib/site-url.js";
import { buildCrumbs, renderBreadcrumbNav, renderJsonLd } from "./lib/structured-data.js";
import { figureCaption, imageFilesReady, insertBodyImages } from "./lib/article-images.js";
import { formatSourceAge, sourceAgeDays, verificationLabel } from "./lib/accuracy.js";
import { insertFollowOn, selectFollowOn } from "./lib/follow-on.js";
import { heroThumbReady, heroThumbSrc } from "./lib/thumbnails.js";
import { metaDescription } from "./lib/meta-description.js";
import { presentDashboard, validateDashboard } from "./lib/dashboard.js";
import { formatValidationErrors, validatePostsDir } from "./lib/validate-posts.js";
import { formatHoldReport, isHoldReview, isReleasedFile, reviewDirectory } from "./lib/legal-hold.js";
import dashboard from "./src/_data/dashboard.js";

const pathPrefix = pathPrefixFromSiteUrl(site.url);
const includeDrafts = process.env.ELEVENTY_ENV === "development";


function publishMs(post) {
  // Prefer publishAt, then frontmatter date, then Eleventy's page date.
  // Date-only values stay midnight UTC so same-day posts are not treated as future.
  const raw = post?.data?.publishAt || post?.data?.date || post?.date;
  const when = coerceDate(raw);
  return when ? when.getTime() : 0;
}

function byNewestPublish(a, b) {
  const delta = publishMs(b) - publishMs(a);
  if (delta) return delta;
  return String(b.page?.inputPath || b.inputPath || "").localeCompare(
    String(a.page?.inputPath || a.inputPath || ""),
  );
}


function withheldPost(post) {
  if (!isHoldReview(post?.data?.status)) return false;
  const input = post?.page?.inputPath;
  if (!input) return true;
  return !isReleasedFile(input);
}

function scheduledLater(post) {
  if (includeDrafts) return false;
  return isFuturePublication(post?.data?.publishAt);
}

function pageContext(bound) {
  const data = bound?.ctx ?? bound ?? {};
  return { ...data, page: bound?.page || data.page };
}

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("src/assets", {
    filter: (filePath) => !/[\\/]fixture-[^\\/]+\.(webp|avif)$/.test(filePath),
  });
  eleventyConfig.addPassthroughCopy({ CNAME: "CNAME" });
  eleventyConfig.addWatchTarget("src/assets");

  eleventyConfig.addFilter("displayDate", formatDisplayDate);
  eleventyConfig.addFilter("isoDate", toIso);
  eleventyConfig.addFilter("rfc822", toRfc822);
  eleventyConfig.addFilter("verificationLabel", verificationLabel);
  eleventyConfig.addFilter("sourceAgeDays", (articleDate, sourceDate) => sourceAgeDays(articleDate, sourceDate));
  eleventyConfig.addFilter("formatSourceAge", formatSourceAge);
  eleventyConfig.addFilter("isFreshNews", (value) => isFreshNews(value));
  eleventyConfig.addFilter("freshNewsPosts", (posts) => freshNewsPosts(posts));
  eleventyConfig.addShortcode("newsSitemap", function (posts) {
    return renderNewsSitemap({ posts, site });
  });
  eleventyConfig.addFilter("absoluteUrl", (pageUrl) => absoluteUrl(site.url, pageUrl || "/"));
  eleventyConfig.addFilter("limit", (items, count) => (items || []).slice(0, count));
  eleventyConfig.addFilter("holdApproved", (inputPath) => Boolean(inputPath) && isReleasedFile(String(inputPath)));
  eleventyConfig.addFilter("whereCategory", (posts, name) =>
    (posts || []).filter((post) => post.data.category === name && !scheduledLater(post) && !withheldPost(post)),
  );
  eleventyConfig.addFilter("followOnReads", (posts, currentUrl, limit = 4) =>
    selectFollowOn(posts, currentUrl, limit),
  );
  eleventyConfig.addFilter("insertFollowOn", (html, block) => insertFollowOn(html, block));
  eleventyConfig.addFilter("relatedStories", (posts, category, currentUrl, limit = 5) =>
    (posts || [])
      .filter((post) => post.data.category === category)
      .filter((post) => post.data.draft !== true && post.data.sample !== true)
      .filter((post) => !scheduledLater(post))
      .filter((post) => !withheldPost(post))
      .filter((post) => post.url && post.url !== currentUrl)
      .sort(byNewestPublish)
      .slice(0, Number(limit) || 5),
  );
  eleventyConfig.addFilter("whereTag", (posts, tag) =>
    (posts || []).filter(
      (post) => (post.data.tags || []).includes(tag) && !scheduledLater(post) && !withheldPost(post),
    ),
  );
  eleventyConfig.addFilter("categorySlug", (name) => {
    const desk = site.categories.find((category) => category.name === name);
    return desk?.slug || "";
  });
  eleventyConfig.addFilter("insertBodyImages", (html, images) =>
    insertBodyImages(html, images, pathPrefix),
  );
  eleventyConfig.addFilter("imageFilesReady", imageFilesReady);
  eleventyConfig.addFilter("figureCaption", figureCaption);
  eleventyConfig.addFilter("heroThumbReady", heroThumbReady);
  eleventyConfig.addFilter("heroThumbSrc", heroThumbSrc);
  eleventyConfig.addFilter("safeHttpUrl", (value) => {
    const url = String(value ?? "").trim();
    return /^https?:\/\/\S+$/i.test(url) ? url : "";
  });
  eleventyConfig.addFilter("isPlaceholderEmail", (email) => {
    const value = String(email ?? "").toLowerCase();
    return value.endsWith("@example.com") || value.endsWith("@example.org");
  });
  eleventyConfig.addFilter("pageTitle", function (title) {
    const pageUrl = this.page?.url || "/";
    if (pageUrl === pathPrefix) return `${site.name} — ${site.tagline}`;
    return `${title || site.name} — ${site.name}`;
  });
  eleventyConfig.addFilter("metaDescription", (summary) => metaDescription(summary, site.description));
  eleventyConfig.addFilter("presentDashboard", (data) => presentDashboard(data));
  eleventyConfig.addFilter("newsroomPosts", (posts) =>
    (posts || [])
      .filter((post) => post.data.draft !== true && post.data.sample !== true)
      .filter((post) => !scheduledLater(post))
      .filter((post) => !withheldPost(post))
      .sort(byNewestPublish),
  );
  eleventyConfig.addFilter("byUpdated", (posts) =>
    [...(posts || [])].sort((a, b) => {
      const stamp = (post) => toIso(post.data.updatedAt || post.date);
      const delta = stamp(b).localeCompare(stamp(a));
      if (delta) return delta;
      const dated = new Date(b.date) - new Date(a.date);
      if (dated) return dated;
      return String(b.page?.inputPath || "").localeCompare(String(a.page?.inputPath || ""));
    }),
  );

  eleventyConfig.addShortcode("structuredData", function () {
    return renderJsonLd(pageContext(this), site);
  });
  eleventyConfig.addShortcode("breadcrumbNav", function () {
    return renderBreadcrumbNav(buildCrumbs(pageContext(this), site));
  });

  eleventyConfig.addCollection("posts", (api) =>
    api
      .getFilteredByGlob("src/content/posts/**/*.md")
      .filter((post) => includeDrafts || post.data.draft !== true)
      .filter((post) => !scheduledLater(post))
      .filter((post) => !withheldPost(post))
      .sort(byNewestPublish),
  );
  eleventyConfig.addCollection("publishedPosts", (api) =>
    api
      .getFilteredByGlob("src/content/posts/**/*.md")
      .filter((post) => post.data.draft !== true)
      .filter((post) => !scheduledLater(post))
      .filter((post) => !withheldPost(post))
      .sort(byNewestPublish),
  );
  eleventyConfig.addCollection("publicTagList", (api) => {
    const tags = new Set();
    for (const post of api.getFilteredByGlob("src/content/posts/**/*.md")) {
      if (post.data.draft === true || scheduledLater(post) || withheldPost(post)) continue;
      for (const tag of post.data.tags || []) {
        if (typeof tag === "string" && tag.trim() && tag !== "post") tags.add(tag.trim());
      }
    }
    return [...tags].sort((a, b) => a.localeCompare(b, "en"));
  });

  eleventyConfig.addTransform("prefix-root-urls", (content, outputPath) => {
    if (!outputPath || !outputPath.endsWith(".html")) return content;
    return prefixRootUrls(content, pathPrefix);
  });

  eleventyConfig.on("eleventy.before", () => {
    const expectedHost = new URL(site.url).hostname;
    const cname = fs.readFileSync("CNAME", "utf8").trim();
    if (cname !== expectedHost) {
      throw new Error(`CNAME must contain ${expectedHost} so it matches site.url. Found: ${cname}`);
    }
    const dir = process.env.POSTS_DIR || "src/content/posts";
    const result = validatePostsDir(dir);
    if (!result.ok) {
      throw new Error(`Published articles failed the sources check:\n${formatValidationErrors(result)}`);
    }
    for (const warning of result.warnings) console.warn(`Source check warning: ${warning}`);
    const hold = reviewDirectory(dir);
    if (!hold.ok) {
      throw new Error(
        `Legal hold check failed. A flagged article needs status HOLD_REVIEW, a matching slug and sha256 in content-review/approvals.json, or a moderate clearance for a moderate hold in content-review/moderate-clearances.json.\n${formatHoldReport(hold)}`,
      );
    }
    if (hold.held.length) {
      console.log(
        `Legal hold excluded ${hold.held.length} article(s): ${hold.held.map((article) => article.slug).join(", ")}`,
      );
    }
    const dashboardCheck = validateDashboard(dashboard);
    if (!dashboardCheck.ok) {
      throw new Error(
        `Dashboard figures failed the source check:\n${dashboardCheck.errors.map((error) => `- ${error}`).join("\n")}`,
      );
    }
  });

  return {
    pathPrefix,
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
    templateFormats: ["md", "njk", "html", "11ty.js"],
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
    },
  };
}
