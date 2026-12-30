# Journal of Economic Research (JER) website — handoff

State as of **29 December 2026**, latest updates included (admin portal, account and acceptance emails). This file sits alongside the website's full source.

---

## 1. What this is

The website of the *Journal of Economic Research* (ISSN 1226-4261, eISSN 2713-6418), in the style of an AOM/Elsevier
journal site: home, current issue, archive, article pages, an e-reader with PDF/EPUB, submissions, author guidelines,
an APC page, accounts and alerts.

| | |
|---|---|
| Live site | https://www.jer-journal.org (also https://jerjournal.vercel.app; `jer-journal.org` redirects to `www`) |
| Code | https://github.com/manojkamber-ops/JER-journal — branch `main` |
| Sanity Studio (editing papers) | https://jer-journal.sanity.studio |
| Contact email shown on the site | editorial@jer-journal.org |

---

## 2. Accounts and IDs

No passwords, tokens or keys are in this file or in the zip.

| Service | Account / ID | Notes |
|---|---|---|
| GitHub | `manojkamber-ops` / repo `JER-journal` | Every push to `main` deploys to Vercel. |
| Vercel | team `okay-g` (owner user `manojkamber-8591`), project `jerjournal` | Hobby plan. Build command: `node scripts/vercel-build.mjs` (from `vercel.json`). **The login for this team is not known**: the Vercel accounts signed in with manojkamber@gmail.com, prmanojkamber-7371 and manojkamber-8730 (also the Vercel CLI on the Mac) cannot see it. Environment variables can only be changed from the owning login. |
| Domain / DNS | `jer-journal.org` at **GoDaddy** | A `@` → `216.198.79.1`; CNAME `www` → `da1288f7a2fe77b3.vercel-dns-017.com`. Email (MX) is GoDaddy (`mailstore1.secureserver.net`). |
| Database | **Neon Postgres** `jer-journal-db` (Vercel → Storage), region Washington D.C. (iad1), Free plan | Connected to `jerjournal`; Vercel sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED` itself. Another team database, `journal4-db`, belongs to a different project — do **not** connect it. |
| Sanity | project **`imuzzo9u`** "Journal of Economic Research", organisation `ozV3b3d53` ("Manoj Kamber") | Datasets: `production` (public, papers, read live by the site) and `forms` (private, form entries). Studio appId `yo7yrxjylfgoh64kuyng8cq2`, host `jer-journal`. Project owner: **prmanojkamber@gmail.com**. The GitHub login `manojkamber-ops` and the Google account manojkamber@gmail.com are **not** members of this Sanity project. |
| Admin portal | admin account **manojkamber@gmail.com** (registered on the site) | Set as `DEFAULT_ADMIN_EMAILS` in `src/lib/admin.ts`; a Vercel variable `ADMIN_EMAILS` (comma-separated) overrides it. |
| KCI (reference only) | journal ID `000620` | The real journal's record on kci.go.kr (see §5, item 7). |
| DOI prefix | `10.17256` (Crossref member 6837, Hanyang Economic Research Institute) | DOIs used on the site are **not registered** with Crossref. |

---

## 3. How it is built

- **Next.js 16** (App Router) + React 19 + Tailwind + Prisma 6. Read `node_modules/next/dist/docs/` before changing
  Next.js code (see `AGENTS.md`). Pages use hash routes: `#/current-issue`, `#/archive`, `#/article/<id>`,
  `#/reader/<id>`, `#/doi/<DOI>`, `#/apc`, …
- **Papers** come from Sanity (live, refreshed within about 60 s) with a backup copy in `src/data/papers/*.ts`.
  Each issue that has papers in Sanity is shown from Sanity. Sanity papers with "Sample / demonstration content"
  switched on are never shown.
- **Database** (Neon): accounts, sessions, saved articles, submissions (including the manuscript file when Sanity
  can't take it), contact messages, alerts and full-text requests. Tables are created/updated on each deploy by
  `prisma db push` (no data-loss changes).
- **PDFs** are generated in the browser (`src/lib/pdf.ts`). Image figures are embedded via the same-origin route
  `/api/figure` (only this Sanity project's images).

Key files:

| File | What |
|---|---|
| `src/data/journal.ts` | Journal info (`JOURNAL_INFO`), current issue, news, timeline, archive pattern (`archiveIssues`), stats |
| `src/data/papers/` | Repository copies of the papers (`gen-paper-index.mjs` builds `index.ts`) |
| `src/lib/sanity-papers.ts`, `src/data/live-papers.ts` | Live Sanity fetch and merge |
| `src/components/journal/pages/` | All pages (`archive-page.tsx`, `article-view-page.tsx`, `reader-page.tsx`, `apc-page.tsx`, …) |
| `src/app/api/` | `submissions`, `contact`, `requests`, `alerts`, `auth`, `saved`, `figure` |
| `studio/` | Sanity Studio: `schemaTypes/paper.ts`, `structure.ts`, `current-issue.ts` |
| `scripts/` | `vercel-build.mjs`, `gen-paper-index.mjs`, `sanity-paper-map.mjs` (PaperSpec ⇄ Sanity) |

---

## 4. Current content

**Volume 31, Issue 1 (October 2026)** — the current issue, 10 papers, all with full text:

| ID | Paper | Authors |
|---|---|---|
| 2026-v31-i1-14 | Financial Risk Exposure and Management Strategies of MSMEs in Maharashtra: A Study of Nashik District | Laxman Arjun Patil, Amardeep Bajpai (Sandip University) |
| 2026-v31-i1-15 | Data-Driven Approaches to Self-Regulated Learning Among Working Professionals Through Digital Platforms | Pranav Prashant Godle, Amit Aggrawal (Sandip University) |
| 2026-v31-i1-16 | Exploring the Contribution of AI Technologies to Start-Up Growth and Innovation in Maharashtra | Ritu Bothara, Amit Aggrawal (Sandip University) |
| 2026-v31-i1-18 | AIRS 2.0: A Conceptual Composite-Index Framework for Assessing Industry-Level AI Impact Resilience | Aniket M. Alvekar, Shivalika P. Singh (Sandip University) |
| 2026-v31-i1-19 | SAIM 2.0 and the Case for Systematic Comparative Framework Analysis | Aniket M. Alvekar, Shivalika P. Singh (Sandip University) |
| 2026-v31-i1-20 | Assessing the Economic Impact of Government Initiatives on Startup Ecosystem Development in Gujarat | Rahul Pareek, Dr. Payal Mehta (Gujarat Law Society University) |
| 2026-v31-i1-21 | Investment Patterns and Their Economic Impact on Startup Development in Gujarat: A Quantitative Assessment | Rahul Pareek, Dr. Payal Mehta (Gujarat Law Society University) |
| 2026-v31-i1-22 | An Empirical Assessment of Household Wealth Accumulation, Savings Propensity and Investment Portfolio Behaviour in Rural Central Gujarat | Dipali Jadav, Dr. Ashwinkumar Patel (Parul University) |
| 2026-v31-i1-23 | Income Elasticity of Savings, Risk Preferences and Financial Asset Allocation among Rural Households: An Econometric Analysis of Central Gujarat | Dipali Jadav, Dr. Ashwinkumar Patel (Parul University) |
| 2026-v31-i1-24 | Relationship between AI Tool Usage and Learning Outcomes among Undergraduate Students in Maharashtra: A Review of Indian Evidence and a Survey Framework (Research Article) | Manisha Sanjay Kataria, Ankamreddi Rama Mohan (Sandip University) |

- **Archive:** Volumes 1–31 are listed. All past issues are empty and show a 🔒; clicking one shows a
  members-only notice, then sign-in. Pattern used: semi-annual 1996–2004, quarterly (Jan/Apr/Jul/Oct) from 2005.
- **No sample content** remains: the 75 sample papers, their editorials and the invented statistics were removed
  in October 2026. There is currently no issue editorial.
- **Pay APC page** (`#/apc`): USD 1,250 per accepted article; shows "Online payment opening soon" until a payment
  link is set.
- **Search engines:** the whole site is deliberately **hidden** (`robots.txt` `Disallow: /`, meta `noindex, nofollow`).

### Adding papers
- **Admin portal** (https://www.jer-journal.org/#/admin, or **My Account → Admin portal — add papers**): sign in with an
  admin account (see §2) → **Add a paper**: volume, issue, article number, title, type,
  DOI (optional; blank = `10.17256/JER.<year>.<vol>.<issue>.<NNN>`), authors (title, role, email, affiliation),
  abstract, keywords, JEL, pages, dates, full text (plain text, numbered headings), references (one per line),
  optional PDF (< 4 MB) → **Publish**. Stored in the Neon table `PortalPaper`; published ones are merged with the
  Sanity papers and appear within about a minute. Drafts are hidden. Code: `src/components/journal/pages/admin-page.tsx`,
  `src/lib/portal-form.ts`, `src/lib/portal-papers.ts`, `src/app/api/admin/*`, `src/app/api/paper-pdf`.
- **Sanity Studio route:** Sanity Studio → Papers → Volume → Issue → **+** (volume, issue, year and date are pre-filled).
  Optional author fields Title / Role / Email produce the "name¹ / role, institution email" author layout.
  Leave "Full text" empty for a locked, abstract-only paper. Publish → live within about a minute.
- **Converting PDFs/DOCX** (as done in this session): extract text, rebuild tables, crop figures as images, create
  the Sanity document with `scripts/sanity-paper-map.mjs` → `npx sanity dataset import … --missing` from `studio/`
  (use the Studio's own CLI, not `@sanity/cli@latest`), then write the repo backup and run `gen-paper-index.mjs`.

---

## 5. Open items / next steps

1. **Sanity write token for the forms.** `SANITY_API_WRITE_TOKEN` (Editor permission) was not set in Vercel at the
   last check. Until it is, submissions, contact messages and requests are stored only in the Neon database
   (Vercel → Storage → `jer-journal-db` → Data editor). Create it in sanity.io/manage → project → API → Tokens, add
   it in Vercel → Settings → Environment Variables, then redeploy. Only the owner should handle the token.
2. **Emails — LIVE (29 Dec 2026).** Sent from **Journal of Economic Research &lt;no-reply@jer-journal.org&gt;**,
   replies to editorial@jer-journal.org, in a publisher-style design (`src/lib/email.ts`):
   - "Your account has been created" (sign-up) and "New sign-in to your account" (every sign-in), to the user;
   - a formal **acceptance and publication letter** to every author with an email address. After a paper is first
     published in the admin portal, a preview opens; nothing is sent until the editor clicks **Send acceptance mail**.
     Published papers have two buttons, **Acceptance & publication mail** and **Publication notice** (preview, then
     send; the preview can switch between them). `authorLetter()` in `src/lib/email.ts` also has an acceptance-only
     letter. Signed by the Editorial Office.

   How it is wired: browser → **EmailJS** (free plan, 200 emails/month; account of manojkamber@gmail.com) → service
   **JER Brevo** (`service_f4fvbow`) → **Brevo** SMTP (key "JER Journal Acceptance") → recipient. Template
   `template_zva8chc` ("JER account emails"): To `{{to_email}}`, Subject `{{subject}}`, Reply-To `{{reply_to}}`,
   body `{{{html}}}`. Public IDs are in `JOURNAL_INFO.emailjs` (`src/data/journal.ts`); code in `src/lib/emailjs.ts`.
   - Brevo: domain **jer-journal.org authenticated** (GoDaddy DNS: TXT `@` brevo-code, CNAMEs `brevo1._domainkey`,
     `brevo2._domainkey`); sender no-reply@jer-journal.org added. Brevo → Security → Authorized IPs: **IP blocking
     for SMTP keys is OFF** (EmailJS sends from changing IPs; turning it on stops all emails).
   - The SMTP key in use was pasted into a chat session once; for safety generate a new one in Brevo, put it in
     EmailJS (Email Services → JER Brevo → Edit) and delete the old key.
   - EmailJS "allowed domains" needs a paid plan, so it is not set. Sent emails: EmailJS → Email History.
   - Alternative route still in the code: **Resend** (server) with `RESEND_API_KEY` and `EMAIL_FROM` in Vercel.
3. **Mailbox.** Make sure `editorial@jer-journal.org` exists (or forwards) in GoDaddy Email & Office.
4. **APC payment.** Create a Razorpay or Stripe payment link in the organisation's own account and set
   `NEXT_PUBLIC_APC_PAYMENT_URL` in Vercel (or put the link in `JOURNAL_INFO.apcPaymentUrl`).
5. **Test entries to delete** in the database: submission `JER-2026-5828` ("TEST SUBMISSION – please delete").
6. **Pending papers.**
   - "Economic Analysis of Investment Distribution and Government Initiatives in the Gujarat Startup Ecosystem"
     (Pareek & Mehta) was **not** added: its title, authors and abstract closely match an article already published
     on jier.org (Vol 6 Issue 2, 2026). Add it only with the authors' written confirmation that it is a different,
     unpublished paper. Paper 2026-v31-i1-20 should be checked against the same jier.org article.
   - Five PDFs by "Z. Ai" (`IEEE_Research_Papers/Paper1–5`) were not added: placeholder author
     (`z.ai@imr.example.org`), template header, impossible dates.
7. **Content still to verify or replace before the site goes public:** editorial board (names, @hanyang.ac.kr
   emails, phone numbers), the "Call for Papers" news item, review statistics (acceptance rate, days to decision),
   publication frequency ("quarterly"), "KCI-listed" (KCI shows coverage to 2021) and parts of the timeline.
8. **Conflict with the real journal.** KCI lists the real JER's own Volume 31, Issues 1 and 2 (2026) with different
   papers, and shows 2 issues/year (2002–2008) and 3 issues/year (2009–). The site's Vol. 31 No. 1 and archive
   pattern differ from that record. Resolve with the journal's publisher before making the site public.
9. **DOIs** (`10.17256/JER.…`) must be registered with Crossref by the Hanyang Economic Research Institute before
   `doi.org` links work. Until then the site resolves them itself at `#/doi/<DOI>`.
10. **SEO / AI visibility** (planned, not built): real page URLs instead of `#/` routes, Google Scholar `citation_*`
   tags, schema.org structured data, `sitemap.xml`, canonical/OG tags, `llms.txt`. Switch indexing on only after
   items 6–8 are resolved.
11. **Optional:** add JER's real past papers (KCI records for Volumes 7–30, about 294 papers) as locked entries —
    collected once in this session but deliberately not added at the owner's request.

---

## 6. Working on it

Local copy on the Mac: `~/Documents/JER-journal` (the old folder in Downloads no longer exists).

```bash
git clone https://github.com/manojkamber-ops/JER-journal.git
cd JER-journal && npm install
npx tsc --noEmit && npx next build      # check before pushing
git push origin main                     # deploys to Vercel
cd studio && npx sanity deploy           # publish Studio changes (needs the Sanity owner's login)
```

- `.env` is not in Git or in this zip. For local work, copy the database URLs from Vercel → Storage →
  `jer-journal-db` → Quickstart (see `.env.example`).
- Ask before deleting content or changing accounts; never paste secret keys into chat or commit them.
- After a change: build, push, then check https://www.jer-journal.org (hard refresh).

---

## 7. Starting prompt for a new Claude session (any Claude account)

Paste this into Claude Code — in any account, on any computer. It fetches everything from GitHub:

```text
You are continuing work on the Journal of Economic Research (JER) website, https://www.jer-journal.org.

1. Get the code from GitHub:
   - If ~/Documents/JER-journal exists: cd into it and run `git pull`.
   - Otherwise: `git clone https://github.com/manojkamber-ops/JER-journal.git` (into ~/Documents) and cd into it.
   Then run `npm install`.
2. Read HANDOFF.md (project, accounts and IDs, current content, admin portal, open items) and AGENTS.md
   (this Next.js 16 differs from older versions; read node_modules/next/dist/docs before changing Next.js code).
3. Check `git log --oneline -10` for the latest work.

Rules: publish only genuine papers with their real authors; never invent papers, authors, data, DOIs or statistics;
keep the site hidden from search engines until HANDOFF.md §5 items on content, the real journal's record and DOIs
are resolved; ask before deleting content or changing accounts; never handle, print or commit secret keys or
passwords. Papers can be added through the admin portal (#/admin), Sanity Studio, or by converting the authors'
DOCX/PDF as described in HANDOFF.md §4. After each code change run `npx tsc --noEmit` and `npx next build`, push to
main (Vercel deploys automatically), then check https://www.jer-journal.org.

When ready, tell me the latest commit and the number of papers in the current issue.
```

Logins this work may need (each is the owner's, entered by the owner): GitHub `manojkamber-ops` (push access),
Sanity `prmanojkamber@gmail.com` (Studio deploy, imports), Vercel team `okay-g` (environment variables),
GoDaddy (DNS and mailboxes).
