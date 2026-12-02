# Chaman Knit — Luxury Wholesale & Private Label MERN Platform

An enterprise-grade, luxury wholesale knitwear showcase and Request for Quote (RFQ) inquiry portal for **Chaman Knitwear**, Ludhiana, India. Built with a full-stack MERN architecture featuring continuous smooth scrolling, physics-based UI, and an interactive lookbook catalog.

---

## 🏛 Architecture Overview

* **Frontend (`/client`)**: React 18, Vite, Lenis smooth scrolling engine, Matter.js 2D physics tag canvas, responsive video backdrop with dynamic blur-scrubbing.
* **Backend (`/server`)**: Express REST API and MongoDB with Mongoose. Catalogue data, buyer accounts, sessions, and wholesale inquiries are persisted in MongoDB.
* **Orchestration**: Root npm workspace coordinating concurrent dual-tier development.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure and Start Local Development

Start a local MongoDB instance. Copy `server/.env.example` to `server/.env` and set `MONGO_URI` as needed. Generate an OTP secret with `openssl rand -hex 32`. Set `OTP_ALLOW_TEST_CODE=true` only for loopback development to display the generated code in the sign-in modal.

Vite runs on `localhost:3001` and proxies `/api` to Express on `127.0.0.1:5001`.

```bash
npm run seed --prefix server
npm run seed:merchandising --prefix server
npm run dev
```

The seed command upserts products by catalogue ID. Run it again to refresh product data from `server/data/products.json`. MongoDB creates collections and indexes when the server initializes.

For real SMS, set `OTP_WEBHOOK_URL` and `OTP_WEBHOOK_TOKEN`. The delivery endpoint must accept an authenticated JSON POST containing `phone` and `code` and return a 2xx response after accepting delivery. Serve the browser app and `/api` on the same HTTPS origin in production so session cookies work. Bind Express with `HOST` as required by the hosting environment and configure `CLIENT_URL` with the allowed browser origins.

`OTP_ALLOW_TEST_CODE=true` enables the reserved Guest number `0000000000` in local development. Enter it in the regular sign-in form, then select **Send OTP** and **Auto-fill**. When the API also runs with `NODE_ENV=development`, `1234567890` is the only Staff number for the localhost test flow. The API rejects that number outside loopback test mode.

`OTP_ALLOW_LIVE_DEMO=true` enables the reserved Guest number in production. Each demo login creates a separate 24-hour Guest account with its own saved items. Demo guests cannot submit live inquiries, and real phone numbers still require SMS in production.

### 3. Build for Production
```bash
npm run client:build
```

The client build generates crawlable HTML and `sitemap.xml` for the public homepage and wholesale guides. The full catalogue and individual products require a session and stay out of the public sitemap and client build. Set `VITE_SITE_URL` to the public storefront origin when the intended domain serves this site, then submit its sitemap in Google Search Console. The source keyword PDFs are excluded from the build output.

---

## 📡 API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Database readiness |
| `GET` | `/api/products` | Search and filter by `q`, `category`, `brand`, `season`, or `categoryName`. Use `page` and `limit` for pagination. |
| `GET` | `/api/products/facets`, `/api/products/:id` | Filter options and individual products |
| `GET` | `/api/products/suggestions?q=…`, `/api/products/resolve?path=…` | Header search suggestions and product lookup by storefront URL |
| `POST` | `/api/auth/otp/request`, `/api/auth/otp/verify` | Request a code and exchange it for a session cookie |
| `GET`, `POST` | `/api/auth/session`, `/api/auth/logout` | Read and revoke the current session, respectively |
| `GET` | `/api/wishlist`, `/api/cart` | List the signed-in buyer's saved items |
| `PUT`, `DELETE` | `/api/wishlist/:id`, `/api/cart/:id` | Save or remove a product. Cart writes accept an integer `quantity`. |
| `POST`, `GET` | `/api/inquiries` | Submit a wholesale inquiry with an optional `Idempotency-Key` UUID, or list the signed-in buyer's inquiries using `limit` and `before`. |
| `GET`, `PATCH` | `/api/staff/inquiries`, `/api/staff/inquiries/:id` | Staff queue filtered by `status` and `before`, plus revision-checked status and quote updates. |

### MongoDB collections

| Collection | Records and indexes |
| :--- | :--- |
| `products` | Catalogue style, pricing and media. Unique catalogue ID and URL. Category, brand, and season indexes. |
| `users` | Buyer name, unique phone number, and verification timestamp. |
| `otpchallenges` | Per-phone hashed code, remaining attempts, resend window, and TTL expiry. |
| `sessions` | Buyer reference, unique hashed session token, and TTL expiry. |
| `wishlistitems` | Unique buyer and product pair. |
| `cartitems` | Unique buyer and product pair with quantity. |
| `inquiries` | Buyer details, product snapshots, quantities, status, and an optional indexed buyer reference. |

The catalogue, header search, product details, and recommendations require sign-in. Signed-out visitors can request only the curated `homepage`, `trending`, and `hot-deals` collections, which return preview fields without pricing. The merchandising seed imports curated placements and comparison prices into MongoDB without overwriting configured values.

Signed-in buyers' carts and wishlists are stored in MongoDB. Guest selections are stored in the browser and copied into the buyer's account on sign-in. The cart keeps the higher quantity when both lists contain the same product, which prevents duplicates when a merge is retried.

### Staff inquiry access

Have the account holder sign in with their phone number first. From an operator environment pointed at the intended database, assign the role with `npm run account:role --prefix server -- +91XXXXXXXXXX staff`. The command also accepts `vendor`, `admin`, and `buyer` (for standard Guest access). Everyone uses the same sign-in form. The server looks up the assigned role and binds the OTP to it. Staff see **Staff queue** and **Reports** in their navbar after sign-in.

Staff can read and search only inquiries owned by their own account, including historical submissions from before a role change. Admins retain their existing inquiry access and can move inquiries from pending review to reviewed, quoted, and samples dispatched. Publishing an INR total and optional quote terms shows them in the buyer's inquiry history. Changes record the admin account and timestamp. Guests have the public catalogue, their own wishlist and draft, and their own submissions and history. Changing a URL, record ID, or search filter cannot change the account or vendor scope.

### Vendor-owned catalogue

Admins and vendors can open `/manage/catalogue` after sign-in. Admins can create vendor organizations, link a verified account with the Vendor role from the Vendors tab, and manage both imported and vendor-owned products. Vendors can create and update records only in their assigned organization. One vendor can own multiple brands, and each brand can have categories and subcategories grouped by audience. Category placement determines product ownership and public labels. Brand and category names and their parent relationships are stable catalogue identifiers; their descriptions are editable. Create another category to move a product to a different position. Imported products stay unassigned until an admin links them to a managed category.

The workspace uses `/api/manage/catalogue` for vendor, brand, category, and product records. Vendor account assignments are admin-only. Catalogue ownership is checked on the server and internal vendor IDs are excluded from public product responses.

### Integration tests

Seed an isolated test database, then run `CK_TEST_MONGO_URI=<seeded-test-uri> npm test --prefix server`. The suite creates test buyers and inquiries in that database.

### Language and staff analytics

The header switches the interface between English and Hindi and stores the choice on the device. Supplier names, style identifiers, and uploaded material are preserved.

MongoDB expires anonymous visits, sign-up attribution, and buyer demographic records after at most three calendar months. Existing visits keep their earlier expiry when it falls before that limit. Legacy buyer analytics move out of account records during database initialization. Their original signup date sets retention because the older profiles had no timestamp of their own. The site starts a new visit after 30 minutes without tracked activity and honours browser Do Not Track and Global Privacy Control. Campaign attribution uses `utm_source`, `utm_medium`, `utm_campaign`, and the referring hostname. The browser remembers first-touch attribution for 30 days and the backend records it when a real buyer first signs up.

Run `npm run analytics:report --prefix server -- 30` from the operator environment for source and campaign counts, bounce rate, funnel activity, and an aggregate of buyer business types and states. A recorded visit counts as a bounce when it has one page view, no tracked interaction, and no ten-second visible engagement event.

Staff can open **Reports** from the storefront navbar, or go directly to `/staff/reports/traffic-attribution`, `/staff/reports/session-analytics`, or `/staff/reports/buyer-demographics`. The staff-only `GET /api/analytics/reports` endpoint returns aggregate data and accepts `from` and `to` as inclusive India calendar dates within the last three months. The default range is 30 days including today. Sessions are grouped by visit start date. Buyer analytics use their recorded date. The storefront account menu and session API omit demographic fields.
