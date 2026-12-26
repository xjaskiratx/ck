# Chaman Knit Website: Low-Level Design (LLD)

*As of 11 December 2026. Read [HLD.md](HLD.md) first for the big picture.*

This is the developer's map: where each piece of code lives, how it works, how to run, deploy and roll back, and the detailed plan for the next pieces of work.

---

## 1. Repository layout (`ck/`)

```
ck/
├── client/                    React 18 + Vite front end
│   ├── index.html             Page shell: fonts (non-blocking), hero image preloads
│   ├── scripts/build-seo.js   After `vite build`: static HTML pages, sitemap, robots, llms.txt
│   ├── scripts/make-product-thumbs.py   400px card copies of the product photos (Python + Pillow; §8.4)
│   ├── public/                Static files served as-is (images, videos, logos)
│   │   └── product_images/    1,253 product photos, 640px (73 MB); thumbs/ = 400px card copies (28 MB)
│   └── src/
│       ├── main.jsx           Entry: page navigation, scroll-reveal, LanguageProvider, <App/>
│       ├── App.jsx            Page switching, homepage sections, scrolling, modals
│       ├── index.css          All styles (~8.5k lines; phone + animation blocks at the end)
│       ├── components/        UI components (table in §2.2)
│       ├── context/           AuthContext, CartContext, useSavedItems
│       ├── data/              Content and static data (table in §2.3)
│       ├── i18n/              Hindi dictionary and language switching
│       └── utils/             Helpers (table in §2.4)
├── server/                    Node 24 + Express + Mongoose API
│   ├── server.js / app.js     Start-up and middleware/route wiring
│   ├── routes/ controllers/   API endpoints (table in §3.2)
│   ├── models/                Mongoose schemas (table in §3.3)
│   ├── services/              Analytics helpers
│   ├── middleware/http.js     HttpError, asyncRoute, rateLimit, errorHandler
│   ├── data/                  products.json (1,066 items), merchandising.js, source XLSX
│   ├── scripts/               seed + admin scripts (§3.6)
│   └── test/backend.test.js   Integration test (needs CK_TEST_MONGO_URI)
├── docs/                      This file and HLD.md
├── api/dispatch.mjs, vercel.json   Old Vercel deployment (not used by the live site)
└── README.md                  Original project readme
```

Local development: run `npm run dev` from `ck/`. That starts the API on 127.0.0.1:5001 and Vite on localhost:3001, which proxies `/api`.

---

## 2. Front end (client)

### 2.1 Start-up and page switching
1. `index.html` loads.
   - On the homepage, `build-seo.js` has already put the header logo and the full hero inside `#root` as plain HTML, so the phone shows it before any JavaScript runs.
   - Fonts (Lora, Outfit, Noto Devanagari) load non-blocking from Google Fonts. **Never add an `@import` for fonts to `index.css`; it blocks the first paint.**
2. `main.jsx` runs:
   - `installPageNavigation()` handles in-app link clicks with a short (150 ms) page fade.
   - `installScrollReveal()` turns on the animations (§2.5).
   - It renders `<LanguageProvider><App/></LanguageProvider>`.
3. `App.jsx` chooses the page from `window.location.pathname`:

| Path | Renders |
|---|---|
| `/` | Homepage sections (below) |
| `/catalogue` (+ `?category=&subcategory=&q=…`) | `CataloguePage` (sign-in required) |
| `/<brand>/<category>/<art-no>` | `ProductPage` (from `utils/productUrl.js`) |
| `/about-chaman-knit`, `/contact`, `/…-wholesale-ludhiana` | `AboutPage` / `WholesalePage` (content from `data/seoPages.js`) |
| `/staff/inquiries`, `/staff/reports` | Staff pages (staff/admin role); report tabs and the Excel download: §8.7; buyer leads tab: §8.8 |
| `/manage/catalogue` | Vendor/admin catalogue management |

Homepage order:
- `Header`
- `HeroSection`
- `HeroStatsCounter`
- `IntroSection`
- `BrandsSection`
- `HotDealsTrendingSection`
- `CatalogueOverlay` (Shop by Category)
- `GallerySection`
- `VideoTestimonialsSection`
- `LocationSection`
- `FaqSection`
- `Footer`

Below-the-fold sections, pages and modals load lazily with `React.lazy`.

**Scrolling:**
- Desktop uses Lenis smooth wheel scrolling.
- Touch devices (`(hover: none) and (pointer: coarse)`) use native scrolling. A small shim gives the same `scrollTo` API.
- `utils/rubberBand.js` adds an edge bounce. Its listeners are passive.
- `App.jsx` sets `html.page-scrolled` for the header shadow.

### 2.2 Components

| File | Role |
|---|---|
| `Header.jsx` | Logo, search box with suggestions, desktop nav, language toggle, account and wishlist buttons, and the phone ☰ drawer (`<dialog id="mobile-nav-drawer">`: Catalogue, About, Contact, Account, Wishlist, Language). |
| `BrandLogo.jsx` | Header logo lockup. |
| `HeroSection.jsx` | Full-width family photo (`<picture>`: phone crop ≤600px, otherwise 1200/1600w) with the headline, copy and two CTAs on top (the "Prefer WhatsApp?" line was removed on 11-Dec). **Mirrored in `build-seo.js` (`homeShell`); change both together.** |
| `HeroStatsCounter.jsx` | One-line numbers band (40 / 500+ / 12,700+ / 26 / 664) with a count-up. |
| `IntroSection.jsx` | Showroom video: a YouTube facade (thumbnail) that loads `youtube-nocookie` on tap. |
| `BrandsSection.jsx` | Men/Women/Kids logo carousels (`data/brands.js`, WebP logos). |
| `HotDealsTrendingSection.jsx` | "Trending Now" product row (`useCatalogueCollection('trending')`). |
| `CatalogueOverlay.jsx` + `CategorySection.jsx` | Shop by Category tiles (`data/homeCategories.js`), linking to `/catalogue?category=&subcategory=`. |
| `ProductCard.jsx` | Product card. Shows the 400px copy via `productThumb()` (`utils/productImage.js`): `/product_images/thumbs/…` for local photos, the old site's `_th.webp` for `catelog.chamanknit.in` photos. If that fails it tries the full photo, then `/men1.webp`. |
| `GallerySection.jsx` | Showroom photo carousel (`public/facility_photos`, with `-720.webp` phone copies). |
| `VideoTestimonialsSection.jsx` | 31 retailer videos (`data/testimonialMedia.js`): 2 site MP4s and 29 YouTube. The dialog player has ±10 s seek buttons. |
| `LocationSection.jsx` | Map, phone, address, `info@chamanknit.com`, hours. |
| `FaqSection.jsx` | 8 FAQs from `data/seoPages.js` (FAQ 6 is still `[ANSWER]`, so it is hidden from the schema). |
| `Footer.jsx` | Link columns (two columns on phones) and the registered name "Chaman Knit". |
| `CataloguePage.jsx` | Filters (accordion; on phones behind a "Filters (n)" button), product grid, search, paging. |
| `ProductPage.jsx` / `ProductModal.jsx` | Product detail and related items. |
| `AuthModal.jsx` | Sign-in window: customer name + mobile (Continue), WhatsApp code step, and "Staff login (username)" with username + password. The account card links admins to `/staff/team`. After a **buyer** signs in (`finishSignIn`) the page goes to `/thank-you`; staff/admin logins stay where they are. |
| `ThankYouPage.jsx` (+ `ThankYouLanding` in `App.jsx`) | `/thank-you` (Jaskirat, 14-Dec): the page after a buyer signs in or sends an inquiry bag, for Google Ads / Meta conversions. Reads `sessionStorage.ck_thank_you_context` (event, conversion id, inquiry reference, item count, return path; no phone or name in the URL). Buttons: Continue (back to the product the buyer tapped, or the page they were on; else the catalogue), Home, WhatsApp (text carries the inquiry reference). Never refreshes itself. `noindex, nofollow`. |
| `StaffTeamPage.jsx` | `/staff/team`, admin only: add staff, edit / reset password, disable / enable access. |
| `CartDrawer.jsx`, `InterestModal.jsx`, `InquiryHistory.jsx` | Wishlist / inquiry bag, inquiry form, past inquiries. |
| `AssistantWidget.jsx` | Chat bubble UI for `/api/assistant/chat`. |
| `Staff*Page.jsx`, `CatalogueManagementPage.jsx`, `StaffDateFilter.jsx` | Staff and vendor tools. |
| `SectionDotsTracker.jsx` | Side dots showing the current section. |
| `AboutPage.js`, `WholesalePage.js` | Written with `createElement` (not JSX) so `build-seo.js` can render them in Node. |
| `PrivacyPolicyPage.js` | `/privacy-policy` (Jaskirat, b81004c, live 18-Dec), also written with `createElement`: shown by `WholesaleLanding` in `App.jsx` and pre-rendered by `build-seo.js`; page type `privacy_policy`; linked in the footer. The policy text is English only (the heading, date and buttons have Hindi). See §8.6. |

### 2.3 Data files (`client/src/data`)

| File | Contents |
|---|---|
| `siteConfig.js` | **Small site facts used on every page** (from Jaskirat's 6-Dec split, content updated 12-Dec): `business`, `siteOrigin` (default `https://chamanknit.com`), hero text (`homeHeadingStruck`, `homeHeading`, `homeDescription`), `homePage`/`cataloguePage` titles, and `WHOLESALE_PATHS` (must equal the `wholesalePages` keys; `build-seo.js` stops the build otherwise). Kept small so the main bundle need not load `seoPages.js`. |
| `seoPages.js` | Long copy: wholesale landing pages, About content, FAQs, JSON-LD schema builders. Re-exports everything from `siteConfig.js`. Loaded lazily by `App.jsx` (landing pages) and `pageMetadata.js`. |
| `homeCategories.js` | Category tiles: men 5, women 15, kids 27. The paths are the old site's, but every picture is served locally: 10 category covers from `public/category_covers` (400px copies), 37 product photos from `product_images/thumbs/` (400px), falling back to the 640px photo, then `/men1.webp`. |
| `brands.js` | Brand logo file lists (shown as `.webp`). |
| `testimonialMedia.js` | Testimonials. Covers come from `public/testimonial_covers` (400px copies). |
| `useCatalogueCollection.js`, `products.js`, `inquiries.js` | Data hooks and helpers (the old `products.json` / `dealsMap.json` snapshots were removed in the 12-Dec merge; products come from the API). |

### 2.4 Utilities (`client/src/utils`)
- `api.js`: fetch wrapper (credentials, errors).
- `pageNavigation.js`: in-app links.
- `productUrl.js`: product paths.
- `productImage.js` (14-Dec): `productThumb(src)` gives the 400px copy of a product photo (local `/product_images/x.webp` → `/product_images/thumbs/x.webp`; old site `_lg.webp` → `_th.webp`; any other URL unchanged). `productImageFallback(full)` is the `onError`: full photo once, then `/men1.webp`. Used by product cards, the bag/wishlist drawer, header search results and chat product cards (the last three used to load the 1086px photo for a 44–64px picture). The product page itself shows the full photo.
- `pageMetadata.js`: titles and meta tags.
- `visitAnalytics.js`: page and conversion events.
- `thankYou.js`: `goToThankYou()` stores the context and opens `/thank-you`; `fireAdConversionOnce()` pushes `sign_up` / `generate_lead` to `window.dataLayer` and calls `gtag` / `fbq` if those are on the page (since 15-Dec `fbq` is, `gtag` is not; GTM reads the `dataLayer` copy, §2.9), at most once per conversion id per tab (`sessionStorage.ck_thank_you_fired`), so a reload does not count twice.
- `carouselWheel.js`: horizontal wheel and drag for carousels, plus `attachAutoScroll(el, { speed })` (Jaskirat): slow auto-drift that keeps a sub-pixel position and pauses off-screen, on a hidden tab, on hover/focus and for reduced motion. **A finger on the carousel holds it still** (touchstart → pause; resume 1.2 s after touchend so a fling can finish). Pointer events alone are not enough: the browser fires `pointercancel` as a swipe starts, which used to restart the drift mid-swipe on Android. Category tiles use speed 0.016 (14-Dec, was 0.012).
- **Deferred home sections** (`App.jsx`, `DeferredSection`): Trending, categories, gallery, testimonials, location, FAQ and footer render when the visitor comes within 500px; until then an empty `<section id=… data-deferred-placeholder>` holds the place. Jumping to a section (hero buttons, header links, `/#id` links) sets `loadAllSections`, waits in `whenSectionsSettled` until no placeholder is left and the page height is steady, then scrolls. Cart, login, interest form and chat mount after the page is idle (~1.2 s) or at once when opened.
- `rubberBand.js`: edge bounce.
- `scrollReveal.js`: animations.
- `staffAccess.js`, `inquirySubmission.js`.

### 2.5 Animations (`utils/scrollReveal.js` + end of `index.css`)
- **How it works:**
  - One `IntersectionObserver` (threshold 0.01, root margin `80px 0px -2% 0px`: blocks start revealing just before they scroll in; 14-Dec Android fix, was bottom −6%).
  - A `MutationObserver` on `#root` tags matching blocks with `data-reveal`.
  - It reacts only to added elements, not text changes, so the count-up does not trigger rescans.
- **What animates:**
  - Section headers, stats cells, video, brand rows, cards, gallery, testimonials, location card, FAQ items, footer columns, catalogue cards, and wholesale page sections.
  - Selectors are in `TARGETS`.
  - The hero is deliberately **not** revealed by this script, because it is the LCP element. Its only animation is the strike cut (below), which never hides the text.
- **Motion:**
  - Fade + rise 26px (18px on phones) over 0.75 s, ease-out.
  - Blocks that arrive together are staggered by 70 ms (max 6 steps).
  - Hiding is instant (`transition: none`); only the reveal transitions.
  - Afterwards the helper attributes are removed, so each component's own hover and tap transitions keep working.
- **Disabled** with `prefers-reduced-motion`, without JavaScript, and in print.
- **Extras (CSS):**
  - Touch press-in on cards (`scale(.97)`).
  - Desktop hover lift on category tiles.
  - Header shadow when `html.page-scrolled`.

### 2.6 Languages
`t('English text')` looks up `i18n/hindi.js` by the **lower-cased English string**. When you change English text:
1. Add the new lower-cased key with its Hindi.
2. Remove the old key.

If a key is missing, the English text is shown. The language is stored in `localStorage.ck_language`.

### 2.7 Styling notes
- Everything is in `index.css`. Many older mobile rules are scattered through it. The **last blocks** ("Phone polish", "Catalogue on phones", "Smooth animations") hold the current phone rules and win by order.
- **Do not set `overflow-x: hidden` on `body`.** It made `body` a scroll box and, with `overscroll-behavior: contain`, phones could not scroll. `body` uses `overflow-x: clip`, and since 14-Dec `html` too (`hidden` first as a fallback for old browsers, then `clip`).
- The header's "CHAMAN KNIT" name hides at ≤600px (`.header .logo-text-group`); between 601 and 768px it stays (Jaskirat's 16e7b74 hid it there too; not taken, the search bar has room).
- Main breakpoints: 1024, 900, 768 (phone header), 600 (phone layout), 480, 430.
- **iPhone edges (11-Dec-2026):** `index.html` has no `viewport-fit=cover`, so iPhone Safari keeps the page inside the safe area. Do not add it back without also padding the fixed header with `env(safe-area-inset-*)`. (Jaskirat's Android commit 16e7b74 re-added it; it was taken out again on 14-Dec, commit c394b45.) Phone side margins come from `--mobile-content-gutter` (20px at ≤600px; set in the last "iPhone edges" block); the header uses 16px and staff pages 16px.

### 2.8 Build (`npm run build` in `client/`)
1. `vite build` builds into `client/dist`. Chunks: `index`, `vendor-react`, `vendor-lenis`, and lazy pages.
2. `scripts/build-seo.js` then writes:
   - `index.html` with the static `homeShell` (header logo + hero) and SEO links;
   - static HTML for `/catalogue`, the wholesale pages and `/about-chaman-knit`, plus `noindex` shells for staff pages and `/thank-you` (`thank-you.html`, served by Caddy's `try_files {path}.html`);
   - canonical and OG tags, JSON-LD (business, website, FAQ, breadcrumbs);
   - `sitemap.xml`, `robots.txt`, `llms.txt`.
3. **Set `VITE_SITE_URL=https://chamanknit.com`** when building for production. It is used for canonical URLs and the sitemap.

---

### 2.9 Ad tags (live 15-Dec-2026)
One inline script at the end of `<head>` in `index.html`, so every page `build-seo.js` writes has it:
- **Google Tag Manager `GTM-MZ63Q6T7`.** The Google Ads tags are set up inside GTM (tagmanager.google.com), not in the code.
- **Meta Pixel `1158584696927296`** (code from Konnect Media): `PageView` on every page load.
- **Not on `/staff`, `/admin` or `/manage` pages:** no `dataLayer` and no `fbq` there.
- `dataLayer` (with the `gtm.js` start event) and the `fbq` queue are created at once, so nothing pushed early is lost. `gtm.js` and `fbevents.js` are only added after the page's `load` event, to keep them out of the first paint.
- **No `gtag()` on the page.** GTM reads the `dataLayer` events, and a gtag copy of the same event could count a lead twice. The snippet first sent for Google Ads was the gtag style (`gtag('js', …)` plus a `gtm.js` link); the standard GTM start event is used instead.
- No `<noscript>` image/iframe fallbacks. The conversions need JavaScript anyway, and without JavaScript those fallbacks would mostly count bots.

Conversions are sent from `/thank-you` by `utils/thankYou.js`, once per conversion id per tab:

| What the buyer did | `dataLayer` event (GTM trigger) | Meta event |
|---|---|---|
| Sent an inquiry bag | `generate_lead`; `lead_type: inquiry`, `transaction_id` = inquiry reference | `Lead`, event id = conversion id |
| Signed in | `sign_up`; `lead_type: signin`, `transaction_id` | `CompleteRegistration` |

**Still to set up in GTM.** Google Ads counts nothing until this is done and the container is published; on 15-Dec the container (version 1) had no tags:
- a Conversion Linker tag on All Pages;
- one Google Ads Conversion Tracking tag per conversion action (Conversion ID + Label from Google Ads), on a Custom Event trigger (`generate_lead` or `sign_up`), with Transaction ID = Data Layer Variable `transaction_id`.

**Meta settings, not site code** (Events Manager → the pixel → Settings): "Automatic events" sends button clicks and page data; "Automatic advanced matching" sends hashed phone numbers typed into forms. Decide whether to keep them on.

**Checks (15-Dec).** Ad hits were answered locally by the test browser, so nothing was sent to Meta or Google.
- On a copy of the live setup:
  - ad checks 27/27:
    - home, catalogue and a wholesale page: GTM loads, one Meta `PageView`, both scripts start after `load`, no `gtag`, no errors;
    - staff, admin and manage pages: no tags;
    - thank-you (inquiry and sign-in): one `dataLayer` event and one Meta event with the event id, none again on reload;
  - home page checks 17/17 in EN 390 and HI 360;
  - thank-you flows 18/19. The one miss: the test buyer's bag still held an item from an earlier run, the "bag not emptied" item in §6.
- On live after the deploy: ad checks 20/20 (the thank-you part was not run on live, so no test lead reached the staff reports); home page 17/17 in EN 390 and HI 360; category tiles 10/10.

**Speed.** Home page, 4x slower CPU, ~4G, median of 3 runs:
- LCP 3.76 s with the tags and 3.75 s without.
- After `load`, the two scripts add about 0.8 s of main-thread work: blocking time 1.41 s with the tags, 0.58 s without. GTM grows as tags are added to it.

## 3. Back end (server)

### 3.1 Request pipeline (`app.js`)
1. `trust proxy = 1` (14-Dec, was `loopback`): exactly one proxy sits in front (Caddy on the server, which replaces `X-Forwarded-For`; or Vercel's edge for Jaskirat's demo), so the visitor IP is taken from that one hop and rate limits count per visitor. Safe here because Node listens on 127.0.0.1 only.
2. `/api`: request id, security headers (`nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy: default-src 'none'`), and an **origin check** (the `Origin` must be in `CLIENT_URL`, comma-separated; live: `https://chamanknit.com,https://www.chamanknit.com,https://45-199-139-121.sslip.io`). Rate-limit counters reset when a window ends or 10,000 addresses are held.
3. CORS (credentials), then JSON body (64 KB max).
4. `GET /api/health` → `{"status":"healthy"}`, or 503 when the database is down.
5. Database-ready guard, then the routes (§3.2), then a 404, then `errorHandler`.

### 3.2 Endpoints

| Method + path | Auth | What it does |
|---|---|---|
| `GET /api/products` | public (preview) / user | List and filter products. `collection=trending` works without sign-in. |
| `GET /api/products/facets` · `/suggestions` · `/resolve` · `/:id` | user | Filter options, search suggestions, URL resolving, product detail |
| `POST /api/auth/otp/request` · `/otp/verify` | public | Code sign-in, code sent on WhatsApp (§3.4) |
| `POST /api/auth/quick-signin` | public | Buyer sign-in without a code (only when `SIGNIN_WITHOUT_OTP=true`); 428 for staff/admin/vendor numbers (§3.4) |
| `POST /api/auth/password-login` | public | Staff/admin `{username, password}` sign-in (§3.4a). 20 per 15 min per IP; 5 wrong → account locked 15 min |
| `GET/POST /api/manage/staff` · `PATCH /:id` | admin | List admin+staff accounts; create staff; edit name/username/mobile, reset password, `disabled` on/off (staff only) |
| `GET /api/auth/session` · `POST /logout` | session | Current user, log out |
| `GET/PUT /api/auth/buyer-profile` | user | Buyer business profile |
| `GET/PUT/DELETE /api/wishlist[/:id]`, `/api/cart[/:id]` | user | Saved items (wishlist and inquiry bag) |
| `POST /api/inquiries` · `GET /api/inquiries` | user | Send / list own inquiries (rate-limited 20 per 15 min) |
| `GET /api/staff/inquiries` · `PATCH /:id` | staff/admin | Inquiry queue, status updates |
| `POST /api/assistant/chat` | public | Chat assistant (§3.5), 60 per minute |
| `POST/GET /api/assistant/meetings` | user | Book / list meetings |
| `POST /api/analytics/events` · `GET /reports` | public / staff | Visit tracking, reports. A `page_view` must name a known page type (`services/visitAnalytics.js` `pageTypes`: home, catalogue, product, wholesale_guide, contact, thank_you, privacy_policy), otherwise 400. Add the type there when a new page calls `trackPage()`. |
| `/api/manage/catalogue/vendors|brands|categories|products` | vendor/admin | Vendor-owned catalogue CRUD |

### 3.3 Data model (MongoDB database `chamanknit`)

| Model | Purpose |
|---|---|
| `Product` | 1,066 catalogue items (brand, title, art no, category/subcategory, price, `img`/`images` paths under `/product_images/` (local copies since 14-Dec; before that URLs on `catelog.chamanknit.in`), merchandising tags) |
| `User` | Accounts: phone, name, role (`buyer`, `staff`, `admin`, `vendor`), verifiedAt, demo expiry. Staff login fields: `username` (unique, sparse, lowercase), `passwordHash` (scrypt, `select: false`), `failedLogins`, `lockedUntil`, `lastLoginAt`, `disabled`. Username-only accounts keep the placeholder phone `login:<username>` (shown as empty). |
| `Session` | Session token hash + expiry (cookie `ck_session`, HTTP-only) |
| `OtpChallenge` | Pending OTP: HMAC digest, attempts (5), resend time, expiry |
| `WishlistItem`, `CartItem` | Saved items per user |
| `Inquiry` | Buyer inquiries (status: pending, reviewed, quoted, samples_dispatched) |
| `Meeting` | Showroom visit / video call / phone call bookings |
| `Visit`, `BuyerAnalytics` | Analytics (with retention windows) |
| `Vendor`, `Brand`, `CatalogueCategory` | Vendor-owned catalogue |

### 3.4 Sign-in (OTP)
- **Request:**
  1. The number is normalised to `+91…`.
  2. A 6-digit code is created and stored as an HMAC (`OTP_SECRET`).
  3. **Delivery (`deliverCode`), live since 11-Dec-2026: WhatsApp through bot3003.**
     - `POST OTP_WHATSAPP_URL` (`https://bot3003.45-195-243-26.sslip.io/send`) with header `X-API-Key: OTP_WHATSAPP_KEY` (= `API_KEY` in `C:\bot3003\.env` on miles).
     - Body `{number: "91XXXXXXXXXX@s.whatsapp.net", message}`; the message is English + Hindi, with the code in `*bold*`.
     - The miles Caddy block for that host proxies only `/send`, and only from `45.199.139.121`; anything else gets 403. Backup: `C:\caddy\Caddyfile.bak-20261211-170207`.
     - If WhatsApp is offline the bot queues the message and answers `queued: true`; the response passes `queued` through.
     - If WhatsApp fails and the SMS webhook is set, the code goes by SMS instead: POST `{phone, code}` to `OTP_WEBHOOK_URL` with `Bearer OTP_WEBHOOK_TOKEN`.
     - Failure: the challenge is deleted and the answer is 502 "Could not deliver the code. Try again." (a new code can be asked at once). The log line `[otp] WhatsApp delivery to xxxxxx1234 failed: …` masks the number.
     - With neither channel set, real numbers get 503 "Code delivery is unavailable."
  4. **Guards for the bot's number:**
     - While `SIGNIN_WITHOUT_OTP=true`, numbers whose role is `buyer` (including unknown numbers) get 400 and nothing is sent. Only staff/admin/vendor accounts receive codes.
     - At most `OTP_WHATSAPP_HOURLY_LIMIT` (default 60) WhatsApp codes per hour site-wide (in memory; it resets on restart). Also 12 requests per 15 min per IP, and 30 s between codes for one number.
  5. The response is `{resendAfter: 30, channel: 'whatsapp'|'sms'}`. `AuthModal` then says "we sent on WhatsApp to xxxxxxxx01".
- **Verify:** the code is checked (5 attempts), the user is upserted as a buyer, a session is created, and the cookie is set.
- **Demo Guest:**
  - Number `0000000000`, always the `buyer` role.
  - The code is shown on screen.
  - The session is short and tied to the browser.
  - It is enabled by `OTP_ALLOW_GUEST_DEMO=true` (or by `OTP_ALLOW_LIVE_DEMO`, or by the local test mode).
  - Keep it on until SMS is connected; otherwise nobody can sign in.
- **Demo staff/admin numbers:**
  - `1234567890` (staff) and `9876543210` (admin).
  - They work only when `OTP_ALLOW_LIVE_DEMO=true`, or in local development with `OTP_ALLOW_TEST_CODE=true`.
  - **Never turn `OTP_ALLOW_LIVE_DEMO` on for a live site:** anyone could sign in as admin. It was switched off on 11-Dec-2026.
- **Staff/admin username + password (§3.4a, live since 11-Dec-2026):**
  - `POST /api/auth/password-login {username, password}`. The username is lowercased. scrypt runs even for unknown usernames, so timing does not show which names exist.
  - Wrong password: 401 "Wrong username or password." 5 wrong in a row: `lockedUntil` = +15 min (429). A correct login or an admin password reset clears it.
  - `disabled` accounts get 403 (only with the right password). `loadSession` ignores disabled accounts, so their open sessions stop working at once.
  - `loadSession` also never gives staff/admin/vendor rights to a `verified: false` (quick sign-in) session.
  - Admin page `/staff/team` (`StaffTeamPage.jsx`) → `routes/staffAccountRoutes.js` (`/api/manage/staff`, admin only). It changes **staff** only; admin rows are read-only. Creating staff with the mobile number of an existing customer account turns that account into staff and closes its sessions.
  - Password reset or disable closes all that account's sessions. Logs: `[auth] password sign-in: <username>`, `[staff] <admin>: created staff <username>` / `<username>: password, disabled …`. Passwords are never logged.
  - First admin / admin password change: `scripts/setPassword.js <username> admin|staff ["Full Name"]` with the password on stdin (never on the command line). The owner runs `C:\BAILEY\Chaman Knit Admin Password.bat` (hidden input twice; the default username is set inside the bat and is deliberately not written in this public repo).
  - Staff username + password from the office PC: `C:\BAILEY\Chaman Knit Staff Password.bat` (25-Dec-2026). It runs the same `scripts/setPassword.js <username> staff "Full Name"` as user `chamanknit`, with the password on stdin. First it looks the username up and stops if that account is an admin, so it never turns an admin into staff. If the password input is left empty, the office PC makes a random 14-character password (no look-alike letters) and shows it there once. The default username is set inside the bat, not in this repo.
  - Hashing: `services/password.js` (scrypt N=16384, r=8, p=1, 16-byte salt, 64-byte key; min 8, max 200 characters).
- **Real staff/admin accounts by mobile number:** `server/scripts/setAccountRole.js +91XXXXXXXXXX staff|admin|vendor|buyer ["Full Name"]`.
  - With a name it creates the account if the number has none; without a name the account must already exist.
  - On the live server the owner runs `C:\BAILEY\Chaman Knit Staff Account.bat` (asks number, role, name; runs the script as user `chamanknit`). `buyer` takes staff access away.
- **Sign-in without OTP** (`SIGNIN_WITHOUT_OTP=true`, live since 11-Dec-2026):
  - `GET /api/auth/session` returns `signin: { otp: false, channel: 'whatsapp' }`, so `AuthModal` shows **Continue** instead of **Send OTP**.
  - **Continue** calls `POST /api/auth/quick-signin {name, phone}`, which is buyers only:
    - existing staff/admin/vendor numbers get **428**; `AuthModal` then calls `/otp/request` itself and shows the code step (WhatsApp code). With no delivery channel set they get 403;
    - the Guest and demo numbers are refused (400);
    - an existing buyer's name is never overwritten (`$setOnInsert`);
    - rate limit: 20 per 15 min per IP.
  - New accounts get `otpVerified: false`; the session gets `verified: false`, and the user's `phoneVerified: false` makes the account card say "Signed in" instead of "OTP Verified".
  - `GET /api/inquiries` from such a session lists only inquiries sent since that sign-in, never older history.
  - Wishlist and bag are shared with the number's account.
  - To return to OTP: set `SIGNIN_WITHOUT_OTP=false` and restart. Existing sessions keep working until they expire (7 days).

### 3.5 Assistant (`routes/assistantRoutes.js`)
**Reply language (11-Dec-2026):** `replyStyle()` picks the customer's own language, not the site switch:
- Devanagari in the message → `hi`; Roman Hindi words (`HINGLISH_WORDS`: hai, kya, nahi, chahiye, ji, ka/ke/ki…) at least half as many as English function words → `hinglish`; English words → `en`.
- No clue in the message (e.g. "sweaters under 600") → the style of the customer's last 3 messages → else the site language.
- Every built-in reply has three versions through `tr(en, hi, hinglish)`.
- The bots' answers are mostly Hinglish, a few English. If a bot answer's language differs from the customer's and the website has a topic reply for the message, the topic reply in the customer's language is used instead.
- Hinglish words and fillers (`isFillerWord`) are ignored by the product search, so "sweater hai kya" searches "sweater".
- `notFoundItem()`: a short availability question ("saree hai", "jeans milegi?", "do you have sarees") with nothing found → "\"saree\" hamare catalogue me nahi mila…" with Gents/Ladies/Kids buttons.
- `AssistantMiss.language` can be `hinglish`. The AI prompt is told the customer's language.

Flow for each `POST /api/assistant/chat` message (built 11-Dec-2026):
1. **Turn cap.** After 6 turns the assistant nudges towards WhatsApp; after 8 it hands over to WhatsApp with the chat context prefilled.
2. **Fixed intents:** meeting booking, category list, viewing the bag or wishlist, and follow-ups on products already shown ("price of the first one").
3. **Small talk** (`SMALL_TALK`: hi, hello, thanks, bye, ok). It goes to the website's own greeting, before the product search.
4. **Bots' knowledge** (`services/botKnowledge.js`, a port of the WhatsApp bots' matcher in `C:\bot3006\baileys_server.js`). It is skipped for wishlist/bag actions.
   - **Category answer:** section (Gents/Ladies/Kids) + category → rate range, brands, size, fabric or colour. Without a section, all sections are listed. It comes with up to 4 matching products and catalogue buttons.
   - **Direct answer:** important words cover at least 70% of a training question (typo-tolerant), or the whole text is ≥85% similar.
   - **Keyword rule:** `exact`, `word` or `smart` (typo-tolerant), weighted by priority (×80).
     - A long message matched by a single loose keyword is "weak". It goes to the AI first and is used only if the AI is off.
5. **Product search / wishlist and bag actions / WhatsApp escalation / topic replies:** as before. The topic texts were aligned with the bots: no courier, no samples, Fair Price Policy, road or railway transport.
6. **AI fallback** (`services/aiClient.js`):
   - Gemini **2.5 Flash-Lite** (`AI_MODEL` can override it), with the key in the `x-goog-api-key` header.
   - System instructions carry the business facts and rules: same language style as the customer, no invented prices.
   - The message carries the 4 closest knowledge Q&As, the weak keyword answer and the matching products.
   - Temperature 0.3, max 350 output tokens, timeout 8 s. Token counts are logged (`journalctl -u chamanknit | grep aiClient`).
7. **Fallback:** the weak keyword answer, then the generic reply. If products were found, the reply is "Here are the matching styles 👇".

Every answer that did not come from the knowledge is saved in `AssistantMiss`:
- phone-like numbers are masked;
- entries are kept for 180 days.

`GET /api/assistant/misses` (staff/admin) lists the most-asked of the last 30 days, for adding to the bots' training.

Response fields used by `AssistantWidget.jsx`:
- `reply`: WhatsApp-style `*bold*` and links are rendered as bold text and clickable links.
- `products`, `links` (`[{label, href}]` buttons), `exploreUrl`/`exploreLabel`, `whatsappUrl`, `actions`.

**Knowledge data:**
- Source: `server/data/bot-knowledge/source/*.json` (copies from VPS miles).
- `scripts/importBotKnowledge.js` builds `server/data/bot-knowledge/knowledge.json` (543 rows, 53 rules, 717 vocab).
- Web adaptation:
  - old site links become `chamanknit.com/catalogue`;
  - WhatsApp number menus become Men/Women/Kids buttons;
  - "*designs* likhein" commands become a catalogue button;
  - every form of the shop address ("Police Station Div No 4", "Divison", the short form, "316, Daresi Road") becomes the postal address `ADDRESS` (since 18-Dec-2026);
  - call-back promises become a WhatsApp button.
- Left out: the bank account answer, the old-site login answers and the bots' greetings.
- `FACT_OVERRIDES` align numbers with the website: since 1985, 40+ years, 12,700+ customers.

**Refresh:**
```
scp miles:C:/bot3006/training.json miles:C:/bot3006/auto_replies.json server/data/bot-knowledge/source/
node server/scripts/importBotKnowledge.js
```
Then deploy the server and restart `chamanknit`.

### 3.6 Scripts and data pipeline

```
server/data/chamanknit-listings-2026-11-12.xlsx
      └─ scripts/processListings.py ─→ server/data/products.json (1,066 items)
                                         └─ scripts/seedCatalogue.js ─→ MongoDB products
server/data/merchandising.js ─→ scripts/seedMerchandising.js ─→ trending / homepage collections
scripts/setAccountRole.js   set staff/admin/vendor role for a phone number (creates the account when a name is given)
scripts/setPassword.js      create an admin/staff username + password account, or set its password (password on stdin)
scripts/analyticsReport.js  print analytics report
scripts/switchProductImages.js  point live products' img/images at the local photos (dry run by default; --apply, --rollback; §8.4)
```

**Do not run `seedCatalogue.js` on the live database to change photos.** It `$set`s every field from `products.json`, so it would overwrite prices, ranks and staff edits made since seeding. Use `switchProductImages.js`, which changes only `img` and `images`.

### 3.7 Environment (`server/.env`, never commit it)

| Variable | Live value / note |
|---|---|
| `NODE_ENV` | `production` |
| `HOST` / `PORT` | `127.0.0.1` / `4010` |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/chamanknit` |
| `CLIENT_URL` | `https://chamanknit.com,https://www.chamanknit.com,https://45-199-139-121.sslip.io` |
| `OTP_SECRET` | random 64 hex characters (generated on the server, never printed) |
| `OTP_ALLOW_TEST_CODE` | `false` |
| `OTP_ALLOW_LIVE_DEMO` | `false` (**never `true` on live**: it opens the demo admin/staff numbers) |
| `OTP_ALLOW_GUEST_DEMO` | `true` (Guest demo sign-in until SMS is connected) |
| `SIGNIN_WITHOUT_OTP` | `true` since 11-Dec-2026 (buyers sign in with name + number; `false` puts customers on WhatsApp codes too) |
| `OTP_WHATSAPP_URL` | `https://bot3003.45-195-243-26.sslip.io/send` (since 11-Dec-2026) |
| `OTP_WHATSAPP_KEY` | bot3003's `API_KEY`, copied by `C:\BAILEY\Chaman Knit WhatsApp OTP Key.bat` (never printed). Re-run it if bot3003's key changes. |
| `OTP_WHATSAPP_HOURLY_LIMIT` | not set, so 60 codes per hour |
| `OTP_WEBHOOK_URL` / `OTP_WEBHOOK_TOKEN` | empty, so SMS is not connected (WhatsApp is used) |
| `GEMINI_API_KEY` | empty, so there is no AI fallback. The owner sets it with `C:\BAILEY\Chaman Knit Gemini Key.bat` (hidden input, `.env` backed up, AI test). |
| `AI_MODEL` | optional; default `gemini-2.5-flash-lite` |
| `CK_TEST_MONGO_URI` | for tests only |

Client build variable: `VITE_SITE_URL` (canonical origin). `VITE_API_URL` is optional; leave it empty for the same origin.

---

## 4. Production server: VPS "linux"

| Item | Value |
|---|---|
| Access | `ssh linux`: root@45.199.139.121, key `~/.ssh/linux_ed25519` (password login is off) |
| OS / size | Ubuntu 24.04.5, 4 vCPU, 16 GB RAM, 200 GB NVMe, 2 GB swap, timezone Asia/Kolkata |
| Firewall | ufw: 22, 80, 443 only |
| App | `/srv/chamanknit/app/{client/dist, server}`, owned by the `chamanknit` system user |
| Services | `chamanknit` (systemd, `node server.js`, Restart=always), `mongod` (MongoDB 8.0, 1 GB cache, 127.0.0.1 only), `caddy` |
| Node | `/opt/node` (v24.24, official build) |
| Caddy config | `/etc/caddy/Caddyfile` (local copy in the scratchpad as `Caddyfile.linux`) |

Caddy site blocks:
- `chamanknit.com`: compression, security headers, cache headers, redirects (`/about`, `*.html`); `/api/*` proxied to 127.0.0.1:4010; other paths served from `client/dist` with `try_files {path} {path}.html /index.html`.
  - Cache headers:
    - `/assets/*` 1 year immutable (hashed names);
    - media (`.webp/.jpg/.png/.svg/.ico/.mp4/.webm`) 30 days + stale-while-revalidate;
    - **everything else except `/api` (pages, robots.txt, sitemap.xml, llms.txt) `no-cache`** (`@pages` matcher, added 12-Dec).
  - Before that, HTML had no header, so browsers guessed a freshness time and could show the old page, pointing at deleted asset files, after a deploy. `no-cache` still lets the browser keep the page, but it must revalidate with the ETag every time; an unchanged page costs a 304.
  - Backup before the change: `/etc/caddy/Caddyfile.bak-20261212-112247`.
- `www.chamanknit.com` and `new.chamanknit.in` redirect to `https://chamanknit.com{uri}`.
- `45-199-139-121.sslip.io` serves the same site (a test address that works without DNS).

### 4.1 Deploy the front end (no downtime)

```bash
# on the dev PC, in ck/client
VITE_SITE_URL=https://chamanknit.com npm run build
tar -czf ck-dist.tar.gz -C dist .
scp ck-dist.tar.gz linux:/tmp/
# on the server
cd /srv/chamanknit/app/client
mkdir dist.new && tar -xzf /tmp/ck-dist.tar.gz -C dist.new
rm -rf dist.prev && mv dist dist.prev && mv dist.new dist
chown -R chamanknit:chamanknit dist
```

**Roll back:** `mv dist dist.bad && mv dist.prev dist`. The site as it was before the 14-Dec deploy is kept in `client/dist.before-20261214`. For the photo deploy (14-Dec, 22:52) the old `dist` was renamed to `client/dist.before-photos-20261214-225213` instead of using `dist.prev`, so nothing was deleted. The same was done for the category tiles deploy (15-Dec, 14:04): the old `dist` is `client/dist.before-tiles-20261215-140456`. For the ad tags deploy (15-Dec, 15:17) the old `dist` is `client/dist.before-adtags-20261215-151739`. On 15-Dec the older copies (`dist.before-20261214`, `dist.prev`, `dist.before-photos-20261214-225213`) were deleted. For the privacy policy deploy (18-Dec, 10:34) the old `dist` is `client/dist.before-privacy-20261218-103403`, for the privacy text fix (18-Dec, 10:45) `client/dist.before-privacytext-20261218-104501`, for the address fix (18-Dec, 11:01) `client/dist.before-address-20261218-110135`, and for the address on every page (18-Dec, 11:14) `client/dist.before-address2-20261218-111403`. On 18-Dec the two 15-Dec copies (`dist.before-tiles-20261215-140456`, `dist.before-adtags-20261215-151739`) were deleted at the owner's request; the four 18-Dec copies are kept. For the staff reports deploy (25-Dec, 17:25, Jaskirat's 3a19910, front end only) the old `dist` is `client/dist.before-reports-20261225-172559`. For the buyer leads deploy (26-Dec, 05:47, Jaskirat's 6e76f12 from PR #7, server and front end) the old `dist` is `client/dist.before-leads-20261226-054750`.

### 4.2 Deploy the server code
The server folder is **not a git checkout** (so `git pull` does not apply there); it is a copy of `server/` from a commit, plus `.env` and the gitignored bot-knowledge source.
```bash
# on the dev PC, in ck: only tracked files, so no .env, node_modules or bank/bot source
git archive --format=tar.gz -o ck-server.tar.gz <commit> server
scp ck-server.tar.gz linux:/tmp/
# on the server
cd /srv/chamanknit/app
tar -czf /srv/chamanknit/backups/server-before-$(date +%Y%m%d-%H%M%S).tgz --exclude=server/node_modules server
mkdir -p /tmp/ck-new && tar -xzf /tmp/ck-server.tar.gz -C /tmp/ck-new && cp -a /tmp/ck-new/server/. server/
chown -R chamanknit:chamanknit server
# only when package-lock.json changed:
sudo -u chamanknit npm ci --omit=dev --prefix server
systemctl restart chamanknit && curl 127.0.0.1:4010/api/health
```
New Mongoose indexes are built by the app on start (non-unique, a second or two for this catalogue). **Roll back:** extract the backup `.tgz` over `server/` and restart. Last backup: `server-before-20261225-190217.tgz` (before the buyer leads report, 6e76f12; the three new files were copied on 25-Dec at 19:02 and went live with the restart on 26-Dec at 05:47). Before that: `server-before-20261218-112335.tgz` (before the chat address change, d521cea), `server-before-20261218-103357.tgz` (before the `privacy_policy` page type, b81004c), `server-before-20261214-225213.tgz` (before the photo-switch scripts were added, d010e97), and `server-before-20261214-094912.tgz` (the December server, before Jaskirat's merged code went live).

To see which files a deploy will change, compare md5 sums with line endings stripped (the server copy has some CRLF files from the Windows checkout): `tr -d '\r' < file | md5sum` on both sides.

### 4.3 Day-to-day commands

```bash
systemctl status chamanknit mongod caddy
journalctl -u chamanknit -n 100          # app log
journalctl -u caddy -n 100               # HTTPS / certificate log
mongosh chamanknit                       # database shell
systemctl reload caddy                   # after editing the Caddyfile (validate first: caddy validate --config /etc/caddy/Caddyfile)
```

---

## 5. Testing and checks
- **Server:** `node --test` in `server/`. The big test needs `CK_TEST_MONGO_URI` pointing at an isolated, seeded database; otherwise it is skipped. A fresh local one (used for the 12-Dec merge):

  ```bash
  MONGO_URI=mongodb://127.0.0.1:27017/ck_merge_test node scripts/seedCatalogue.js
  MONGO_URI=mongodb://127.0.0.1:27017/ck_merge_test node scripts/seedMerchandising.js   # homepage/trending ranks
  CK_TEST_MONGO_URI=mongodb://127.0.0.1:27017/ck_merge_test npm test
  ```
- **Phone layout:** check 360px and 390px in English and Hindi.
- **Touch scrolling:** use real touch events (puppeteer CDP `Input.dispatchTouchEvent`). `Input.synthesizeScrollGesture` does not scroll in headless Chrome.
- **Speed:** Lighthouse mobile. While DNS caches are stale, force the right IP:

  ```bash
  npx lighthouse https://chamanknit.com/ --form-factor=mobile \
    --chrome-flags="--headless=new --host-resolver-rules=\"MAP chamanknit.com 45.199.139.121\""
  ```

  Targets: Performance ≥ 90, Accessibility/Best Practices/SEO = 100, CLS ≈ 0.

---

## 6. Known issues and technical debt

| Issue | Impact | Fix |
|---|---|---|
| No database backups | Data loss if the disk or database fails | §8.2 |
| The inquiry bag is not emptied after an inquiry is sent (seen while testing `/thank-you` on 14-Dec; same before) | A buyer's next inquiry repeats the earlier items unless they remove them | Decide with Chaman Knit; if wanted, clear the saved `cart` items after `POST /api/inquiries` succeeds |
| Pictures hot-linked from `catelog.chamanknit.in` | The site broke if the old site went down | Fixed. Product photos were switched to the local copies on 14-Dec (§8.4), and the 37 home page category tiles that used the old site's `_th.webp` files now use the same local 400px copies (PR #2, ccaf246, live since 15-Dec). The site loads no pictures from the old site. |
| Buyers sign in without a code (`SIGNIN_WITHOUT_OTP=true`); WhatsApp codes are used only for staff/admin/vendor | Customer numbers are not proven: leads may be fake, and anyone can use a number's wishlist/bag | When ready, set `SIGNIN_WITHOUT_OTP=false` (customers then get WhatsApp codes too; consider raising `OTP_WHATSAPP_HOURLY_LIMIT`) |
| WhatsApp codes depend on bot3003 and miles | If bot3003 is logged out or miles is down, staff cannot sign in (502) | Check bot3003 in the Bot Manager; an SMS webhook can be added as a second channel |
| Nothing from December committed to git | Work can be lost; no history | Commit |
| Hindi visitors see the English hero for about 0.5 s before React switches it | Small flash | Optionally render a Hindi static shell, or read `ck_language` in an inline script |
| Placeholders: FAQ 6 `[ANSWER]`; unconfirmed "5 days. 6 markets."; testimonial names | Content gaps | Owner to confirm |
| Hindi is missing for several long About-page paragraphs and wholesale-page texts (their keys in `hindi.js` were written for older English wording) | Hindi visitors see some English there | Add `hindi.js` keys for the current English strings |
| Sunday opening time differs: bots 8 AM, website 7 AM | The chat and the page disagree | Owner to confirm, then fix one side |
| Bot answers are Roman Hinglish even when the site is in Hindi (Devanagari) mode | Mixed script for Hindi visitors | Optional: let the AI translate knowledge answers for `language=hi` (costs AI calls) |
| `index.css` is one ~8.5k-line file with many overlapping mobile rules | Hard to change safely | Split by section over time |
| Old PNG logos, Vercel files (`api/`, `vercel.json`), Vercel/Atlas copy | Clutter / stale data | Remove or retire |

---

## 7. Animation and performance rules (keep the site fast)
1. Animate only `opacity` and `transform`. Never animate width, height, top or margin.
2. Do not fade, slide or otherwise hide the hero or anything above the fold on load. The one exception is the struck headline's cut (12-Dec), which is safe because the text is visible from the first paint:
   - `.hero-strike-text` (index.css) is an inline span inside `<s class="hero-title-struck">`. The gold line is its background (`linear-gradient`, `background-size` 0% → 100%), not `text-decoration`, so it can be drawn; on an inline box the background runs across wrapped lines as one strip, so line 1 is cut before line 2. Text colour goes `--hero-ink` → `--hero-muted`.
   - Timing (12-Dec, owner's requests: "3 times slow", then "grey 1 second after the cut"): 0.5 s pause, cut 0.5–3.5 s, text stays white until 4.5 s, then greys over 2.1 s (done at 6.6 s). Line position `--strike-y`: 52.5% of the text box in Lora, 40% in Noto Serif Devanagari (measured to match the browser's own line-through).
   - The static `homeShell` in `build-seo.js` has the same span, so the cut starts before React loads. `HeroSection.jsx` reads the static span's animation time (`getAnimations()`) before React replaces it and passes it as `--strike-head` (negative delay), so the cut continues instead of restarting. It plays once per page load (`is-done` afterwards).
   - `prefers-reduced-motion: reduce` shows the finished state. Windows with "Show animations" off reports reduced motion, so test with puppeteer `emulateMediaFeatures` set to `no-preference` (scratchpad `shooter/strikeanim.mjs`).
3. **Images:**
   - Cards need 400px thumbnails (a phone card is 128–152 CSS px at 2.6–3x density); section photos need 720px phone copies.
   - Always set `width` and `height` and use `loading="lazy"` below the fold.
4. No render-blocking third-party CSS or JS in `<head>`.
5. After a UI change, re-run Lighthouse mobile. If Performance drops below 90, find out why before shipping.

---

## 8. Next work: detailed designs

### 8.1 Demo admin sign-in: done 11-Dec-2026
On the live server:
- `OTP_ALLOW_LIVE_DEMO=false` and `OTP_ALLOW_GUEST_DEMO=true`.
- `accountRoutes.js` reads the Guest switch separately.

Verified:
- `9876543210` returns 503 with no code; `1234567890` is rejected as an invalid number.
- `0000000000` gets a code. Guest signs in as `buyer`, can open the catalogue, and gets 403 on the staff queue.

Backups on the server: `.env.bak-20261211-143958` and `routes/accountRoutes.js.bak-*`.

### 8.2 Database backups
- A daily systemd timer (or cron) at 02:30 IST runs `mongodump --db chamanknit --archive=/srv/chamanknit/backup/ck-$(date +%F).gz --gzip`.
- Keep 14 days.
- Copy each backup off the server (e.g. `scp`/`rclone` to Google Drive or the dev PC).
- Test a restore once with `mongorestore --nsFrom chamanknit.* --nsTo ck_restore_test.*`.

### 8.3 Assistant: answer from the miles bot training data first, AI only as fallback (built 11-Dec-2026; see §3.5. The design below was the plan.)
**Source data** (read-only copies from VPS miles; the newest set is in `C:\bot3006`):
- `training.json`, an object with:
  - `rows` (question/answer rows);
  - `vocab` (synonyms);
  - `fallback` (text, cooldown);
  - `videocall_reply`, `designs_hint`, `winter_months`, `catalog_site`, `use_in_ai`, `enabled`.
- `auto_replies.json`, 59 items with `section`, `match` (`exact` | `word` | `smart`), `priority`, `if_contains[]` (keywords, Hinglish spellings included), `reply`, `faq_q`, and optional `send_folder` / `send_count` / `album_caption` (WhatsApp photo albums).
- `auto_replies.chamanknit.json`: greeting, STOP and menu replies (WhatsApp-only; mostly not needed on the website).

**Design:**
1. **Import step** (`server/scripts/importBotKnowledge.js`):
   - Read the copied files.
   - Convert them to `server/data/botKnowledge.json`, with entries of the form `{id, section, match, priority, keywords[], answer, answerHi?, links[]}`.
   - Adapt replies for the web:
     - drop WhatsApp-only commands ("*design* likh dijiye", "1 dabayein") and photo-folder sends;
     - replace them with catalogue links (e.g. `/catalogue?category=men&subcategory=…`) and buttons;
     - turn `*bold*` into plain text or `<strong>`.
   - Re-run whenever the bots' training changes.
2. **Matcher** (`server/services/knowledgeMatcher.js`):
   - Normalise the message: lower-case, strip punctuation and emoji, and map Hinglish spellings through `vocab` (e.g. "kapda", "fabrik" → fabric).
   - Apply the same match modes as the bots:
     - `exact`: the whole message equals a keyword;
     - `word`: a keyword appears as a whole word;
     - `smart`: a keyword appears as a phrase, or ≥2 keyword tokens are present.
   - Score by `priority`, keyword length and the number of keyword hits.
   - Return the best entry above a threshold.
3. **Order in `POST /api/assistant/chat`:**
   1. turn cap (unchanged);
   2. **actions** (add/remove wishlist or bag, book meeting), unchanged;
   3. **knowledge matcher**: if matched, reply with the stored answer (no AI, no cost) and attach links/buttons;
   4. existing product search (catalogue query);
   5. **AI fallback** only when nothing matched, with the top 3 knowledge entries and matching products passed as context, so it stays on-message;
   6. fixed fallback text ("Maaf kijiye…" + WhatsApp button) if the AI is off or fails.
4. **Provider-agnostic AI client** (`server/services/aiClient.js`):
   - Settings: `AI_PROVIDER=gemini|qwen`, `AI_MODEL`, `AI_API_KEY`.
   - Gemini (`generativelanguage.googleapis.com`) and Qwen (Alibaba Model Studio, OpenAI-compatible endpoint) differ only in the request format.
   - Timeout 7 s; max 200 output tokens; temperature 0.3.
   - Log tokens per reply for cost tracking.
5. **Logging for improvement:** store unmatched questions (text only, no phone numbers) in a collection `AssistantMiss`. Staff reports then show the top unanswered questions, which feed back into the bots' training data.
6. **Tests:** a fixture of 50 real Hinglish questions with expected answer ids. CI fails if the match rate drops.

**Cost** (11-Dec-2026 list prices):
- Qwen-flash: $0.05 / $0.40 per million input/output tokens.
- Gemini 2.5 Flash-Lite: $0.10 / $0.40.

At ~1,650 tokens per AI reply, 10,000 AI replies a month cost roughly ₹115 (Qwen-flash) or ₹180 (Flash-Lite). Most questions are expected to be answered from the training data at no cost.

### 8.4 Switch product photos to the local copies (done on live 14-Dec-2026, 22:52 IST)
**Where things stand:**
- `client/public/product_images/` has all 1,253 photos of the 1,066 products, 640px WebP, named `<productId>_<hash>.webp` (Jaskirat, 12-Dec). `server/data/products.json` points at them.
- Until 14-Dec the live database pointed at `https://catelog.chamanknit.in/uploads/products/<productId>/<hash>_lg.webp`. Since the switch it points at the local copies (see "Live run" below).
- `client/public/product_images/thumbs/` has a 400px copy of each (quality 75, ~23 KB on average, 28 MB in all), made by `client/scripts/make-product-thumbs.py`. Run it again (`--check` only reports) whenever photos are added.

**Mapping check (14-Dec):** the live database (read only) was compared with `products.json` and the files.
- Same 1,066 product ids; every live photo URL has the same product id and hash, in the same order, as its local file. All 1,253 files are used, none is missing.
- Each local photo was compared with the old site's `_th` picture of the same URL (difference hash and pixel difference): all 1,253 are the same picture (worst 12 of 256 hash bits, mean pixel difference under 2/255). Aspect ratios match.

**Size choice:** the memo asked for ~320px. Measured on the live site, a phone card photo is 128 CSS px (360px phone) to 152 CSS px (412px phone), and phones are 2.6–3x dense, so it needs 384–426 real pixels. 320px would look soft on most phones, so the thumbnails are 400px, the same as the old site's `_th` files that cards use today. They are about 20% smaller than those `_th` files and less than half the size of the 640px copies.

**What changes on the product page:** it shows the full photo. Today that is the old site's 1086px `_lg` file. After the switch it is the 640px local copy, which a 3x phone shows at about 1,070 real pixels. Side by side at real pixels it is slightly softer (fine text printed on a photo, hair edges); at normal phone viewing it is hard to tell. To keep full sharpness, copy the 1086px `_lg` originals to the server (outside git, ~290 MB) later and point `images` at them.

**Switch on live (in this order):**
1. Deploy the front end from this branch (§4.1). It works with both the old and the local URLs, so it can go first; `dist/product_images/thumbs/` must be there.
2. Deploy the server code (§4.2). This adds `scripts/switchProductImages.js` and `services/productImageSwitch.js`; the API itself does not change.
3. Back up the database (`mongodump`, §8.2).
4. Dry run on the server, from `/srv/chamanknit/app/server`:
   ```bash
   node scripts/switchProductImages.js --dist ../client/dist
   ```
   Expect "to switch: 1066" (fewer if staff changed photos since seeding; those are listed and left alone).
5. Apply:
   ```bash
   node scripts/switchProductImages.js --dist ../client/dist --apply --backup-dir /srv/chamanknit/backups
   ```
   It writes `product-images-before-<UTC time>.json` with the old URLs first, then updates each product only if its photo is still the planned one. Only `img` and `images` change.
6. Check on a phone: catalogue cards load `/product_images/thumbs/…`, the product page loads `/product_images/…`, no broken pictures, bag and search pictures load.
7. Undo if needed: `node scripts/switchProductImages.js --rollback /srv/chamanknit/backups/product-images-before-<time>.json`. It puts the old URLs back only where the photo is still the local one, so an edit made after the switch is kept.

**Tested 14-Dec on a local copy of the live photo URLs** (`ck_thumbs_test`, with one product changed as a staff edit and one added after seeding):
- The dry run planned 1,065 and left the two alone. A missing thumbnail stops that product from being switched.
- `--apply` changed 1,065 products and no other field. A second run found nothing to do.
- `--rollback` restored the database exactly, except one product edited after the switch, which kept its edit.
- Phone checks (360/390px, English/Hindi) before and after the switch:
  - cards use the small copy; nothing is wider than the screen; no console errors;
  - the product page shows the full photo; bag and search use small copies;
  - a missing small copy falls back to the full photo.

  Also passed: the 17 home-page checks, the 19 sign-in/inquiry/thank-you/staff-code checks, and server tests 7/7.

**Live run (14-Dec-2026, from `main` = d010e97 after PR #1 was merged):**
- Front end deployed (§4.1). The old site was kept as `client/dist.before-photos-20261214-225213`.
- Server code deployed (§4.2). The live server files were first compared with d010e97 (line endings ignored): the only difference was the three new files. Backup: `server-before-20261214-225213.tgz`. No `npm ci` and no restart were needed, because no file the app loads had changed.
- Database backup: `/srv/chamanknit/backups/mongo-chamanknit-before-photo-switch-20261214-225225.gz` (`mongodump --gzip`, all 15 collections; root-only file).
- Dry run: 1,066 to switch, none left alone.
- Apply: 1,066 of 1,066 switched. Old URLs: `/srv/chamanknit/backups/product-images-before-20261214-172253.json` (the name is in UTC). A fingerprint of every other product field was identical before and after. A second dry run found nothing left to do.
- Checks after the switch:
  - all 2,506 photo and thumbnail URLs return 200 `image/webp`, the same size as the build, with the 30-day cache header;
  - phone checks (360/390px, English/Hindi): 21/21 (cards use the 400px copy, ~23 KB each; no full-size photo fetched for cards; a blocked thumbnail falls back to the full photo; no errors; nothing wider than the screen);
  - home page checks: 17/17 in both EN 390 and HI 360;
  - signed in (owner's Chrome, staff account): catalogue 24/24 cards on the small copy, product page shows the 640px photo, search suggestions use the small copy.
  - Not checked on live: the bag drawer, because no buyer account was used (it was checked on the local copy).
- Undo, if ever needed: `node scripts/switchProductImages.js --rollback /srv/chamanknit/backups/product-images-before-20261214-172253.json`.

**Home page category tiles (15-Dec-2026, from `main` = ccaf246 after PR #2 was merged):**
- Front end only (§4.1); no server change, no restart, no database change. Before the swap the new build was compared with live: only the HTML pages, `sitemap.xml` (date) and the renamed JS files differed, no picture. The old site was kept as `client/dist.before-tiles-20261215-140456`.
- Checks on live, on a phone (EN 390 and HI 360):
  - tile checks 10/10: all 47 tile pictures are local (37 product thumbs, 10 category covers) and load at 400px; nothing is requested from `catelog.chamanknit.in`; no errors; a missing small copy shows the 640px photo, and a missing photo shows `/men1.webp`;
  - home page checks: 17/17 in both.

Caddy already sends `Cache-Control: public, max-age=2592000` for `.webp`, so no Caddy change is needed. File names carry the photo hash, so a changed photo gets a new name.

### 8.5 Other small items
- **SMS OTP (optional now that WhatsApp codes work):** as a second channel, pick a provider (e.g. MSG91 or Fast2SMS with a DLT-registered template). Build a tiny webhook that accepts `{phone, code}` and sends the SMS, then set `OTP_WEBHOOK_URL` and `OTP_WEBHOOK_TOKEN`. WhatsApp is tried first.
- **Uptime check:** an external monitor (e.g. UptimeRobot) on `https://chamanknit.com/api/health`, alerting by WhatsApp or email.
- **Hindi static hero:** in `build-seo.js`, also write the Hindi hero. An inline script picks it from `localStorage.ck_language` before first paint.

### 8.6 Privacy policy page (live 18-Dec-2026, 10:34 IST)
- Jaskirat's commit b81004c on `main`: `/privacy-policy` (`PrivacyPolicyPage.js`), the footer link, the sitemap entry, and the `privacy_policy` page type in `server/services/visitAnalytics.js` (without it the page's visit would get a 400).
- `main` did not have the ad tags (PR #4 was not merged yet), so deploying `main` alone would have removed GTM and the Meta Pixel from live. Instead `main` was merged into `feature/ad-tags` (36f5a73, a clean merge) and that was deployed. Server files are the same as b81004c.
- Before the swap:
  - live front end = the 15-Dec ad tags build (same files, same `index.html`);
  - live server files compared with b81004c (line endings ignored): the only difference was `visitAnalytics.js`, and the live copy was the ccaf246 version.
- Deploy: server first (§4.2, backup `server-before-20261218-103357.tgz`, restart, health 200 in 1 s), then the front end (§4.1, old `dist` kept as `client/dist.before-privacy-20261218-103403`). No `npm ci`, no database change.
- Checks on live:
  - `/api/health` 200 healthy; `/privacy-policy` 200 with `no-cache`; listed in `sitemap.xml`;
  - privacy page on a phone (EN/HI at 360 and 390px) 37/37: heading in the right language, 9 sections, contact card, footer link (also from the home page), the visit is accepted (204, no 400), no errors, no failed requests, nothing wider than the screen, one Meta `PageView`;
  - ad tag checks 20/20; home page checks 17/17 in EN 390 and HI 360.
  - The same checks passed on the local copy first (privacy 37/37, ad tags 28/28 including the thank-you conversions).
- **Text corrected the same day** (branch `fix/privacy-policy-text`, 8e13e17, PR #5, built on PR #4; front end deployed 10:45 IST, old `dist` kept as `client/dist.before-privacytext-20261218-104501`). The text from catelog.chamanknit.in did not match this site:
  - it said a hashed IP address is kept: the site keeps none; visit records (`Visit`) use a random ID and are deleted after 3 months (`analyticsWindow.js`);
  - it listed city, first-order budget, "whether you visit Ludhiana", and an account address and order history: now it lists what the forms really ask (sign-in: name and mobile; buying preferences: business type, categories, budget range; enquiry: name, company, email, notes; call/visit booking);
  - new item: chat questions (Gemini fallback; unanswered ones kept 6 months by `AssistantMiss`, phone numbers masked);
  - cookies: the sign-in cookie plus browser storage, and GTM and the Meta Pixel as installed;
  - section 7 asked buyers to email, but no email was shown: the contact card now shows `info@chamanknit.com` (`business.email` in `siteConfig.js`);
  - "Last updated: 18 December 2026" (Hindi key updated).
  - Address (11:01, as Chaman Knit gave it): **B III 316, Near Daresi Ground, Purana Bazar, Ludhiana, Punjab - 141008**, from `business.postalAddress` in `siteConfig.js` (no-break spaces and a word joiner keep "B III 316" and "Punjab - 141008" on one line on phones). It replaced "316, Daresi Road, Street Number 4, near Police Station Div". The policy text stays English only.
  - Same day, 11:14, at the owner's request, the address went on every page (commit d521cea): `business.street` = "B III 316, Near Daresi Ground, Purana Bazar" and `business.postalCode` = 141008, so the location section, the contact page (EN + HI), the Google business schema (`streetAddress`, `postalCode`) and `llms.txt` show it. The map pin and the directions link keep the old search text ("... Police Station Division No. 4 ...") so Google Maps finds the same place.
  - Chat (same commit): the AI prompt and the built-in replies (EN/HI/Hinglish) use the new address, and `importBotKnowledge.js` turns every form of the address in the bots' training into it (§3.5). Live 18-Dec 11:23 with the owner's OK: server code from d521cea (§4.2, backup `server-before-20261218-112335.tgz`, restart, health 200 in 1 s). On live the chat answered 7 address questions (EN, HI, Hinglish) with the new address, and the 15-case chat test still passes. The WhatsApp bots themselves (miles server) still send the old address; their training is not changed from here.
  - Checks on live after the front end swap: address on `/`, `/contact`, `/privacy-policy` in EN 390 and HI 360, no old form, no errors: 18/18; privacy page 37/37; ad checks 20/20; home page 17/17 in EN 390 and HI 360. Locally the chat answered 7 address questions with the new address (25/25 with the pages).
  - Checks: privacy page 37/37 locally and on live (now also: email link present, no "hashed" text); ad checks 20/20 and home page 17/17 (EN 390, HI 360) on live.
- The policy says no name, mobile number or email is sent to the ad tools: true only while Meta's "Automatic advanced matching" stays off (§2.9).

### 8.7 Staff reports tidy-up and Excel download (live 25-Dec-2026, 17:25 IST)
- Jaskirat's commit 3a19910 on `main`, client only: `StaffReportsPage.jsx`, `index.css`, new `utils/reportFormatting.js` and `utils/exportReportsXlsx.js`. No server change and no new package; the page still reads `GET /api/analytics/reports`.
- `/staff/reports` has three tabs (`/staff/reports/traffic-attribution`, `/session-analytics`, `/buyer-demographics`), a from/to date filter, summary cards and sortable tables.
- "Download all (.xlsx)" makes a 4-sheet Excel file in the browser (Summary, Traffic Attribution, Session Analytics, Buyer Demographics), named `chaman-knit-reports_<from>_to_<to>.xlsx`. It uses no library and makes no extra request (`CompressionStream` deflate, plain store as the fallback).
- Deployed per §4.1: built on the office PC, and the build matched live except asset names and the sitemap date. The old `dist` is `client/dist.before-reports-20261225-172559`. No server restart.
- Checks on live, with ad and visit hits held in the test browser: public pages and the signed-out reports page in EN 390 and HI 360, 31/32 (the one miss was the check's own Hindi pattern; the page shows its "प्रवेश करें" sign-in button). Signed-in report pages, with a made-up staff session and report answered inside the test browser: 17/17, and the button said "Downloaded 4 sheets". The export run in Node with made-up data (Hindi, emoji, `<&">`, a control character, empty rows) opens in openpyxl and LibreOffice, both deflate and store. Not yet opened in Microsoft Excel; openpyxl notes that `styles.xml` has no `cellStyles`.
- For later: on 360–390px phones the first table column breaks source names mid-word ("faceboo/k", "instagra/m").

### 8.8 Buyer leads tab (live 26-Dec-2026, 05:47 IST)
- Jaskirat's PR #7 (`feat/buyer-leads-report`, commit 6e76f12). It went live before it was merged, at the owner's request; `main` matches live once PR #7 is merged. No new package and no database migration.
- Server: `services/analyticsReport.js` adds `buyerLeads` to `GET /api/analytics/reports`. The endpoint is still staff/admin only and `private, no-store`, and signed out it answers 401.
  - What it lists: buyer accounts made in the chosen dates (demo accounts only while they last), newest first, at most 2,000.
  - Fields per buyer: name, phone, sign-up time, last sign-in time, OTP flag, sign-up source, buyer profile (business type, budget, categories, city, state), and inquiry and meeting counts. It sends no password hash or other account fields.
- `routes/accountRoutes.js` now sets `lastLoginAt` for buyers too, on OTP sign-in and on quick sign-in. "Last sign-in" stays blank for buyers who have not signed in since 26-Dec. Quick sign-in needs no code, so anyone who types a buyer's number updates that buyer's "Last sign-in".
- Client:
  - New tab `/staff/reports/buyer-leads`, with its own noindex page made by `build-seo.js`.
  - The tab has 5 summary cards and a searchable table with call (`tel:`) and WhatsApp (`wa.me`) links.
  - The Excel download gains a 5th sheet, "Buyer Leads", with the phone stored as text.
  - Summary cards on all tabs are no longer tinted yellow.
- Deploy:
  - Server per §4.2: only the three changed files were copied; the other 45 server files already matched live. Backup `server-before-20261225-190217.tgz`. Restarted on 26-Dec at 05:47 after the owner's yes.
  - Front end per §4.1. The old `dist` is `client/dist.before-leads-20261226-054750`.
- Checks:
  - Server tests: PR #7's own test fails as shipped, because it reads the demographics from the wrong buyer's lead. They are saved on "Test Analytics Buyer" but looked up on the other test buyer. With the lookup corrected, all 7 tests pass on the local test database.
  - Live, with ad and visit hits held in the test browser: public pages and the signed-out reports pages in EN 390 and HI 360 passed 38/38.
  - Live, signed in, with a made-up staff session and made-up leads answered inside the test browser: 33/33. The button said "Downloaded 5 sheets", and the file opens in openpyxl with 5 sheets.
- For later:
  - On 360–390px phones the 11-column leads table squeezes headings to one letter per line and breaks words such as "facebook" and "Retailer". The PR changed table headings from `nowrap` to `normal`.
  - Fix PR #7's test.
