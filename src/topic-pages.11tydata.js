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
      return data.desk?.seoTitle || data.desk?.name || "Topic";
    },
    summary(data) {
      return data.desk?.hubIntro || "";
    },
    updatedAt(data) {
      return latestPostStamp(deskPosts(data)) || "2026-10-27";
    },
  },
};
