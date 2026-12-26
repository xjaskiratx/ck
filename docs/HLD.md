# Chaman Knit Website: High-Level Design (HLD)

*As of 11 December 2026. Companion document: [LLD.md](LLD.md) (code-level detail).*

This document explains, in plain terms, **what has been built, where it runs, how the parts fit together, and what to do next.**

---

## 1. Purpose and users

| | |
|---|---|
| **What** | Wholesale winter-wear storefront for **Chaman Knit, Ludhiana**. It serves shop owners who buy stock: men, women and kids, 500+ brands, minimum order ₹75,000. |
| **Live address** | **https://chamanknit.com** (`www.chamanknit.com` and `new.chamanknit.in` both redirect here) |
| **Who uses it** | Retailers across India. **About 90% visit on mobile phones**, often on slow 4G, so phone speed and layout come first. |
| **Languages** | English and Hindi. A toggle in the header or menu switches between them. |
| **Main goals** | 1. Get retailers to browse the catalogue online. 2. Get them to send an inquiry or visit the Ludhiana showroom. 3. Move conversations to WhatsApp and sign-ins. |

---

## 2. System overview

```mermaid
flowchart LR
  subgraph Visitor
    P[Phone / desktop browser]
  end

  subgraph DNS
    D1["chamanknit.com<br/>(webhostbox DNS, old hosting cPanel)"]
    D2["new.chamanknit.in<br/>(Hostinger DNS)"]
  end

  subgraph LINUX["VPS 'linux': MilesWeb SM-L3, Ubuntu 24.04, 45.199.139.121"]
    C["Caddy :80/:443<br/>HTTPS + static files"]
    S["Node.js API (Express)<br/>127.0.0.1:4010"]
    M[("MongoDB 8.0<br/>127.0.0.1:27017")]
    C -->|/api/*| S --> M
  end

  subgraph EXT[External services]
    YT[YouTube<br/>showroom + testimonial videos]
    GF[Google Fonts]
    WA[WhatsApp<br/>wa.me links]
    AI["Gemini API (optional,<br/>no key set yet)"]
    ADS["Google Tag Manager + Meta Pixel<br/>(ads; not on staff pages)"]
    WAB["WhatsApp bot3003 on miles<br/>(login codes, HTTPS,<br/>only from 45.199.139.121)"]
  end

  P --> D1 & D2 --> C
  P -.video.-> YT
  P -.fonts.-> GF
  P -.chat.-> WA
  P -.ad tags.-> ADS
  S -.fallback answers.-> AI
  S -.login codes.-> WAB
```

**Separate server, not part of the website:**
VPS **"miles"** (MilesWeb SM-W2, Windows Server 2025, 45.195.243.26) runs:
- the 7 WhatsApp bots;
- Raju Ji;
- Callyzer;
- a Caddy front door. Since 11-Dec it also gives the website a private HTTPS door to bot3003's `/send` (`bot3003.45-195-243-26.sslip.io`, allowed only from the linux server's IP) for WhatsApp login codes.

The website was removed from miles on 11-Dec-2026. Its bots' `training.json` and `auto_replies.json` are the planned knowledge source for the website assistant (see §8).

---

## 3. Domains and DNS

| Name | Where DNS is managed | Points to | Purpose |
|---|---|---|---|
| `chamanknit.com` | webhostbox nameservers (old hosting cPanel, "Zone Editor") | A → `45.199.139.121` | **Main website** |
| `www.chamanknit.com` | same | CNAME → `chamanknit.com` | Redirects to main |
| `new.chamanknit.in` | Hostinger hPanel | A → `45.199.139.121` | Old test name; redirects to main |
| `catelog.chamanknit.in` | Hostinger | Hostinger hosting | Old PHP catalogue. Product photos moved to chamanknit.com on 14-Dec, and the home page category tiles followed, so chamanknit.com no longer loads anything from it. |
| `chamanknit.com` MX | webhostbox | Google Workspace | Email (`info@chamanknit.com`). **Do not change.** |

TTLs are 14400 s (4 h), so a DNS change can take up to 4 hours to reach everyone.

---

## 4. What the website does (features)

| Area | What visitors / staff can do | Sign-in needed? |
|---|---|---|
| **Homepage** | Sections, in order: hero ("Stop running markets, Start running your showroom."); numbers band; showroom video; brands; Trending Now; Shop by Category (men 5, women 15, kids 27 tiles); gallery; retailer video testimonials; location/contact; FAQ. | No |
| **Catalogue** (`/catalogue`) | Browse 1,066 products. Filter by category, sub-category, brand, weather or collection, and search. On phones, the filters sit behind a "Filters" button. | **Yes** (OTP) |
| **Product pages** | Photos, wholesale price, specifications, related items. | Yes |
| **Wishlist and inquiry bag** | Save items; send a wholesale inquiry. | Yes |
| **Thank-you page** (`/thank-you`, 14-Dec) | Where a buyer lands after signing in or sending an inquiry: confirmation, the inquiry reference, buttons to continue (back to the product they tapped), home or WhatsApp. It is the "conversion" page for Google Ads and Meta ads; it is hidden from Google search. Staff/admin logins do not go there. | Buyer |
| **Inquiries** | Buyers send inquiries; staff work through them in a queue (`/staff/inquiries`). | Buyer / staff |
| **Meetings** | Book a showroom visit, video call or phone call (through the assistant). | Yes |
| **AI assistant** | Chat bubble (bottom-right). It answers in this order: **1. the WhatsApp bots' own training data** (543 Q&As, 53 keyword rules, 717 Hinglish synonyms, price ranges and brands per category, at no cost); **2. product search** in the catalogue; **3. Gemini 2.5 Flash-Lite** only when nothing else answers (needs `GEMINI_API_KEY`). It also adds or removes wishlist and bag items and books meetings. Unanswered questions are logged for staff (`/api/assistant/misses`). | Partly |
| **Staff reports** | Visit and buyer analytics (`/staff/reports`), including a buyer leads list with names and phone numbers (§8.8 of the LLD). | Staff / admin |
| **Staff accounts** (`/staff/team`) | The admin adds staff (name, username, password, optional mobile), edits them, resets passwords, and switches a staff member's access off or on. Link: menu → "Staff accounts", or the account window. | Admin |
| **Vendor catalogue** | Vendors manage their own brands and products (`/manage/catalogue`). | Vendor / admin |
| **SEO pages** | `/about-chaman-knit`, `/contact`, and 5 wholesale landing pages (men, women, kids, winter wear, knitwear). Also a sitemap, `robots.txt` and `llms.txt`. | No |
| **Sign-in** | **Customers: no code** (since 11-Dec-2026, `SIGNIN_WITHOUT_OTP=true`): a buyer enters name + mobile number and is in straight away. Such sign-ins do not show older inquiry history, so a stranger typing someone's number sees nothing of theirs. **Staff/admin: username + password** ("Staff login (username)" link in the sign-in window). The admin makes staff accounts on `/staff/team` (or the owner runs `C:\BAILEY\Chaman Knit Staff Password.bat` on the office PC); the first admin (username chosen by the owner, kept out of this public repo) is made with `C:\BAILEY\Chaman Knit Admin Password.bat`. 5 wrong passwords lock that account for 15 minutes. **Staff with a mobile number can also use a 6-digit WhatsApp code** from bot3003 (name + number → Continue → code). To put customers on WhatsApp codes too, set `SIGNIN_WITHOUT_OTP=false`. | n/a |

---

## 5. Technology

| Layer | Choice |
|---|---|
| Front end | React 18 + Vite (a single-page app with pre-rendered HTML for SEO pages), plain CSS (`index.css`) |
| Back end | Node.js 24 + Express 4, Mongoose |
| Database | MongoDB 8.0 (self-hosted on the VPS) |
| Web server / HTTPS | Caddy 2.11 (automatic Let's Encrypt certificates) |
| Hosting | MilesWeb VPS "linux" (4 vCPU, 16 GB RAM, 200 GB NVMe), Ubuntu 24.04 |
| Process manager | systemd (`chamanknit`, `mongod`, `caddy`) |
| Optional AI | Google Gemini 2.5 Flash (code ready, **no key set**) |

---

## 6. How a page loads (phone)

```mermaid
sequenceDiagram
  participant Ph as Phone
  participant Ca as Caddy (linux)
  participant Api as Node API
  participant Db as MongoDB
  Ph->>Ca: GET https://chamanknit.com/
  Ca-->>Ph: index.html (header + hero already inside as plain HTML)
  Note over Ph: Hero is visible ~1.5 s (no JavaScript needed)
  Ph->>Ca: CSS, JS, hero photo (phone crop, 66 KB)
  Note over Ph: React starts, replaces the static hero with the live app
  Ph->>Ca: GET /api/products?collection=trending
  Ca->>Api: proxy
  Api->>Db: query
  Db-->>Api: products
  Api-->>Ph: JSON
  Note over Ph: Sections fade in as you scroll (scroll-reveal)
```

---

## 7. Quality targets and current results

Google Lighthouse, mobile, live site, 11-Dec-2026:

| Measure | Before the phone work | Now |
|---|---|---|
| Performance | 78–81 | **91–92** (92–95 before the animations) |
| Accessibility | 92 | **100** |
| Best Practices | 100 | **100** |
| SEO | 100 | **100** |
| First text on screen (FCP) | 2.6–3.0 s | **1.5 s** |
| Main content on screen (LCP) | 3.8–4.3 s | **2.3–2.5 s** |
| Layout shift (CLS) | 0 | **0** |
| Data downloaded on scroll | 2.4 MB (4+ MB with testimonials) | **~0.6 MB** |

Security:
- HTTPS everywhere.
- SSH on the VPS is key-only.
- The firewall allows only ports 22, 80 and 443.
- The API and database listen only on 127.0.0.1.
- Rate limits are counted per visitor IP.
- Sessions use HTTP-only cookies.

---

## 8. Status: what is done and what to do next

### Done (Dec 2026)

**Content**
- All wording updates from the PDF.
- New hero headline and copy.
- FAQ: 8 questions (7 answered).
- Categories copied from the old catalogue.
- Gallery captions.
- Testimonials: 31, YouTube plus 2 videos hosted on the site.
- The firm name is **"Chaman Knit"** everywhere: footer, page titles, About/Contact pages, chat assistant (English and Hindi "चमन निट"), SEO files and SMS guide. "Chaman Knit Wear" is no longer used (54 places changed on 11-Dec).
- The Hindi version kept in step.

**Hosting**
- Moved to its own VPS "linux" with Caddy, MongoDB and systemd.
- chamanknit.com is live with HTTPS.
- new.chamanknit.in redirects.
- Removed from miles.

**Phone**
- Working menu and search, and a filters button in the catalogue.
- Larger text and tap targets.
- Touch-scroll bug fixed.
- Images shrunk (product thumbnails, logos, covers).
- Static hero, and fonts no longer block the first paint.

**Animations**
- Sections fade and rise in on scroll.
- Cards respond to touch.
- The header shows a shadow on scroll.

**Chat assistant (11-Dec)**
- It answers from the WhatsApp bots' training data first, with the bots' own matching logic ported (typos, Hinglish words, "kids nahi, ladies").
- Category answers come with matching products and catalogue buttons.
- Gemini 2.5 Flash-Lite is the fallback; it is switched on with `C:\BAILEY\Chaman Knit Gemini Key.bat`.
- The website's older built-in answers were corrected to match the bots: no courier, no samples, Fair Price Policy.
- "hello" now greets instead of showing the brand HELLO GIRL.

**Look (11-Dec)**
- The logo text ("CHAMAN KNIT" + tagline) uses the same Lora font as the headlines.
- The footer shows the same white-box logo as the header.
- The unanswered FAQ 6 is hidden until its answer is confirmed.

**Security (11-Dec)**
- The demo staff/admin numbers (1234567890, 9876543210) are closed on the live site: `OTP_ALLOW_LIVE_DEMO=false`. Before, the on-screen code let anyone sign in as admin.
- The Guest demo (0000000000, buyer only) stays on through the new `OTP_ALLOW_GUEST_DEMO=true`.
- Checked: there were no admin/staff accounts or sessions, so nothing had been misused.

**WhatsApp login codes (11-Dec)**
- Login codes go out on WhatsApp from **bot3003** (message in English + Hindi, valid 5 minutes). SMS is not needed.
- Path: website (linux) → HTTPS → miles Caddy → bot3003 `/send`. Caddy lets only the linux server's IP in; everyone else gets 403. The bots themselves were not changed.
- Staff/admin/vendor numbers always get a code; customers still sign in without one.
- Protection for the bot's number: no code is sent to customer numbers while customer sign-in needs no code, and at most 60 codes per hour go out site-wide (`OTP_WHATSAPP_HOURLY_LIMIT`). This stops anyone from using the site to make bot3003 message strangers, which could get the number banned.
- Helpers in `C:\BAILEY`:
  - `Chaman Knit Staff Account.bat`: make someone staff/admin (or take it back with "buyer").
  - `Chaman Knit WhatsApp OTP Key.bat`: re-copy bot3003's key to the website (needed only if bot3003's `API_KEY` changes) and send a test message.

**Staff accounts (11-Dec)**
- Staff and admin sign in with a **username + password**. Passwords are stored only as scrypt hashes; nobody, including the server, can read them back.
- The admin page `/staff/team` creates staff, edits name/username/mobile, resets passwords, and switches access off/on. Switching off or resetting a password closes that person's open sessions at once.
- Admin accounts are not changed from the page (so an admin cannot lock themselves out); they use `C:\BAILEY\Chaman Knit Admin Password.bat` on the office PC.
- Staff accounts can also be made, or given a new password, from the office PC with `C:\BAILEY\Chaman Knit Staff Password.bat` (25-Dec). It asks for the username, full name and password (typed twice, hidden). Pressing Enter at the password makes a random 14-character password on that PC and shows it once. It refuses an admin's username, so it can never turn an admin into staff. Made for Jaskirat's staff account; the default username is set inside the bat, not in this public repo.
- Safety: 5 wrong passwords lock the account for 15 minutes; 20 tries per 15 minutes per internet address; a session opened without a code can never carry staff rights.

**Phones and chat (11-Dec)**
- iPhone: the page no longer draws under the notch, status bar or rounded corners (`viewport-fit=cover` removed). On phones the text sits 20px from the edges (was 16px) and the header 16px (was 12px).
- The "Prefer WhatsApp? Get the full catalogue on WhatsApp" line under the hero buttons was removed.
- Hero font (12-Dec): the yellow line "Start running your showroom." is upright Lora like the white line (it was italic, which drew a different "r").
- Hero animation (12-Dec): on page load the gold line cuts through "5 days. 6 markets. Away from home." left to right, line by line, and 1 second after the cut ends the words fade from white to grey (the cut takes 3 s, slowed 3× on the owner's request; once per visit). Phones and computers with "reduce motion" / animations switched off see it already cut.
- Page caching (12-Dec): pages (HTML) are now sent with `Cache-Control: no-cache`, so phones check for a new version on every visit (a tiny "not changed" reply if nothing changed) and a deploy shows at once. Photos still keep for 30 days and `/assets` files for a year.
- The chat answers in the **customer's own language**: Hinglish if they write Hinglish ("saree hai"), Hindi script if they write Hindi, English if English. A message with no clue keeps their earlier language. Items we don't stock get a clear "not in our catalogue" answer with Gents/Ladies/Kids buttons.

**Merge with Jaskirat's work (12-Dec)**
- Jaskirat Singh pushed 7 commits to GitHub `main` after 5-Dec while the December work was done on the live server. Both are now merged on branch `live-site-dec-2026` (not yet deployed or on `main`).
- Kept from Jaskirat: security hardening (timing-safe code check, safer chat links, prompt-injection fencing, request-size caps, security headers, demo staff/admin numbers closed for good), database indexes, homepage sections that load as the visitor nears them, cart/login/chat loading after the page is idle, smaller WebP brand logos, ICO/PNG favicons for Google, local product photos, the shared carousel auto-scroll.
- Kept from December (live): hero, footer, intro video on YouTube, testimonial player, chat in the customer's language, WhatsApp codes, staff accounts, firm name "Chaman Knit".
- Fixed while merging: `siteConfig.js` still had "Chaman Knit Wear" and the old headline; its landing-page list missed `/contact` and `/winter-wear-wholesale-ludhiana` (the build now stops if that list is wrong); hero buttons and `/#section` links landed under the header once sections loaded lazily (they now load all sections first).
- Tested locally: all server tests (Jaskirat's 6 + WhatsApp 15 + staff 30 + chat 15), phone checks in English and Hindi at 360/390px, every landing page, hero animation.

**Live: Jaskirat's Android fixes and the thank-you page (14-Dec)**
- On 12-Dec Jaskirat merged the December branch into `main` himself and added an Android-fix commit; on 14-Dec he added `/thank-you`. His `main` merge had brought back the old `siteConfig.js` ("Chaman Knit Wear", old headline, landing-page list without Contact/Winter wear) and dropped the chat-link guard, so `main` was **not** deployed as is. Instead his two new commits were merged into `live-site-dec-2026` on top of the 12-Dec merge (commits `c831d30`, `c394b45`) and that went live.
- What visitors get: Android scrolling fixes (no sideways page scroll, carousels stop while a finger is on them, sections fade in a little earlier), image fallbacks, stronger API security headers, and the thank-you page.
- Changed on top of his work: staff/admin logins skip the thank-you page and are not counted as ad leads; "Continue" returns the buyer to the product they tapped; the WhatsApp button's message was broken (two `?text=`), fixed; "Signed in" instead of "Account verified" (buyers use no code); Hindi text; long inquiry references wrap on phones; the visit counter accepts the page (it was refused).
- Not taken from his Android commit: `viewport-fit=cover` (removed on 11-Dec for the iPhone notch) and hiding "CHAMAN KNIT" in the header at 601–768px (phones already hide it).
- Tested: server tests 6/6, staff API 30/30, chat 15 cases, phone checks 17/17 in English and Hindi at 360/390px, the thank-you flow (sign-in, inquiry, reload, staff) locally; on the live site the phone checks and the thank-you page.
- The ad conversions are pushed to `dataLayer`, but **no Google Ads / Meta Pixel tag is installed yet**, so nothing is counted by the ad platforms until those tags (IDs from the ads accounts) are added. (Installed 15-Dec: next step 1b.)

### Next steps (in priority order)

| # | Task | Why | Owner |
|---|---|---|---|
| 1 | ~~Get the live version onto GitHub `main`~~ **Done 14-Dec**: `main` was brought up to the live version (31b78ef), then PR #1 (d010e97) was merged and deployed, so `main` = live. PR #2 (ccaf246, category tiles) followed on 15-Dec, and `main` = live again. The ad tags went live on 15-Dec before their PR #4 was merged, and on 18-Dec `main` (b81004c, privacy policy) went live merged with that branch (36f5a73), so live is ahead of `main` until PR #4 is merged. From now on every change goes through a feature branch and a PR into `main` | Keeps Jaskirat's next merge from bringing back old values | Dev |
| 1b | ~~Add the Google Ads / Meta Pixel tags~~ **On live 15-Dec**: Google Tag Manager `GTM-MZ63Q6T7` and Meta Pixel `1158584696927296` on every public page (not staff pages); Meta counts `PageView`, `Lead` and `CompleteRegistration` now. **Left for Chaman Knit / the ads agency:** in GTM, add the Google Ads conversion tags (Conversion ID + Label) on the `generate_lead` / `sign_up` events and publish. Until then Google Ads counts nothing. Details: LLD §2.9 | The thank-you page's conversions now reach the ad platforms | Chaman Knit + agency |
| 1c | ~~Privacy policy page~~ **On live 18-Dec**: `/privacy-policy` (Jaskirat, b81004c; text taken from catelog.chamanknit.in), linked in the footer and listed in the sitemap. The text was corrected the same day to match what the site really collects (PR #5, live 10:45). It says no name, mobile number or email goes to the ad tools, so keep Meta's "Automatic advanced matching" off. Details: LLD §8.6 | Google Ads and Meta both expect a privacy policy on a site that runs their tags | Chaman Knit |
| 2 | **Daily MongoDB backup** (`mongodump` + copy off the server) | Nothing backs up the database today: accounts, inquiries and meetings would be lost | Dev |
| 3 | **Make the first admin**: run `C:\BAILEY\Chaman Knit Admin Password.bat` (type the admin username and password there), sign in through "Staff login (username)", then add staff on `/staff/team`. Later, decide whether customers also get WhatsApp codes (`SIGNIN_WITHOUT_OTP=false`) | No admin or staff account exists on the live site yet, so nobody can open the staff queue, reports or the Staff accounts page. | Chaman Knit |
| 4 | **Turn on Gemini**: create a key at aistudio.google.com (billing on), then run `C:\BAILEY\Chaman Knit Gemini Key.bat` | Until then, questions outside the bots' data get a generic reply. About ₹18 per 1,000 AI replies. | Chaman Knit |
| 5 | **Confirm Sunday hours**: the bots say **8 AM–2 PM**, the website says **7 AM–2 PM** | The chat (bot data) and the page disagree | Chaman Knit |
| 5b | Keep the bot data in step: after the bots' training changes, re-copy `training.json` / `auto_replies.json` and run `node scripts/importBotKnowledge.js`, then deploy (an automatic nightly copy is possible) | The website would otherwise answer from older data | Dev |
| 6 | ~~Switch product photos to the local copies~~ **Done on live 14-Dec-2026** (PR #1, d010e97) | All 1,066 products now use the photos on chamanknit.com: cards, bag, search and chat use the 400px copy, the product page the 640px copy (slightly softer close up than the old 1086px photo). Database backed up first; the switch can be undone. Details and backups: LLD §8.4. The 37 home page category tiles were then moved to the same local copies (PR #2, ccaf246, live 15-Dec), so nothing loads from the old site any more. | Dev |
| 7 | **Fill the remaining content gaps**: FAQ 6 ("mix brands to reach ₹75,000?"); confirm "5 days. 6 markets."; testimonial names/cities; old-FAQ conflicts (founding year, customer count, Sunday hours, WhatsApp number) | Placeholder or unconfirmed text | Chaman Knit |
| 9 | Uptime monitoring and alerts (site down, certificate, disk) | Nobody is told if the site goes down | Dev |
| 10 | Clean-ups: delete unused PNG logos and old Vercel files, and reseed or retire the old Vercel/Atlas copy | Less confusion | Dev |
