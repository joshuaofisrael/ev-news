import { tagSummary } from "../lib/tag-index.js";

// Tag pages are built only for tags with at least three published stories.
// Narrower tags redirect to the desk hub. Every tag page that exists is indexable.
export default {
  eleventyComputed: {
    title(data) {
      return data.tag || "Tag";
    },
    summary(data) {
      return data.tag ? tagSummary(data.tag) : "";
    },
  },
};
