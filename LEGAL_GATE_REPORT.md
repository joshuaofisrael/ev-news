# Legal gate report — evnewsdesk.com (2027-01)

Conservative remediation for Joshua Israel Ventures LLC. This is not a claim of zero risk or legal compliance. Live Cloudflare Pages content can lead the repo; Dec 24–31 2026 articles sampled on the live host are **live-only** and must be ported with these controls.

## Overlapping open PRs

| PR | Branch | Relevance |
| --- | --- | --- |
| [#80](https://github.com/joshuaofisrael/ev-news/pull/80) | `cursor/ga4-consent-mode-v2-f85f` | Overlaps consent. That PR loads `gtag.js` on every visit (advanced Consent Mode). This gate keeps the more conservative path: no GA4/CF beacon fetch until Accept; GPC = reject; `page_location` stripped. Do not merge #80 on top of this without reconciling. |
| [#78](https://github.com/joshuaofisrael/ev-news/pull/78) | `cursor/adsense-content-quality-0f75` | Content-quality / AdSense readiness; adjacent to claims accuracy. |
| #79, #81, #82, #83 | various | No material overlap with this accuracy/IP/consent gate. |
| remote `cursor/legal-hold-gate-1c0d` | (no open PR in sample) | Prior legal-hold work already on `main`. |

## Issue table

| domain | exact URL | observed issue | priority | current evidence | fix made | test results | unresolved / owner |
| --- | --- | --- | --- | --- | --- | --- | --- |
| evnewsdesk.com | Template `/articles/*/` | No `announced` / `reported` / `confirmed` control; live Dec sample leans on secondary/X sources while headlines can read as settled fact | P0 | 20 live articles (2026-12-24…12-31): mostly CnEVPost/CarNewsChina/X; only Waymo PA story linked a `.gov` primary among that set | Required `verification` front matter; article badge; sources-ethics section; confirmed needs primary URL/`kind: primary`; backfilled repo posts | `npm test` pass; built pages show verification label | Live Dec articles still lack labels until ported — **Joshua** / newsroom |
| evnewsdesk.com | Price/range/incentive stories e.g. live `/articles/2026-12-29-byd-denza-z-launches-china-539900-yuan-below-presale-price/`, repo `/articles/2026-11-14-tesla-drops-41990-model-y-awd-us/` | Money/range/incentive figures without financial notice or manufacturer/gov primary link | P0 | Live Denza Z: 539,900 yuan from CnEVPost/X only; repo Model Y: Electrek/NotATeslaApp/TeslaNorth, no tesla.com | `disclaimer: financial` required when claim detector matches; stronger disclaimer copy (no guarantees); source `kind` + age display | Claim validator unit tests; article disclaimer present on Model Y build | Official manufacturer/gov links for live price stories still missing — **Joshua**; counsel if guarantees disputed |
| evnewsdesk.com | AI figures sitewide | Disclaimer/Sources & Ethics promised an on-image “AI-generated” label; #52 removed the corner label and left only “Source” → `/image-policy/` | P0 | Live and prior repo HTML: `ai-frame` without `span.ai-label`; CSS `.ai-label` unused; `test/article-images.test.js` asserted label absence | Restored `AI_LABEL_HTML` on body figures and hero; image-policy text updated | Unit test expects `ai-label`; axe on sample article: 0 violations | Visual QA on live after deploy — **Joshua** |
| evnewsdesk.com | Automaker logos / photos | Risk of logo/trademark depiction in AI or press art | P0 | Provenance prompts say unbranded/no logos; live alts say “Unbadged…”; no third-party `imageLicense` press slots in repo posts | Alt validator rejects logo/trademark/wordmark wording; license-manifest.csv for 184 assets; image-policy forbids automaker logos | Manifest generated; no press-photo slots found | Human review that AI outputs never include logos — **Joshua**; counsel for trademark |
| evnewsdesk.com | `/` consent / analytics | Live first load fetched `gtag.js`, GA collect, and Cloudflare beacon before any click (sampled 2027-01-01). Repo previously loaded CF beacon always. No GPC. No `page_location` strip. Banner claimed AdSense grants while AdSense loader detached | P0 | Live `beforeInteractionRequests` included gtag + beacon; privacy/banner AdSense mismatch; `navigator.globalPrivacyControl` absent | Gate GA4 + CF beacon until Accept; GPC → denied; Accept grants analytics only (ads stay denied); strip query/`page_location`; Cookie settings label; privacy matches detached AdSense | Local Playwright US/EEA-like/GPC: 0 tracking before consent & after reject; after Accept: gtag+beacon only. Axe home/privacy/article: 0 violations. Legal pages: all present | Live still fires trackers pre-consent until this branch deploys — **Joshua**. Google-certified CMP for future personalized EEA ads — **Joshua**. Real geo-IP not simulated |
| evnewsdesk.com | `/privacy/`, `/terms/`, `/disclaimer/`, `/corrections/`, `/sources-ethics/`, `/image-policy/`, `/contact/`, `/ads.txt` | Needed inventory of legal pages | P1 | All existed pre-sprint | Privacy/consent text aligned to actual gating; accuracy language on sources-ethics; no destructive removal | Legal-pages check: **no finding** (all required URLs present; footer Cookie settings + GPC text) | Contact email still `desk@example.com` placeholder — **Joshua** |
| evnewsdesk.com | `/corrections/` | Corrections policy adequacy | monitor | Policy requires on-article correction + `updatedAt` | Left in place; verification/source-age support future corrections | **no finding** for policy presence | Operational responsiveness of inbox — **Joshua** |
| evnewsdesk.com | Held posts under `status: HOLD_REVIEW` | Prior legal-hold gate | monitor | Kadena held; three moderate-cleared stories unlocked by hash | Did not rewrite held bytes (hash-preserving); validator skips HOLD_REVIEW for new accuracy fields | legal-hold check: 1 held, 3 unlocked, 0 blocking | Keep approvals/clearances human-only — **Joshua** |
| evnewsdesk.com | Live Dec 24–31 corpus (20 articles) | Live-only content ahead of repo | P0 | News sitemap + homepage list; none of those slugs in this checkout | Documented; template/validator fixes will apply when ported | Sampled 20 live URLs | Port + primary-source pass — **Joshua** / newsroom |
| evnewsdesk.com | AdSense | Detached loader; `/ads.txt` empty of publisher line in build tests | P1 | head.njk comment 21 Nov 2026; `LEGAL_HOLD_ADSENSE` flag | Kept detached; privacy says so; flag in `src/_data/legalGate.js` | Build asserts no adsbygoogle script | Certified CMP before personalized EEA ads — **Joshua** |

## Live sample (20 most recent articles)

Sampled from https://evnewsdesk.com archive/home on 2027-01-01 (light fetches). Common pattern: secondary publishers + X amplification; AI figures with Source link but **no** corner AI label; dated source list present; no verification badge.

1. `/articles/2026-12-31-stellantis-agrees-to-sell-starplus-energy-stake-to-samsung-sdi/`
2. `/articles/2026-12-31-china-2027-ev-subsidies-direct-purchases-gasoline-cars-dropped/`
3. `/articles/2026-12-30-tesla-fsd-supervised-saudi-arabia-riyadh-trials-middle-east/`
4. `/articles/2026-12-30-waymo-pennsylvania-driverless-approval-philadelphia-no-freeways/` (includes PennDOT `.gov`)
5. `/articles/2026-12-29-byd-denza-z-launches-china-539900-yuan-below-presale-price/`
6. `/articles/2026-12-29-avatr-t09-preorders-catl-third-generation-qilin-battery-five-minute-charging/`
7. `/articles/2026-12-28-byd-gods-eye-c-free-city-navigation-ota-budget-models-seagull-3-million-users/`
8. `/articles/2026-12-28-byd-subscribe-horizon-robotics-113-million-class-b-shares-hk390-million-five-year-strategic-cooperation/`
9. `/articles/2026-12-28-leapmotor-hits-1-million-annual-sales-ahead-of-schedule-targets-1-4-million-2027-first-chinese-ev-startup/`
10. `/articles/2026-12-27-beijing-intelligent-vehicle-insurance-first-models-stelato-s9-s9t-assisted-driving-claims/`
11. `/articles/2026-12-27-japan-cev-subsidy-resumes-vehicles-registered-from-december-25-2026-ev-cap-780000-yen/`
12. `/articles/2026-12-27-denza-n8-10000-units-built-44-days-after-china-launch-li-hui/`
13. `/articles/2026-12-26-volkswagen-id-era-9x-vietnam-first-china-developed-nev-export-erev/`
14. `/articles/2026-12-26-gac-aion-n60-510-pro-launch-109800-yuan-roof-lidar-removed-510-km/`
15. `/articles/2026-12-26-byd-opens-3000th-highway-flash-charging-station-jilin-3000-more-2027/`
16. `/articles/2026-12-25-chery-qq5-ev-official-images-roof-lidar-qq3-20000-november-sales/`
17. `/articles/2026-12-25-byd-ti-7-tops-uk-new-car-enquiries-autotrader-december-6-2-percent/`
18. `/articles/2026-12-25-gac-60ah-solid-state-pouch-cells-drops-late-2026-vehicle-trial-target/`
19. `/articles/2026-12-24-2027-zeekr-001-opens-presales-china-5-5-minute-charging-january-8-launch/`
20. `/articles/2026-12-24-toyota-all-solid-state-batteries-production-preparation-2027-2028-durability-progress/`

## Tests run

| Check | Result |
| --- | --- |
| `npm test` (build + unit + legal-hold) | Pass |
| Consent Playwright (local branch build; US en-US/America/New_York; EEA-like de-DE/Europe/Berlin; GPC emulated) | **Before consent / after Reject / GPC: 0** nonessential tracking requests. After Accept: GA4 + CF beacon only. Real geo-IP **not** simulated. |
| Live consent first-load sample | Trackers fired before interaction (live ahead/divergent) |
| axe-core (`/`, `/privacy/`, Model Y article) | **0 violations** each |
| Legal pages check | **no finding** — privacy, terms, disclaimer, corrections, sources-ethics, image-policy, contact, ads.txt present |
| `license-manifest.csv` | 184 asset rows; AI assets = site-owned provenance, not third-party licenses; **attribution ≠ permission** recorded |

Machine-readable consent/axe dump: `legal-gate-check-results.json` (regenerate with `npm run legal-gate-checks`).

## Unverified / out of scope this PR

- Counsel review of trademark risk in AI vehicle likenesses.
- Port of live-only Dec 2026 articles into the repo with primary sources.
- Replacement of secondary price sources with manufacturer configurator/gov pages where available.
- Google-certified CMP before any personalized AdSense in EEA/UK/CH.
- Replacement of `desk@example.com`.
- No merge, no deploy, no Cloudflare changes (per brief).
