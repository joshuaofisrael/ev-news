import { latestPostStamp } from "../lib/latest-stamp.js";

function deskPosts(data) {
  const name = data.desk?.name;
  return (data.collections?.posts || []).filter((post) => post.data?.category === name);
}

export default {
  eleventyComputed: {
    title(data) {
      return data.desk?.name || "Topic";
    },
    seoTitle(data) {
      return data.desk?.listTitle || data.desk?.name || "Topic";
    },
    summary(data) {
      return data.desk?.description || "";
    },
    // Older /category/ URLs duplicate the /topics/ hubs. Keep the files for
    // bookmarks, but point crawlers at the topic hub and leave them out of the sitemap.
    thin() {
      return true;
    },
    sitemapIgnore() {
      return true;
    },
    canonicalPath(data) {
      return data.desk?.slug ? `/topics/${data.desk.slug}/` : "";
    },
    updatedAt(data) {
      return latestPostStamp(deskPosts(data)) || "2026-10-27";
    },
  },
};
