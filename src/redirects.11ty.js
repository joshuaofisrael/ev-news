import { redirectLines } from "../lib/tag-index.js";

export default class {
  data() {
    return {
      permalink: "/_redirects",
      eleventyExcludeFromCollections: true,
      sitemapIgnore: true,
    };
  }

  render() {
    return `${redirectLines().join("\n")}\n`;
  }
}
