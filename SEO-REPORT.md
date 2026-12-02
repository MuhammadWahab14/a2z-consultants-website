# A to Z Consultants: Technical SEO audit (2 Dec 2026)

Site: https://a2z-consultant.com/ (static build of the Node/Express project, hosted on cPanel/LiteSpeed).
Backup taken before changes: `C:\project\a2z-backup-seo-2026-12-02` (previous `dist`, views, src, content, server, scripts, deploy).

## Lighthouse (live home page, mobile emulation, before to after)

| Category | Before | After |
|---|---|---|
| Performance | 82 | 89 |
| Accessibility | 97 | 100 |
| Best practices | 100 | 100 |
| SEO | 92 | 100 |

Total Blocking Time 350 ms to 130 ms, "long cache" warnings 15 to 0. LCP 2.0 s and CLS 0.049 were already good and are unchanged.
Lab numbers only. No real-user (CrUX) data is available until Search Console / PageSpeed field data builds up.

## Report

| # | SEO check | Initial status | Action taken | Final status |
|---|---|---|---|---|
| 1 | SSR / rendering | Every page is pre-rendered HTML (static export); content is in the HTML, no client-side-only content | None needed | OK |
| 2 | XML sitemap | 41 URLs, valid, noindex/redirect URLs excluded; flipbook page missing | Added `/mm2h-flipbook/` (now 42 URLs) | OK |
| 3 | Search Console readiness | Sitemap and robots.txt reachable, canonical host consistent | Nothing to do in code. Manual: verify the property and submit `https://a2z-consultant.com/sitemap.xml` (see below) | Ready, needs owner action |
| 4 | Googlebot accessibility | robots.txt allows all; but the old WordPress install exposed backup zips and suspicious PHP files | WordPress moved out of the web root earlier; `.htaccess` now blocks hidden files and `.bak/.sql/.log/.zip/.gz/.tar` | OK |
| 5 | Noindex tags | Only on 404, thank-you and the 16 legacy redirect stubs (intended) | None needed | OK |
| 6 | Redirect chains | `www` served a duplicate 200 page; legacy URLs were client-side meta-refresh pages; `http://www/careers/` took 2 hops | `.htaccess`: https + non-www in one 301; 16 legacy URLs (and sub-paths) get a direct 301 to the closest page | OK, verified 1 hop each |
| 7 | 404 errors | 0 broken internal links; real 404 status works; 404 page had a bogus canonical | Removed canonical/og:url on 404; legacy URLs redirect to relevant pages, not the homepage | OK |
| 8 | Canonical tags | Present and self-referencing on all indexable pages | Flipbook page gained a canonical | OK |
| 9 | Meta descriptions | All unique; 4 too short (Actuarial Services 87, Privacy 77, Terms 65) | Rewrote them from real page content (now 147/160/153 chars) | OK |
| 10 | One H1 per page | Exactly 1 H1 on every indexable page | None needed | OK |
| 11 | FAQ schema | No visible FAQ content on the site | Not added (schema would not match visible content) | N/A |
| 12 | Breadcrumbs | Visible breadcrumbs + BreadcrumbList JSON-LD already on all inner pages | None needed | OK |
| 13 | Internal linking | No orphan pages except `/thank-you/` (noindex by design); "Read more" link had non-descriptive text | Changed to "Read about our approach" | OK |
| 14 | Image alt text | 0 images missing `alt`; decorative card backgrounds use empty alt | None needed | OK |
| 15 | WebP / AVIF | All site images are WebP with responsive `srcset`; hero image not lazy-loaded | None needed. Optional: 2 card images could be served smaller (about 31 KiB) | OK |
| 16 | CLS | 0.049 (good); width/height set on images, font-display swap | None needed | OK |
| 17 | Loading speed | Static assets cached only 7 days | `.htaccess`: 1-year immutable cache for fonts/images, 1 year for versioned CSS/JS, 5 minutes for HTML/XML; Brotli already on | Improved (see Lighthouse) |
| 18 | Content quality | Service pages 670 to 850 words, home 1,800, MM2H 1,950. No thin or duplicate pages | None. No content invented or removed | OK |
| 19 | Author / organization | ProfessionalService schema on home; no people schema | Added `sameAs` (Alif Group) and Person schema for the 5 directors on About, using only names/titles already shown on the page | Improved |
| 20 | Backlink profile | No backlink data available (needs Search Console / Ahrefs / Semrush) | Strategy below; nothing purchased or automated | Needs owner action |

## Extra checks (phase 3)

- Open Graph and Twitter cards present on all pages; flipbook page gained canonical, robots and OG tags.
- HTTPS enforced, HSTS, CSP (updated for Google Tag Manager), nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy.
- All JSON-LD parses; About page shows BreadcrumbList plus 5 Person nodes in the live DOM.
- No horizontal scroll on About; no real console errors from the site (GTM loads under the new CSP).

## Files changed

- `views/partials/head.ejs`: no canonical/og:url on 404.
- `views/pages/home.ejs`: descriptive link text.
- `server.js`: descriptions, `sameAs`, Person schema, sitemap entry, CSP for GTM.
- `scripts/build-static.js`: meta CSP for GTM.
- `src/css/03-home.css`: tab number colour now meets contrast (3 contrast failures fixed).
- `public/js/gtag-init.js` (new), `public/mm2h-flipbook/*`.
- `deploy/.htaccess` (new, uploaded to the server): redirects, caching, blocking, security headers.
- Flipbook repo `src/shell.html`: canonical, robots, Open Graph, cache-busting version on CSS/JS.

Mistake during rollout: the first `.htaccess` upload had an unescaped regex that blocked every file (403 for a few minutes). It was rolled back immediately, fixed, and verified before keeping it.

## Manual actions still needed

1. **Search Console:** add the property for `https://a2z-consultant.com` (DNS TXT or HTML-tag verification from your Google account), then submit `/sitemap.xml`. I did not touch your Google account.
2. **Backlinks:** nothing can be measured without a backlink tool. Legitimate starting points: the Alif Group website and sister companies linking to this site, business directories and chambers of commerce you genuinely belong to, UAE and Malaysia business press with a real story or guest article (for example MM2H changes), and your LinkedIn company page. No paid or automated links.
3. **Forms:** the static site cannot send forms; they open the visitor's email app. Add a form endpoint (for example Formspree) if you want enquiries stored.
4. **Old WordPress backup:** `/home/alifgrou/wp-backup-2026-12-02/` (outside the web root) and its database are still on the server; change the WordPress/cPanel passwords because suspicious files were found earlier.
5. **Optional:** FAQ section (real questions, then FAQ schema), a lastmod date in the sitemap, and renaming the image file whose name begins with `chatgpt-image...`.
6. Lighthouse "Speed Index" (about 10 s in the lab) is inflated by the auto-rotating hero slideshow; real LCP/CLS are good, so I did not change the design.
