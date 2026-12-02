# A to Z Consultants: security, SEO, performance and code audit (2 Dec 2026)

Companion to `SEO-REPORT.md` (the 20-point SEO table). This report covers the wider master-prompt scope and is honest about what was and was not done.

## A. Scope, authorization and architecture

- **Authorized by the owner in this session:** `https://a2z-consultant.com` (live site), the GitHub repos `MuhammadWahab14/a2z-consultants-website` and `MuhammadWahab14/mm2h-flipbook`, and the owner's cPanel account (used through the owner's own logged-in session).
- **Testing method:** read-only HTTP requests, passive DNS lookups for the owner's own domain, Lighthouse, local source review. No exploitation, no load testing, no third-party systems touched, no passwords entered.
- **Architecture:** Node/Express + EJS source (`C:\project\a2z`), exported to a fully static site (`npm run build:static`) and uploaded to LiteSpeed shared hosting. The Express server (forms API, rate limit, SMTP) is **not** used in production; production has no backend, database, login, admin, API, uploads or webhooks. The old WordPress site was moved to an offline backup folder earlier today.
- **Flipbook:** separate static project (StPageFlip 2.0.7, no npm dependencies), embedded under `/mm2h-flipbook/`.
- **Third parties:** Google Tag Manager `GTM-KQ8P7C3C` (loads Google Analytics `G-K8NVQVRZJZ`), Google Maps frame. Mail is Zoho.

## B. Security findings

| ID | Finding | Severity | Evidence | Status |
|---|---|---|---|---|
| S-01 | Old WordPress install: full-site backup zips (up to 670 MB) downloadable, `wp-config.php` present, 3 empty random-named PHP files (`sh.php`, `gaxby.php`, `dronishness.php`) | Critical | HTTP 200 on the zips and PHP files before the migration | **Fixed**: whole WordPress moved to `/home/alifgrou/wp-backup-2026-12-02/` (outside web root); all those URLs now 404. Cause of the suspicious files not investigated. |
| S-02 | No security headers on the live site | Medium | Headers absent in first audit | **Fixed**: HSTS, CSP, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy via `.htaccess`; verified in responses |
| S-03 | `www` and `http` variants served separate pages | Low | Duplicate 200s | **Fixed**: one 301 to https non-www |
| S-04 | Hidden and backup-type files could be fetched | Medium | `.htaccess`/`.git`/`.sql`/`.zip` rules absent | **Fixed**: denied (403); `.well-known` kept readable |
| S-05 | DMARC policy is `p=none` (monitoring only); SPF ends `~all`; no CAA record | Medium | `nslookup` TXT/CAA results | **Not changed (DNS)**. Recommend moving DMARC to `quarantine` after reviewing reports, and adding a CAA record. Needs owner approval. |
| S-06 | GitHub: both repos public, `main` not branch-protected, Dependabot security updates disabled | Low | `gh api` | **Not changed (repo settings)**. Secret scanning and push protection are already enabled on the website repo. |
| S-07 | CI actions pinned to major tags (`@v4`) rather than commit SHAs | Low | `.github/workflows/pages.yml` | Recommendation only |
| S-08 | Third-party script (GTM) runs on every page and the CSP must allow it | Info | CSP `script-src` | Accepted by owner; only the single GTM origin is allowed; tag content is controlled inside the GTM account |
| S-09 | WordPress backup and its database remain on the server; suspicious files were found, so earlier compromise is possible | Medium | See S-01 | **Manual**: rotate WordPress, cPanel and database passwords; review cPanel logins; keep or delete the backup deliberately |

Verified secure / not applicable on the production site: no cookies are set; TLS certificate valid (Let's Encrypt, covers the domain and www, expires 31 Jan 2027); `OPTIONS` allows only `GET, HEAD, POST, OPTIONS`; no `Server` version detail beyond "LiteSpeed" (an `X-Powered-By: PHP` header from the WordPress days is gone).

Secrets: no `.env`, keys, tokens or private keys in either repo or in the full Git history (pattern scan of every commit; values are never printed). `.env` and `data/*.jsonl` are git-ignored. `npm audit`: 0 vulnerabilities.

Checklist items that do not apply because the live site has no such component: authentication, MFA, sessions, RBAC, IDOR, database/RLS, SQL injection, file uploads/malware scanning, API/webhook signing, CORS, Turnstile (there is no server-side form handler to verify against), Cloudflare settings (the domain is not on Cloudflare as far as these checks show).
The Express forms API in the repo is dormant; if it is ever deployed it already has rate limiting, a honeypot, minimum-fill-time, a 64 KB body limit, control-character stripping (no header injection) and Helmet CSP. Turnstile with server-side verification should be added at that point.

**Cloudflare `security-audit` skill: not run.** It needs a tool install and a sandboxed run against the source, and installing tools needs your approval. Because production has no backend, its value here is limited. Tell me if you want it run against the repo.
**Backup restoration: not verified.** The WordPress backup is a moved copy, and its database was never exported or restored in a test. The static site itself is reproducible from the Git repo plus `deploy/.htaccess`; local copies of previous builds are in `C:\project\a2z-backup-seo-2026-12-02`.

Readiness: no critical findings remain open on the live site. I cannot claim the server is "hacker-proof"; S-09 needs your action.

## C. Functionality

- All 42 sitemap URLs return 200; every legacy URL redirects in one hop; unknown URLs return a real 404.
- Internal links: no broken links in the build; the only unlinked page is `/thank-you/` (noindex).
- Navigation, mega menu, home tabs, flipbook (all 16 pages), PDF download and footer tested earlier in this session.
- Forms: static hosting means they open the visitor's mail app (mailto) instead of sending; this is a known limitation, not a regression. **Not tested:** real email delivery (no endpoint exists).

## D. SEO / AEO / GEO / AIO / SXO

- **SEO:** see `SEO-REPORT.md` (Lighthouse SEO 100 on 6 pages tested: home, about, contact, consultation, MM2H, MM2H service).
- **AEO:** pages have clear headings and direct summaries. No FAQ section exists, so no FAQ schema was added. Needs real Q&A approved by the firm.
- **GEO/AIO:** Organization (ProfessionalService) with `sameAs`, Person schema for directors, BreadcrumbList on inner pages, consistent name/address/phone/email. Added `/llms.txt` (experimental, built only from facts already on the site) and `/.well-known/security.txt`.
- **AI crawlers:** `robots.txt` currently allows all crawlers (Googlebot, Bingbot, OAI-SearchBot, GPTBot, PerplexityBot and others). I did not add per-bot rules because that is a policy decision: choose whether you want to be used for AI search answers, AI training, or both.
- **SXO/analytics:** GTM events now pushed to the data layer: `phone_click`, `email_click`, `cta_click`, `generate_lead` (on the thank-you page). They carry no personal data. They still need triggers/tags created inside GTM, and a consent banner if your audience requires one. Verified on the live contact page (phone and email clicks fire).

## E. Performance (Lighthouse mobile emulation, laboratory data only)

| Page | Perf | A11y | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Home (first audit today) | 82 | 97 | 100 | 92 | 2.0 s | 350 ms | 0.049 |
| Home (later runs) | 85 / 92 / 95 | 100 | 100 | 100 | 2.0 to 2.2 s | 200 to 500 ms | 0 to 0.049 |
| About | 96 | 100 | 100 | 100 | 2.0 s | 190 ms | 0 |
| Contact | 97 | 100 | 100 | 100 | 2.0 s | 160 ms | 0 |
| Get a consultation | 97 | 100 | 100 | 100 | 2.1 s | 150 ms | 0 |
| MM2H | 97 | 100 | 100 | 100 | 1.9 s | 150 ms | 0 |
| MM2H programme service | 96 | 100 | 100 | 100 | 2.1 s | 170 ms | 0 |

Changes: GTM loads after page load; hero animation starts when idle; smaller mobile hero image; scripts deferred; 1-year cache for fonts/images/CSS/JS; Brotli already on.
Your own PageSpeed run reported LCP 4.1 s (slower simulated network): re-test after these changes. INP is not measurable in Lighthouse lab runs; no real-user (CrUX) data is available to me. The ~10 s lab Speed Index seen earlier came from the animated hero.

## F. Accessibility and UI

Lighthouse accessibility 100 on all six pages after fixing tab-number contrast and a vague link label. Not covered by automated checks and **not tested manually:** full keyboard walk-through, screen-reader testing, WCAG 2.2 target-size review. Design, branding and layout were not changed.

## G. Code

Files changed in this audit round: `src/js/main.js` (tracking events, deferred hero), `src/js/hero.js` (lighter animation), `views/partials/head.ejs`, `views/pages/home.ejs`, `server.js`, `scripts/build-static.js`, `src/css/03-home.css`, `public/js/gtag-init.js`, `public/llms.txt`, `public/.well-known/security.txt`, `deploy/.htaccess`, `SEO-REPORT.md`, `AUDIT-REPORT.md`; flipbook `src/shell.html`. Nothing removed. No dependencies added. **All of this is local only: nothing has been committed or pushed to GitHub.** Live site is built from these files.

## H. Rollback

- Server: previous `.htaccess` is in `C:\project\a2z-backup-seo-2026-12-02\deploy\.htaccess`; previous built site in `...\dist-live`; WordPress in `/home/alifgrou/wp-backup-2026-12-02/` (move it back to the web root to restore the old site).
- Lesson from today: a wrong `.htaccess` regex briefly returned 403 for every page (fixed within minutes). Always test `.htaccess` changes immediately.

## I. Open items

| Item | Type | Owner action |
|---|---|---|
| Rotate WordPress/cPanel/DB passwords; review cPanel logins; decide on backup retention | Manual | You |
| DMARC `p=none` to `quarantine`, add CAA | Needs approval (DNS) | You / DNS admin |
| Branch protection, Dependabot, pin Actions to SHAs | Needs approval (GitHub settings) | You |
| Search Console and Bing Webmaster verification, submit sitemap | Manual | You |
| Real form endpoint (Formspree or similar) | Needs decision | You |
| AI crawler policy, FAQ content, consent banner | Needs decision | You |
| Run Cloudflare `security-audit` skill | Needs approval (tool install) | You |
| Commit and push local changes | Needs approval | You |
| Backlinks and digital PR | Strategic | See `SEO-REPORT.md` |

## J. Final status

**READY WITH LIMITATIONS.** The live static site is functional, fast in lab tests, indexable, and served with security headers, with no critical open finding. Limitations: unverified WordPress backup/credential rotation (S-09), DNS/GitHub hardening awaiting approval, forms that only open a mail client, no real-user performance data, and no manual accessibility test.
