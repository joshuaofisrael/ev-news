import { latestPostStamp } from "../lib/latest-stamp.js";

export default {
  eleventyComputed: {
    updatedAt(data) {
      return latestPostStamp(data.collections?.publishedPosts) || data.updatedAt;
    },
  },
};
