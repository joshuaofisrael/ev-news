# Newsroom dashboard backup

This folder keeps the newsroom dashboard template as it was on 6 December 2026, while that page was still indexable.

The live page remains at src/dashboard.njk. On 6 December 2026 it was marked noindex because the page only repeats published story titles and summaries. It is a newsroom tool, not a separate article. The file was not deleted.

Eleventy does not build this folder. It sits outside src. Do not copy this template back into src while the live page is still there, or the site will have two pages with the same address.
