# FakeSmile — Streetwear E-commerce Site

A premium streetwear e-commerce website for the **FakeSmile** brand (UK & Nigeria).
Dark theme, liquid-glass aesthetic, brand-green accent (`#00d957` / `#00ff7a`),
brick/streetwear vibe. Tagline: _"Smile Even If It's Fake" · "Wear The Story" · "Built On The Bricks"._

> **Keep this file current.** Whenever the project changes (new product, new page,
> new script, behaviour change), update the relevant section below so the README
> always reflects the live state of the site.

---

## 1. Tech Stack

- **Pure static site** — HTML + vanilla CSS + vanilla JavaScript. No framework, no backend.
- Hosted as plain files; open `index.html` in a browser to run.
- **One optional pre-render step** for SEO: `node tools/build-products.js` bakes
  the 41 product pages (`products/<id>.html`), the shop grid and `sitemap.xml`
  from `scripts/products.js`. Run it after editing the catalog or
  `product.html` (see §4 and §13). Everything still works without it — the
  JS renders the same content — but crawlers only see real HTML if you run it.
- State persists in the browser via **`localStorage`** (cart, promo, currency, orders).
- Font: Google Fonts **Poppins**.
- Live exchange-rate data fetched from a public FX API (see §7).

### Hosting / deploy — GitHub Pages (domain → this repo directly)
The live site is served by **GitHub Pages** straight from the `main` branch
root: **`git push origin main` = deployed** (~1 min). No file uploads.

- `CNAME` (contains `fakesmilestore.com`) tells GitHub which domain serves
  the repo — never delete it. `.nojekyll` stops GitHub's Jekyll pass so every
  file is served exactly as committed.
- Spaceship Advanced DNS for fakesmilestore.com: four `A` records on `@`
  → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`,
  `185.199.111.153`; `CNAME www` → `jaydee24hrs.github.io`. HTTPS is issued
  by GitHub automatically ("Enforce HTTPS" in repo Settings → Pages).
- GitHub Pages serves extension-less URLs natively (`/about` → `about.html`,
  `/products/<id>` → `products/<id>.html`), so the clean URLs in the sitemap
  work unchanged. It has **no server config**: `.htaccess` is ignored there
  (kept only for an Apache host), so there are no custom security headers and
  the `product?id=X` legacy URL is handled client-side by `product.js`
  instead of a 301 (canonical still points at `/products/X`).
- The repo is public, so nothing in it is secret — `worker.js` holds no keys
  (they live in Cloudflare env vars).

### Testing
Test in a **real browser** with a hard refresh (`Ctrl + F5`). The VSCode Live
Preview serves over `file://` and hits navigation/security limits — avoid it for
flow testing (shop → product → cart → checkout → orders).

---

## 2. File Structure

```
fakesmile33/
├── index.html          Home — hero, category showcase, 4 header-only drop banners, bento, CTA
├── shop.html           Full product grid with filters + sort
├── product.html        Product detail TEMPLATE (legacy ?id= route; .htaccess 301s it
│                        to /products/<id>) — edit THIS, then rebuild
├── products/           GENERATED — 41 static product pages (products/<id>.html),
│                        one per catalog entry, pre-rendered from product.html
├── tools/
│   ├── build-products.js  Pre-render: products/*.html + shop grid + sitemap.xml
│   └── make-favicons.py   Regenerates favicon.ico + images/favicon-*/apple-touch-icon/
│                           android-chrome-* from images/Fakesmile-1.webp (needs Pillow)
├── cart.html           Shopping cart
├── checkout.html       Checkout — contact/shipping/payment form + order summary
├── orders.html         Order history with delivery tracker + reorder
├── about.html          Brand story (+ "Real brand" disambiguation block, #real)
├── contact.html        Contact form
├── faq.html            FAQ (FAQPage schema) — incl. "Is FakeSmile a real brand?"
├── shipping.html       Shipping & Delivery policy
├── returns.html        Returns & Exchanges policy
├── size-guide.html     Size guide (cm / in tables per garment type)
├── privacy.html        Privacy Policy
├── terms.html          Terms & Conditions
├── cookies.html        Cookie Policy (site uses localStorage, no tracking cookies)
├── robots.txt          Crawl rules + sitemap pointer (cart/checkout/orders disallowed)
├── sitemap.xml         GENERATED — static pages + every /products/<id> URL
├── favicon.ico         GENERATED — multi-size (16-256px) browser/Google-Search icon
├── site.webmanifest    PWA/Android icon manifest (theme #050505)
├── .htaccess           Clean URLs, HTTPS, security headers, blocks backend files
├── README.md           This file
├── worker.js           Cloudflare Worker (deployed separately) — Nomba payment proxy
│                        + webhook / idempotent order completion (KV-backed)
│                        + /subscribe + /subscribers (drop-alert list, same KV)
├── DEPLOY-WORKER.md    Step-by-step setup for Nomba + EmailJS (one-time, ~25 min)
├── GOOGLE-SIGNIN-SETUP.md  Step-by-step setup for the account button's Google
│                        Sign-In (one-time, ~10 min) — see §14
│
├── scripts/
│   ├── products.js     PRODUCTS database (45 products) + getProduct / getRelatedProducts
│   ├── base.js         Shared: cart core, currency system, header, newsletter
│   ├── home.js         index.html — carousels, typewriter, click-to-cart, promo copy
│   ├── shop.js         shop.html — grid render, filters, sort
│   ├── product.js      product.html — detail render, sizes, thumbs, add-to-cart, tabs
│   ├── cart.js         cart.html — cart render, qty, promo, checkout nav
│   ├── checkout.js     checkout.html — summary, validation, place order
│   ├── orders.js       orders.html — order history render, tracker, reorder
│   ├── contact.js      contact.html — contact form validation
│   └── auth.js         Google Sign-In for the header account button — see §14
│
├── styles/
│   ├── base.css        Shared — header, footer, page-hero, buttons, cart toast, currency
│   ├── home.css        Home page
│   ├── shop.css        Shop grid
│   ├── product.css     Product detail
│   ├── cart.css        Cart
│   ├── checkout.css    Checkout
│   ├── orders.css      Orders
│   ├── about.css       About
│   ├── contact.css     Contact
│   ├── policy.css      Support/legal pages (faq, shipping, returns, size-guide, privacy, terms, cookies)
│   ├── tops-fb.css     Front/Back image hover-swap (shared by home + shop)
│   └── lifestyle-banner.css   Lifestyle banner on home
│
└── images/            All images are WebP (q80) — converted from PNG/JPG for fast loads
    ├── (root)          Product photos by number: 45–108, 119, 189, 190, 596, 650
    ├── Tops F&B/       Statement-tops front/back/extra shots (2–43, 63–68)
    ├── Completewear/   Full-outfit "lifestyle" set photos (4–68)
    ├── PNGIMG/         Lifestyle/model photos (IMG_6416 … IMG_6443)
    ├── ool/            Model cut-out shots (2–6)
    ├── Fakesmile-1.webp Brand logo
    └── brick-bg.webp   Brick-wall texture (footer/hero watermark)
```

> **Images are WebP.** Every image is stored as `.webp` (quality 80) — the catalog
> dropped ~64% (147 MB → 54 MB) versus the original PNG/JPG set, so pages load
> much faster. When adding a new product image, convert it to WebP first and
> reference the `.webp` path in `products.js`.

---

## 3. Pages

| Page | Purpose | Scripts loaded |
|---|---|---|
| `index.html` | Home: hero + typewriter, category showcase, 4 header-only drop banners (#products, #tops, #bottoms, #headwear — no product carousels, just title/subtitle), Full-Fit bridge banner, lifestyle banner, bento grid, contact CTA | products, base, home |
| `shop.html` | All 45 products in a grid; filter pills (All / Tops & Hoodies / Statement Tops / Joggers & Shorts / Headwear); sort (Featured / Price / Name) | products, base, shop |
| `products/<id>.html` | **Static** product detail (generated). Full HTML + Product/Breadcrumb JSON-LD in the page; `product.js` hydrates it (sizes, qty, add-to-cart, tabs, re-randomized related). Lives one folder down: `<html data-root="../">` + `<body data-product-id>` | products, base, product |
| `product.html` | The template the above is generated from. Also still works as `?id=<slug>` (legacy); on the live server `.htaccess` 301s `product?id=X` → `/products/X` | products, base, product |
| `cart.html` | Cart items, qty steppers, promo code, totals, "Proceed To Checkout" | base, cart |
| `checkout.html` | 3-step form (Contact, Shipping, Payment), sticky order summary, success state | products, base, checkout |
| `orders.html` | Order history cards, delivery tracker, "Buy Again", clear history | products, base, orders |
| `about.html` | Brand story, "Real brand" block (`#real`), pillars, crafted-in-Lagos section | base, gallery |
| `contact.html` | Contact form + info cards + FAQ teaser | base, contact, gallery |
| `faq.html` | Grouped FAQ accordion (About · Orders & Payment · Shipping · Returns & Sizing); `#wholesale` anchor | base |
| `shipping.html` | Shipping & Delivery policy — free shipping, processing + delivery-time table, customs | base |
| `returns.html` | Returns & Exchanges — 14 days, eligibility, 4-step process, refunds | base |
| `size-guide.html` | Garment measurement tables (hoodies, tees, jerseys, joggers, shorts, headwear) | base |
| `privacy.html` | Privacy Policy (NDPA 2023 / UK GDPR), third-party provider table | base |
| `terms.html` | Terms & Conditions of sale | base |
| `cookies.html` | Cookie Policy — documents every localStorage key | base |

**Nav** (all pages): About · Shop · Contact · Orders, plus a persistent cart pill (top-right).
Cart-flow pages (cart/product/checkout) show "Cart" instead of "Orders" in the nav.
The brand logo links home. The 7 support/legal pages share `styles/policy.css`
(sticky TOC + article layout) and sit under the **Contact** tab on the mobile tab bar.

**Footer links** (all pages) — Shop: Tops & Hoodies · Joggers & Shorts · Headwear ·
Statement Tops · All Products. Support: FAQ · Shipping & Delivery · Returns &
Exchanges · Size Guide · Contact Us. Company: Our Story · Wholesale (`faq.html#wholesale`).
Legal: Privacy · Terms · Cookies. Payment chips reflect what Nomba actually
accepts (Visa · Mastercard · Verve · USSD · Bank Transfer).

---

## 4. Product Catalog (`scripts/products.js`)

`PRODUCTS` is an object keyed by product id (slug). **45 products**:

| Category | Count | `categoryHash` |
|---|---|---|
| Tops & Hoodies | 17 | `products` |
| Statement Tops | 13 | `tops` |
| Joggers & Shorts | 9 | `bottoms` |
| Headwear | 6 | `headwear` |

### Product entry shape
```js
'product-id': {
    id: 'product-id',
    name: 'Display Name',
    tag: 'Hoodie',                       // Hoodie | Jersey | Tank | Long Sleeve | Tee | Crewneck | Joggers | Shorts | Bucket Hat | Cap
    category: 'Tops & Hoodies',          // one of the 4 categories above
    categoryHash: 'products',
    price: 18000,                        // NGN integer (base currency — see §7)
    image: 'images/45.webp',             // front image
    backImage: 'images/46.webp',         // optional — enables F/B hover swap
    completewear: 'images/Completewear/44.webp', // optional — full-set lifestyle photo
    partner: 'matching-product-id',      // optional — for set merging (see §5)
    badge: 'New' | 'Bestseller' | 'Limited',     // optional
    description: '...',
    details: { Material, Fit, Sizes, Care, Origin },
}
```

### After editing the catalog — rebuild
```
node tools/build-products.js
```
Regenerates `products/*.html` (removes pages for deleted products), the
pre-rendered grid in `shop.html` (between the `BUILD:SHOP-GRID` markers) and
`sitemap.xml`. Product links everywhere are `products/<id>.html`
(`productUrl(id)` in `base.js`); the home-page carousels are hand-authored,
so add a card there manually if you want a new product featured on Home.

### Helper functions (in products.js)
- `getProduct(id)` — returns the product object or `null`.
- `getRelatedProducts(id)` — returns **one random product from each of**:
  Hoodie, Tee, Joggers, Shorts, Headwear (excluding `id`). Used by the
  "More From The Drop" section on the product page. Re-randomizes every load.

### Partner pairs (sets)
9 top↔bottom pairs are partnered (bidirectional `partner` fields). Adding either
piece collapses them into one cart row (see §5):
sunset / cloud / midnight brick hoodies ↔ matching signature joggers ·
steel brick hoodie ↔ heather stone joggers ·
crimson / forest / cloud / onyx / sunset court jerseys ↔ matching shorts.

---

## 5. Cart System (`scripts/base.js`)

Cart functions live in `base.js` so every page shares them.

### localStorage
- `fs_cart_items` — JSON array of cart entries (source of truth).
- `fs_cart_count`, `fs_cart_total` — derived mirrors (for quick header reads).

### Cart entry shape
```js
{
    id: 'cloud-brick-hoodie-set-m',      // cart key = productId + size suffix
    productId: 'cloud-brick-hoodie-set', // base id (no size) for product-page links
    name, tag, size, price, image, qty,
}
```

### `addToCart(input)` behaviour
1. **Set merge** — if the product has a `partner`, the item is rewritten into a
   single canonical set entry: `id = <topId>-set`, name = top's name,
   tag = `"Hoodie + Joggers"`, price = top + bottom, image = top's `completewear`.
   Both halves of a pair collapse into the same cart row.
2. **Size suffix** — the cart `id` is `baseId + '-' + size`, so different sizes of
   the same product are separate rows. Default size is `M` if none picked.
3. Increments qty if the entry already exists; otherwise pushes a new row.

Other functions: `removeFromCart(id)`, `setCartQty(id, qty)`, `clearCart()`,
`readCart()`, `renderHeaderCart()`. A `cart:update` event fires on every write.

---

## 6. Click Behaviour

- **Home catalog cards** (`home.js`) — clicking the product image **adds to cart**
  (does not navigate). Cards have 3D transforms that break browser hit-testing, so
  a `pointerdown`/`pointerup` pair + `document.elementFromPoint()` resolves the
  visually-correct card. The `+` button has its own handler.
- **Shop cards** (`shop.js`) — the whole card is a native `<a>` to `product.html`;
  only the `+` button adds to cart.

---

## 7. Currency System (`scripts/base.js`)

All prices in `products.js` and the cart are stored as **NGN integers**.
`formatPrice(ngnValue)` converts + formats for display.

- **Default GBP**, switches to **NGN** if an IP lookup (`ipapi.co`) detects Nigeria.
  Saved in `localStorage.fs_currency`.
- **Live exchange rate** — fetched from the public FX API
  `cdn.jsdelivr.net/npm/@fawazahmed0/currency-api` (fallback mirror:
  `latest.currency-api.pages.dev`). Cached in `localStorage.fs_fx_rate` for 24h.
  Falls back to `₦2000/£1` only if API + cache are both unavailable.
- `applyCurrencyToPage()` rewrites every `.product-price` on load; hardcoded `₦`
  prices in HTML are read once, stored as `data-price-ngn`, then reformatted.
- A `currency:update` event fires when the rate or currency changes so cart /
  shop / product / checkout / orders pages re-render.
- **Per-item markup** (`unitDisplayAmount` / `unitChargeNgn`): +₦5,000 (Naira) or
  +£15 (Pounds) per unit. **Flat VAT** (`vatDisplayAmount` / `vatChargeNgn`):
  £0.90 per order, converted to NGN for Naira shoppers and the NGN-only charge.
  Both are baked into the totals shown on cart/checkout and the amount charged.

---

## 8. Checkout (`checkout.html` + `scripts/checkout.js`)

Reached from the cart's "Proceed To Checkout" button.

- **3 form steps**: Contact (email, phone) · Shipping (name, address, city, state,
  country dropdown, postal) · Payment (**Pay with Nomba** / Bank transfer).
- Sticky **order summary** mirrors the cart (items, subtotal, promo discount, total)
  via `formatPrice()`.
- Country auto-selects from detected currency (NGN→Nigeria, GBP→UK).
- Empty-cart guard: visiting `checkout.html` with an empty cart shows an empty state.

### Payment flow (Nomba via Cloudflare Worker)

Real money movement is wired through **Nomba** (Nigerian payment processor).
Because Nomba's API needs a **private key** that must never reach the browser,
a tiny **Cloudflare Worker** (`worker.js`) acts as a secure proxy.

```
Browser → /create-checkout (Worker)
            ↓
            Worker auths with Nomba (OAuth client_credentials),
            creates a checkout session, returns checkoutLink.
Browser → window.location = checkoutLink (Nomba hosted page)
       User pays (card / USSD / bank transfer / Nigerian wallet)
Nomba → redirects back to checkout.html?orderReference=FS-XXX  (Nomba appends this)
Browser → /verify-payment (Worker)
            ↓
            Worker asks Nomba: "Did FS-XXX clear?"
            Returns SUCCESS/PENDING/FAILED.
Browser → on SUCCESS: save order, fire 2 EmailJS notifications, show success card.
```

**Setup is documented step-by-step in `DEPLOY-WORKER.md`** — covers regenerating
Nomba keys, deploying the Worker free on Cloudflare, setting EmailJS templates,
and pasting the keys into the config block at the top of `scripts/checkout.js`.

### Order shape (`fs_orders`)
```js
{
    id: 'FS-A7K3P9', placedAt: <timestamp>, paidAt?: <timestamp>,
    nombaReference?: 'NMB-...',
    customer: { firstName, lastName, email, phone },
    shipping: { address1, address2, city, state, country, postal },
    payment: { method: 'nomba' | 'bank' },
    items: [ { id, productId, name, tag, size, price, qty, image } ],
    subtotal, discount, promoCode, total, currency,
    status: 'paid' | 'pending',  // 'paid' after Nomba verifies; 'pending' for bank transfer
}
```

### Order notification emails (EmailJS)

After a successful order, two emails fire:
- **Seller alert** (to you) — full order details so you can fulfil.
- **Customer confirmation** — order id, items, ship-to address.

The EmailJS SDK is loaded in `checkout.html`; 4 placeholders at the top of
`scripts/checkout.js` (`EMAILJS_PUBLIC_KEY`, `EMAILJS_SERVICE_ID`,
`EMAILJS_TEMPLATE_SELLER`, `EMAILJS_TEMPLATE_CUSTOMER`) hold the IDs you
get from emailjs.com. Free tier covers ~100 orders/month.

---

## 9. Orders (`orders.html` + `scripts/orders.js`)

Reads `localStorage.fs_orders` (written by checkout). For each order:

- Order id, date, status badge.
- **Delivery tracker** (3-step: Processing → Shipped → Delivered). With no backend,
  the stage is derived from order age: `<1 day` Processing, `1–4 days` Shipped,
  `>4 days` Delivered.
- Item rows, ship-to address, payment method, promo, total.
- **"Buy Again"** re-adds the whole order to the cart (`addToCart` with `productId`).
- **"Clear History"** wipes `fs_orders` (with confirm).
- Empty state when no orders exist.

---

## 10. Promo Codes

Applied on the cart page, carried into checkout. Defined in `cart.js` / `checkout.js`:

| Code | Discount |
|---|---|
| `STREETS25` | 25% off |
| `DROP02` | 10% off |
| `CREW10` | 10% off |

Stored in `localStorage.fs_cart_promo`. The home bento grid copies `STREETS25` to clipboard.

---

## 11. localStorage Keys (full list)

| Key | Holds |
|---|---|
| `fs_cart_items` | Cart entries (array) |
| `fs_cart_count` | Derived item count |
| `fs_cart_total` | Derived NGN total |
| `fs_cart_promo` | Applied promo code |
| `fs_currency` | `NGN` or `GBP` |
| `fs_fx_rate` | Cached FX rate `{ ratio, date, fetchedAt }` |
| `fs_orders` | Placed orders (array) |
| `fs_user` | Signed-in Google identity `{ sub, name, email, picture, signedInAt }` (§14) |
| `fs_drop_alert_shown_date` | Date the drop-alert banner last showed — caps it at once/day (§14a) |
| `fs_drop_alert_subscribed` | Set once the visitor joins the drop-alert list — banner stops showing |

(`localStorage` also holds a short-lived `fs_pending_order` key during the
Nomba round-trip — it lets checkout.js complete the order on return from
Nomba's hosted page. It's in `localStorage` rather than `sessionStorage` because
mobile Safari frequently clears `sessionStorage` across the cross-site payment
redirect; `handleReturnFromNomba()` removes it once the order is finalized or
found stale, 30 min after `placedAt`.)

---

## 12. Design System

- **Colors**: background `#050505`/`#000`; brand green `#00d957` → `#00ff7a`;
  text white with muted greys.
- **Liquid glass**: `backdrop-filter: blur()` + green-tinted gradients + inset
  highlights on cards and the header.
- **Shared classes**: `.page-hero` (orbs, grid, brick watermark, wordmark),
  `.page-btn` / `.page-btn-primary` / `.page-btn-ghost`, `.section-tag`,
  `.accent-italic` (green gradient italic text), `.liquid-glass-header`, `.site-footer`.
- **Front/Back swap** (`tops-fb.css`): products with `backImage` flip image on
  hover (desktop) / auto-cycle every 8s (touch).
- Responsive throughout; tight mobile layouts with `env(safe-area-inset-bottom)`
  padding on cart/checkout/orders.
- **Compact sizing (Dec 2026 sitewide pass)**: content containers max out around
  1000-1100px on desktop (header 1280px), section padding is ~56-72px desktop /
  32-52px phone, page-hero titles `clamp(28px, 3.8vw, 52px)`, body copy
  13-14.5px, buttons 38-44px tall. Do not shrink with `zoom` or `transform:
  scale` — change the real values. Verify phone layouts in a true 390px-wide
  iframe (headless Chrome's `--window-size=390` is NOT a real phone layout).

---

## 13. SEO & Trust Signals

Built to counter a Google AI Overview that labelled the domain "suspicious"
(the word *fake* in the name + dead policy links + no structured data). Every
page now carries:

- `<meta name="description">`, `<link rel="canonical">` (clean URL, e.g.
  `https://fakesmilestore.com/about`), Open Graph + Twitter card tags.
- **JSON-LD** `Organization`/`OnlineStore` + `WebSite` graph (name, alternate
  names, Lagos address, email, socials, hours, 14-day `MerchantReturnPolicy`
  at `#returns`). Page-specific extras: `CollectionPage` (shop), `AboutPage`,
  `ContactPage`, `FAQPage` (faq — mirrors the visible Q&A text exactly).
- **Static product pages** (`products/<id>.html`, built by
  `tools/build-products.js`) ship **`Product`** (images, SKU, brand, NGN
  price incl. markup, `InStock`, free `OfferShippingDetails`, return-policy
  link) and **`BreadcrumbList`** JSON-LD, title, description, canonical and
  OG tags as real HTML — no JS needed for crawlers. Coming-Soon products get
  no `offers`. The legacy `product.html?id=` route injects the same via
  `product.js` with canonical pointing at the static page, and `.htaccess`
  301s it there on the live server. `shop.html` carries the full grid
  pre-rendered so every product link is crawlable from one page.
- **Alt text**: every product image has a unique, descriptive alt
  (`"<Name> <Tag> — front view, FakeSmile streetwear"`, `— back view`,
  `worn as a full FakeSmile outfit`, partner thumbs `the matching piece for…`)
  — generated identically by `shop.js`, `product.js` and the build tool;
  home-page cards and lifestyle photos were rewritten by hand. Only images
  inside `aria-hidden` decorative figures keep `alt=""`.
- **No fabricated reviews.** The old "4.9 · 218 reviews" rating and three
  invented reviewers were removed from the product page. The Reviews tab is
  an honest "verified orders only" panel with a Leave-a-Review mailto
  (subject pre-filled per product) and an Instagram link. Add
  `AggregateRating`/`Review` schema only once real reviews exist.
- `cart` / `checkout` / `orders` are `noindex` and disallowed in `robots.txt`.
- A site-wide footer line ("An independent streetwear label, est. Lagos 2023.
  The name is a statement — not a warning.") links to `about.html#real`, a
  plain-language block stating the brand is real, Lagos-based, sells original
  designs, and that fakesmilestore.com is the only official store. `faq.html`
  opens on the same question so it's the first thing crawlers read.
- `.htaccess` explicitly allows `robots.txt` (the generic `.txt` block would
  otherwise 403 it).

**Maintenance:** when you add/remove a product, add/remove its
`https://fakesmilestore.com/product?id=<id>` entry in `sitemap.xml`. When a
policy changes, update the page **and** the matching FAQ answer + the
`hasMerchantReturnPolicy` block in each page's Organization JSON-LD (it's the
same text in every `<head>` — search-and-replace). Bump the "Last updated"
date on the page you changed.

**Off-site steps (not code):** verify the domain in Google Search Console and
submit `sitemap.xml`; use the AI Overview's feedback control to flag the
inaccurate summary; create a Google Business Profile for the studio address.

**Favicon.** Every page carries a full icon set generated by
`tools/make-favicons.py` from `images/mainfav.webp` — a dedicated,
higher-res, opaque re-export of the **complete** logo supplied specifically
for icon use (NOT the same file as `images/Fakesmile-1.webp`, the header/
footer logo, which stays untouched and transparent). The script flood-fills
away `mainfav.webp`'s white background (from the full image's corners — the
outer ring there is a solid, unbroken circle, so a generous threshold can't
leak into the artwork) and trims/re-pads the transparent margin so the
complete circular badge (crest + "FAKE SMILE" banner + smile arc) fills the
frame, then outputs: `favicon.ico` (16-256px multi-size, what Google
Search/old browsers auto-request), `images/favicon-{16,32,48}x{16,32,48}.png`,
`images/apple-touch-icon.png` (180px, flattened onto `#050505` since iOS
doesn't render transparency cleanly), `images/android-chrome-{192,512}.png`
and `site.webmanifest`. All linked with root-absolute paths (`/favicon.ico`
etc.), which resolve identically for root pages and `/products/<id>.html`.
Note: the "FAKE SMILE" text isn't legible at 16px (no browser tab renders
text that small off *any* logo this detailed) — the brand owner chose the
complete logo over a simplified/cropped mark anyway; see git history if a
tinier-scale-optimized version is wanted later. To use a new logo: replace
`images/mainfav.webp`, run `python tools/make-favicons.py` (needs Pillow),
done — no HTML changes needed, every page already links the fixed output
paths. A changed favicon can take days to refresh in Google's cached
search-result icon — no code fixes that faster.

---

## 14. Customer Account (Google Sign-In)

The header account button (mobile Home only — the circular icon top-right,
next to the logo) opens a Google Sign-In panel via `scripts/auth.js`. Setup
(one-time, needs a Google Cloud OAuth Client ID) is in
`GOOGLE-SIGNIN-SETUP.md`; until that's done, the button shows a "not switched
on yet" message instead of a broken sign-in flow.

**What it is:** a client-only identity layer, no backend, no password.
Google hands back a signed ID token via [Google Identity
Services](https://developers.google.com/identity/gsi/web); `auth.js` decodes
it (without verifying the signature — there's no server to verify against)
to read the customer's name, email and photo, and keeps that in
`localStorage.fs_user` so the header can greet them. `google.accounts.id.renderButton`
draws the actual "Sign in with Google" button inside a glass modal
(`.fs-account-overlay` / `.fs-account-panel` in `base.css`) that opens on
click; signed-in state shows the avatar (or initials) in the header button
itself and a small panel with a "My Orders" link and Sign Out.

**What it deliberately does NOT do:**
- **No cross-device order sync.** "My Orders" still reads
  `localStorage.fs_orders`, unchanged — same per-browser history as before
  sign-in existed. A real account system needs a backend (e.g. extending
  the Cloudflare Worker + KV used for Nomba orders to key records by the
  signed-in email) — not built; a natural next step if wanted.
- **Not a security boundary.** Never gate a paid action or reveal private
  data based on `fs_user` alone — it's decoded client-side and could be
  forged by anyone editing their own localStorage. Fine for a greeting,
  not for anything that matters.
- Signing out clears the local state and calls `disableAutoSelect()` (so
  Google won't silently resume the session next visit) but doesn't revoke
  anything on Google's side.

**Where it's wired up:** only `index.html` today (the one place the button
existed, previously disabled). To add the same button elsewhere, copy the
`<button class="header-profile">` markup and load `scripts/auth.js` after
`scripts/base.js` — it finds any `.header-profile` button automatically.

**Privacy/cookies:** disclosed in `privacy.html` (§2, §4) and `cookies.html`
(§3, §4) — Google Identity Services may set its own `g_state` cookie when
the button is used, and `fs_user` is a new localStorage key. Update both
pages if this feature's scope changes.

---

## 14a. Drop Alert Banner (email capture)

A non-blocking corner banner (`.fs-drop-banner` in `base.css`, built by the
`dropAlertBanner()` IIFE in `scripts/base.js`) that greets the visitor by
time of day ("Good morning/afternoon/evening") and asks for an email so
they can be notified about new drops. Unlike a typical placeholder popup,
the email actually goes somewhere: `fsSubscribeEmail()` POSTs to the same
Cloudflare Worker used for Nomba orders, `/subscribe`, which stores it in
the `ORDERS` KV namespace (key `sub:<email>`, no expiry — a marketing list,
not transient order data). See `DEPLOY-WORKER.md` §10 for the one-time setup
(reuses the KV already bound in §9a; the owner-notification email and the
`/subscribers` export endpoint are additional optional steps there).

**When it shows:**
- Once per calendar day per visitor, on any page except `checkout.html`
  (`localStorage.fs_drop_alert_shown_date` gates this).
- Immediately after a successful Google sign-in (§14) — a natural signup
  moment — bypassing the once-a-day gate, prefilled with the Google email.
- Never again once `localStorage.fs_drop_alert_subscribed` is set (they
  joined the list; the footer newsletter form sets the same flag, so
  subscribing either way silences both).

**What it deliberately does NOT do:** send the actual drop announcements —
that's still a manual step for the owner (pull the list via
`GET /subscribers?key=...`, then email it via Gmail/Mailchimp/whatever).
There's no bulk-sender built into the site.

**The footer newsletter form** (`#newsletter-form`, on every page) was
previously decorative — it validated an email and showed a fake success
message but never sent anywhere. It now calls the same `fsSubscribeEmail()`
helper, so both entry points feed the one real list.

---

## 15. Known Stubs / Not Yet Built

- ~~**Payment processing**~~ — **DONE**: Nomba via Cloudflare Worker. Needs the
  Worker deployed (see `DEPLOY-WORKER.md`) and 3 Nomba keys + 4 EmailJS values
  pasted into the config block at the top of `scripts/checkout.js`.
- ~~Newsletter & contact forms validate + show a message but don't send anywhere.~~
  **DONE for the newsletter form** — see §14a; it now saves real subscribers.
  The contact form (`contact.js`) still only validates client-side and
  doesn't send anywhere — wiring it through EmailJS (like checkout does) is
  the natural next step.
- **Drop-alert subscribers need one setup step** to be pulled/used —
  `SUBSCRIBERS_EXPORT_KEY` (see `DEPLOY-WORKER.md` §10b). Without it, emails
  still save to KV, you just can't export them yet.
- ~~Footer links (FAQ, Shipping, Returns, Size Guide, Wholesale, Privacy/Terms/Cookies)
  are placeholders (`#`).~~ **DONE** — all real pages now (see §3 / §13).
- ~~Product page reviews ("4.9 · 218 reviews", three named reviewers) are
  static placeholder copy.~~ **REMOVED** — replaced by an honest verified-only
  panel (§13). No review mechanism exists yet; reviews would be added by hand
  from real customer emails.
- "Orders" status is **time-simulated for visual progression**. Once Nomba is live,
  the `status` field on each order reflects real payment state (`paid`/`pending`),
  but ship/deliver stages still come from `orders.js`'s age-based heuristic
  (no real fulfilment integration).
- Unused `Completewear` images `64` and `67` are not yet mapped to a product;
  images `95`/`96` (a green/white tank pair) are also unmapped.
- **Google Sign-In needs a one-time setup step** (`GOOGLE-SIGNIN-SETUP.md`) —
  `scripts/auth.js` still has the placeholder `GOOGLE_CLIENT_ID` until then.
  See §14.
- Google Business Profile and Trustpilot accounts exist for the brand but
  aren't yet linked into the site's `Organization` JSON-LD `sameAs` array
  (see §13) — add their URLs there once available; it strengthens the
  "this is a real business" signal search engines use.

---

## 16. Change Log

- **Dead home-section links fixed sitewide (Dec 2026).** Footers, breadcrumbs
  and home page buttons/tiles still pointed at `index.html#products`, `#tops`,
  `#bottoms`, `#headwear`, sections that no longer exist. They now go to
  `shop.html`, with `?cat=<category name, URL-encoded>` where there is a matching
  category (`shop.js` reads `cat`). Product breadcrumbs are generated in
  `tools/build-products.js` and `scripts/product.js`. **Don't link to home page
  sections; link to the shop.**
- **Bucket hats discontinued (Dec 2026).** Removed `sunshine-`, `midnight-`,
  `stone-` and `crimson-bucket-hat` from `scripts/products.js` and deleted their
  product pages (the build script does not delete stale pages; do it by hand
  when removing a product). Catalog is 38 items; Headwear is the two caps.
  `readCart()` in `base.js` drops bucket hats left in saved carts. The product
  photos (`images/62.webp`, `61.webp`, `596.webp`, `650.webp`) are kept in case
  the line returns.
- **New social accounts (Dec 2026).** Instagram
  `https://www.instagram.com/trendsbyfakesmile`, TikTok
  `https://www.tiktok.com/@fakesmile.ldn`, replaced on every page and in the
  `product.html` template. The contact email is unchanged.
- **Home "Built on the Bricks" block has two feature cards (Dec 2026).** Only
  "Made For Motion" was to be removed (all three were briefly taken out by
  mistake). "Premium Cotton" (01) and "Worldwide Drop" (02) remain, in the
  original three-column layout.
- **Voltage Anorak is front view only (Dec 2026).** The AI-generated back view
  was removed at the owner's request: `backImage` dropped from
  `voltage-anorak-puffer` in `scripts/products.js`, pages rebuilt, and
  `images/654.webp` deleted. (Older entries below that mention it are history.)
- **"Two cities" brand artwork added in two places (Dec 2026).** (1) Home page,
  directly under the hero: `.city-poster` section (`index.html`, styles at the
  end of `home.css`) with film-strip edges, "Shop the drop" and "View full
  poster". (2) About page, between the story and the pillars: `.about-billboard`
  (`about.css`), framed and lamp-lit like a street billboard. Both open a
  full-screen viewer with tap-to-zoom: add `data-art-zoom="<image>"` to any
  element (`artworkViewer` in `scripts/base.js`, `.art-dialog` in `base.css`).
  Images: `images/art/two-cities.webp` (1280w) and `-720.webp`. **Artwork typos
  to fix at source:** "#LONDON STREEWEAR" (streetwear) and "STAY SRONG"
  (strong) on the black tee; replace both files when a corrected version exists.
- **Photo "lookbook wall" behind every page banner (Dec 2026).** All inner-page
  `.page-hero` banners (not the home hero) now show slanted strips of our own
  fashion photos, greyscale-multiplied over brand green so the green gradient
  look stays; strong at the edges, faint behind the headline. `scripts/base.js`
  (`heroLookbook`) injects the markup, styles are in `styles/base.css` (`PAGE
  HERO LOOKBOOK`). **To change which photos a page shows, edit `SETS` in
  `base.js`.** Photos are 360x540 crops in `images/hero/` (file name = gallery
  `IMG_` number); add a new one there before referencing it. Strips: 8 on wide
  screens, 6 up to 1400px, 4 on phones (only those are downloaded).
  Photo strength is the `opacity` / `mask-image` on `.page-hero-lookbook`; the
  long fade into the page (no hard bottom edge) is `.page-hero::after`.
- **Home page on phones (<=720px): hero no longer full-screen + tidier "Built on
  the Bricks" banner (Dec 2026).** `styles/home.css`: `.hero-section` drops its
  `min-height: 100vh` on phones (`min-height: 0`, 28px bottom padding), so the
  hero ends right under "View Products" instead of leaving a big empty photo
  area. In the bridge banner (`.bridge-banner`) the top padding is 96px so the
  model's head has room; the two floating chips (`.bridge-chip-top` "Crafted in
  Lagos", `.bridge-chip-bottom` "Online · Always") are placed on one line at the
  bottom of the figure with equal edge margins and their `chipFloat` bobbing
  animation is turned off (the two bobbed out of sync and looked misaligned);
  the model image (`.bridge-img`) no longer extends far below its box so it
  doesn't bleed into the "Drop 02, Live" text underneath. Desktop/tablet
  layouts are unchanged.
- **Sitewide size reduction + earlier shop/product work (Dec 2026).**
  *Shrink:* everything was too large on desktop and phones, so every page was
  scaled down by editing real CSS values (no zoom/scale hacks). Shared pieces in
  `styles/base.css`: header (logo 95px → 60px, tighter padding/nav, max-width
  1280px), footer (marquee, newsletter CTA, columns, wordmark, bottom bar),
  `.section-tag/.section-title/.section-sub`, `.page-btn`, and `.page-hero`
  (padding, wordmark, title, subtitle). Per-page files: `cart.css`,
  `checkout.css`, `orders.css`, `about.css`, `contact.css`, `gallery.css`,
  `policy.css` (FAQ / privacy / terms / cookies / returns / shipping /
  size-guide), `home.css` (hero, "Built on the Bricks" bridge banner, statement
  bento, contact CTA — product-card/Add-button rules in `home.css` are shared
  with the shop and were intentionally left alone), `product.css` (product
  detail pages). `contact.css`: `.contact-info` uses `align-content: start` so
  the Email/Studio/Hours cards hug their content instead of stretching.
  Checked at 1440px and a true 390px iframe: no horizontal overflow on any
  page. *Earlier in this pass of work:* added the "Coming soon" **Voltage Anorak
  Puffer** (`voltage-anorak-puffer` in `scripts/products.js`; `images/653.webp`
  front, `images/654.webp` AI-generated back view, both background-removed) and
  its banner, which replaced the shop's mid-grid "Built In Small Batches" banner
  (markup lives in `<template id="shop-fit-banner-tpl">` in `shop.html`, injected
  mid-grid by `injectFitBanner` in `scripts/shop.js`); redesigned the shop cards
  ("streetwear wall" look, no glass boxes); fixed the clipped text / lopsided Add
  button / curved cards on phones (cause: `overflow:hidden` + 26px radius +
  `content-visibility:auto` on `.product-glass`, plus leftover
  `rotate(...) !important` at <=768px); moved the category pills into a
  collapsed dropdown (`#shop-filter-dropdown`; `.shop-toolbar.filter-open` is
  raised to z-index 500 only while open); disabled the Add button for sold-out
  items; compacted the newsletter popup on phones; shrank the product detail
  page; removed the "Custom fits / cut and sew" claim from `size-guide.html`.
  Note: `faq.html`, `returns.html`, `terms.html` and `contact.html` still
  mention custom orders — not changed.
- **Home page: removed the remaining 3 product carousels (#products, #tops,
  #headwear), kept their headers — home page now has zero product
  carousels.** Follows the same pattern already used for `#bottoms`: each
  section keeps `.catalogue-ambient` + `.catalogue-header` (pretitle/title/
  subtitle) and drops everything else (`.carousel-shell` — cards, prev/next
  buttons, progress bar). Two subtitles referenced the now-gone interaction
  and were reworded: `#products` dropped "Hover, glide, claim yours." →
  "Claim yours."; `#tops` dropped "Hover any piece to flip the view." The
  short-lived hanging-rail CSS added for `#products` earlier in this session
  (hanger-hook SVGs, rod via `::before`) is dead code now that the section
  has no cards, so it was deleted from `styles/home.css` rather than left
  orphaned. Same as `#bottoms`: category links to `index.html#products` /
  `#tops` / `#headwear` (footer, nav, bridge banner) still resolve since the
  sections and their ids stay in place. `initCarousel` already no-ops on a
  section with no `.carousel-track`, and `syncHomeCardsToCatalog` already
  no-ops on a page with no `.product-card`, so no JS changes were needed.
  Browsing the catalog now happens entirely on `shop.html` and the
  product-detail pages; the home page's role is brand/hero + category
  teasers only.
- **Home page: removed the "Built for Motion" joggers + shorts carousel but
  kept its header; reverted the Sold Out / Coming Soon badge hide.** (1) The
  previous change (commenting out the badge pill in `home.js`'s
  `syncHomeCardsToCatalog`) was wrong and was reverted, so the badge logic is
  back as it was. (2) In `index.html` the `#bottoms` section now holds only its
  header ("Drop 02, The Movement Series" / "Built for Motion" / subtitle); the
  carousel (cards, arrows, progress bar) was deleted, so the home page now has
  3 carousels (Tops, Statement, Headwear). Keeping the section means the
  `index.html#bottoms` links (footer, breadcrumbs, category card, bridge
  banner) still land on it. The joggers/shorts products are unchanged in
  `products.js` and still sell via `shop.html` and their product pages.
  `initCarousel` skips sections with no `.carousel-track`, so no JS change was
  needed. Verified in headless Chrome (0 cards in `#bottoms`, 3 carousels).
- **Removed every em/en-dash from visible site copy; tightened mobile hero
  spacing.** Two brand-owner-reported fixes: (1) On phones, `.hero-title`
  and `.hero-brand` kept their full desktop `margin-bottom`/`min-height`
  while the surrounding text shrank (pretitle/tagline font-size), so the
  *gaps* stayed desktop-sized and read as excess empty space around short
  lines — tightened in the `@media (max-width: 768px)` block in `base.css`.
  (2) Every em/en-dash in user-facing text (titles, meta descriptions,
  JSON-LD, body copy, alt text, JS-generated UI strings) was replaced: two
  independent clauses (`"brand — it's a truth"`) become two sentences
  (`"brand. It's a truth."`); a trailing descriptor becomes a comma; a
  parenthetical pair of dashes becomes actual parentheses; day/time/number
  ranges (`Mon–Sat`, `9am–6pm`, `14–21`) become `"to"`; `<title>`/`og:title`
  separators become `|`. Fixed in `products.js` (descriptions), the
  `product.html`/`build-products.js` template pair (regenerated all 41
  `products/*.html` + `shop.html`), and every root `*.html` page and
  user-visible string in `scripts/*.js`. **Deliberately left alone:** JS
  `//`/`/* */` code comments and `console.*` diagnostics — developer-only
  text, never served to a visitor or crawler. Verified zero dashes remain
  in any served HTML; spot-checked the highest-traffic prose (hero, About
  story, FAQ, policies) by hand for a few cases the automated pass got
  grammatically wrong (a "that"-clause split into a broken fragment, a
  double-dash parenthetical collapsing into a confusing double-comma) —
  see git history for the exact before/after if this needs redoing for new
  copy later.
- **Drop-alert banner: real email capture, not a decorative popup.** New
  time-of-day-greeting corner banner (`dropAlertBanner()` in
  `scripts/base.js`, `.fs-drop-banner` in `base.css`) shown once/day per
  visitor and again right after Google sign-in (§14). Submits via the new
  `fsSubscribeEmail()` helper to a new `POST /subscribe` endpoint on the
  Nomba Worker (`worker.js`), which stores emails in the existing `ORDERS`
  KV namespace (prefix `sub:`, no expiry) and optionally pings the owner
  via EmailJS (`EMAILJS_TEMPLATE_SUBSCRIBE`). New `GET /subscribers?key=...`
  (guarded by a new `SUBSCRIBERS_EXPORT_KEY` secret) lets the owner pull the
  list to actually send drop announcements with. **Also fixed the footer
  newsletter form**, which previously validated and showed a fake success
  message but sent nowhere — it now calls the same `fsSubscribeEmail()` and
  feeds the same list. `DEPLOY-WORKER.md` §10 documents setup (reuses the
  KV from §9a — no new namespace); `privacy.html` / `cookies.html` updated.
  See §14a.
- **Customer account button wired to Google Sign-In.** The previously
  disabled mobile-home header account icon now opens a glass modal with a
  real Google Sign-In button (`scripts/auth.js` + Google Identity
  Services). Client-only: no backend, decoded ID token stored in
  `localStorage.fs_user`, no cross-device order sync (see §14 for the full
  honesty section on what this does and doesn't do). New
  `GOOGLE-SIGNIN-SETUP.md` walks through creating the OAuth Client ID.
  Updated `privacy.html` / `cookies.html` to disclose the new data flow
  and the `g_state` cookie Google's button may set; `.htaccess` CSP
  updated to allow `accounts.google.com` (inert on GitHub Pages, kept
  accurate for any future Apache host).

- **Favicon: use the complete logo, not the cropped smile arc.** Brand-owner
  call, overriding the earlier crop-for-legibility choice.
  `tools/make-favicons.py` no longer crops to the bottom smile arc — it
  flood-fills `mainfav.webp`'s background away, trims the transparent
  margin, and pads the *whole* circular badge (crest + "FAKE SMILE" banner +
  smile) to fill the favicon frame. Regenerated `favicon.ico` (all 6 sizes
  re-verified loadable) and every PNG variant; no HTML changes.
- **Favicon source swapped to a dedicated master (`images/mainfav.webp`).**
  The user supplied a cleaner, higher-res re-export of the logo specifically
  for icon use. `tools/make-favicons.py` now flood-fills away its white
  background (from the full image's corners, pre-crop — doing it after
  cropping breached the ring at a JPEG-softened seam) before cropping the
  same bottom-smile-arc region and regenerating every icon file. Converted
  the original upload (`mainfav.jpg`) to WebP per the site's image
  convention and removed the `.jpg`. No HTML changed — all icon paths are
  the same fixed root-absolute URLs.
- **Favicon added (was missing entirely — Google Search showed a generic
  fallback icon).** Cropped just the bottom "smile" arc out of
  `images/Fakesmile-1.webp` (the full logo's text banner is illegible at
  favicon sizes) via new `tools/make-favicons.py`, producing `favicon.ico`
  (16-256px multi-size), `images/favicon-16x16.png` / `-32x32.png` /
  `-48x48.png`, `images/apple-touch-icon.png` (flattened on `#050505`),
  `images/android-chrome-192x192.png` / `-512x512.png`, and
  `site.webmanifest`. `<link rel="icon">` / `apple-touch-icon` / `manifest` /
  `theme-color` inserted into every page's `<head>` (root-absolute paths, so
  they work unchanged for both root pages and `/products/<id>.html`) and into
  `product.html` so `tools/build-products.js` carries it into every rebuild.
- **SEO pass 2 — static product pages, honest reviews, alt-text audit.**
  (1) **Pre-rendered product pages**: new `tools/build-products.js` (Node, no
  deps) executes `products.js` and bakes `products/<id>.html` for all 41
  products from the `product.html` template — full HTML, per-product title /
  description / canonical / OG, static `Product` + `BreadcrumbList` JSON-LD,
  gallery with alt text, price, sizes, details and related links. Pages live
  one folder down, so `base.js` gained `FS_ROOT` (from `<html data-root>`),
  `fsUrl()`, `productUrl()` and split `fsImg()` (render, rooted) from
  `fsImgPath()` (storage, never rooted) so cart/orders stay depth-agnostic;
  tab bar, toast, resume banner and gallery use `fsUrl()`. `product.js`
  hydrates a static page via `<body data-product-id>` and skips its JSON-LD
  injection there. The shop grid is pre-rendered into `shop.html` between
  `BUILD:SHOP-GRID` markers (shop.js still owns filtering/sorting). All
  product links site-wide moved to `products/<id>.html`; `.htaccess` 301s
  `product?id=X` → `/products/X` and `/products` → `/shop`. Sitemap now
  lists the static URLs. (2) **Fake reviews removed** from `product.html`
  (star rating, "218 reviews", three invented reviewers + their CSS);
  replaced with an "Original FakeSmile design · Made in Lagos" line and a
  verified-orders-only Reviews panel with a per-product mailto CTA.
  (3) **Alt-text audit**: unique, descriptive alt on every product image
  (front / back / outfit / matching-piece), home carousel cards and lifestyle
  photos rewritten, gallery alt made specific; decorative `aria-hidden`
  figures keep `alt=""`.
- **Trust / SEO pass (dead policy links, structured data, robots + sitemap,
  "real brand" disambiguation).** Triggered by a Google AI Overview calling
  fakesmilestore.com a "suspicious e-commerce domain". (1) **Seven real
  pages** replace the `#` footer placeholders — `faq`, `shipping`, `returns`,
  `size-guide`, `privacy`, `terms`, `cookies` — on a shared `policy.css`
  layout (sticky TOC, glass article, tables, steps, accordion). Policies are
  consistent with what the code does: shipping included on every order (checkout
  charges none), 14-day returns, Nomba-only payment, localStorage-only
  storage. Footer "Accessories"/"Gift Cards" (non-existent) became "Statement
  Tops"/"All Products"; "Wholesale" → `faq.html#wholesale`; payment chips
  corrected from VISA/MC/AMEX/PAYPAL/PSTACK to what Nomba takes. (2)
  **Structured data + meta** on every page: description, canonical, OG,
  `Organization`/`OnlineStore` + `WebSite` JSON-LD; `FAQPage`, `AboutPage`,
  `ContactPage`, `CollectionPage` where relevant; dynamic `Product` +
  `BreadcrumbList` from `product.js`. Home `<title>` now describes the
  business. (3) **`robots.txt`** (disallows cart/checkout/orders/seed_flow)
  + **`sitemap.xml`** (11 static + 41 product URLs); `.htaccess` gained an
  explicit allow for `robots.txt`. cart/checkout/orders are `noindex`. (4)
  **Name disambiguation:** `about.html#real` block ("Yes — FakeSmile is a
  real, independent streetwear label…"), a site-wide footer line linking to
  it, the FAQ opening on "Is FakeSmile a real brand?", and descriptions that
  say "independent Lagos streetwear brand, est. 2023" everywhere. Contact-page
  FAQ answers aligned with the new policies. Mobile tab bar maps the new pages
  to the Contact tab. See §13.
- **Dedicated tablet tier (769–1024px).** iPads previously fell back to the
  desktop layout, which read as squeezed: the shop grid dropped to 2 columns in
  portrait and inner-page heroes kept their 200px desktop top-padding (huge empty
  band). Added a proper tablet tier: shop grid stays **3-up** across tablets
  (2-up only ≤768px, the app-shell boundary), `.page-hero` padding trimmed, the
  home hero right-sized (82vh, constrained readable tagline), and comfortable
  header/nav rhythm + larger touch targets. Home-hero overrides use a
  `.page-home` prefix so they win over `home.css` regardless of stylesheet order.
  Phones (≤768) and desktop (>1024) are unchanged. Clean tier boundaries: ≤768
  phone app-shell · 769–1024 tablet · >1024 desktop.
- **Mobile header refinement — one cart per page.** With the bottom tab bar now
  carrying nav + cart, the top glass header on phones only appears on **Home**
  (logo centered, no cart) for brand presence; on every other page it's hidden
  (`display:none` ≤768px, shown again only for `.page-home`, which `index.html`'s
  body now carries). This removes the duplicate cart button that appeared when
  both the top bar and the bottom Cart tab showed. Also **fixed cart-count
  consistency**: `renderHeaderCart` is now subscribed to the same `cart:update`
  event as the tab-bar badge, so the header count and the bottom badge can never
  disagree.
- **Mobile app-shell — bottom tab bar.** On phones the site now reads like a
  native app: the cramped inline top nav (four shrinking text links) is hidden
  ≤768px and replaced by a fixed, glass-styled **bottom tab bar** (Home / Shop /
  Cart / Orders / Contact) with icons, labels, an active state, and a live cart
  badge; the top bar slims to logo + cart and goes sticky. Injected once by
  `scripts/base.js` (so it's consistent on all pages and stays in sync via the
  existing `cart:update` event) and styled in `styles/base.css` under the
  `MOBILE APP SHELL` section. Uses `env(safe-area-inset-*)` so it clears the
  iPhone home indicator/notch. Desktop is unchanged (`.fs-tabbar` is
  `display:none` above 768px; the normal top nav stays).

- **`content-visibility` memory containment (second mobile-crash pass).** After
  the image downscale, the home page still nudged Safari's memory ceiling because
  scrolling the full page progressively decodes all ~60 images and the browser
  holds them. Added `content-visibility: auto` + `contain-intrinsic-size: auto Npx`
  to `.product-card` (home + shop grids) and `.fs-gallery-item` — off-screen cards
  skip render/paint **and image decode**, pause their off-screen F/B animations,
  and the browser reclaims that memory while scrolling; only the 2–4 on-screen
  cards ever cost anything. CSS-only, graceful-degrading (ignored where
  unsupported). Note: iOS Safari supports this from **v18+**; older iOS ignores it
  and would need the thumbnail/`srcset` fallback if a crash persists there.
- **Image downscale (root-cause mobile-crash fix).** The real cause of the
  iPhone/Safari tab crash was **image _pixel_ dimensions**, not file size: ~130
  images were 2233×2560px (~22MB of decoded RAM _each_) but displayed in cards a
  few hundred px wide. The home page alone tried to hold **1,192MB** of decoded
  image memory — well past Safari's ~200–300MB ceiling → tab kill. Fixed by
  **downscaling every image to a 1200px long-edge cap** (LANCZOS resample +
  light UnsharpMask, WebP quality 90 — stays retina-crisp). Result: home-page
  worst-case decoded RAM **1,192MB → 270MB (4.4×)**, whole `images/` folder
  27MB → 14MB, no image over 15MB decoded. A Next.js rewrite was considered and
  rejected — it would not fix this without the same resize, which we did directly.
  Originals preserved in git history and on branch `mainbackup`.
- **Performance pass (mobile crash / slow-load fix).** No framework change —
  the site stays pure-static, zero-build. (1) **All page scripts now `defer`** so
  ~4,000 lines of JS no longer block first paint (verified deferred scripts still
  execute + render: gallery and shop grids populate correctly). (2) **Removed
  `background-attachment: fixed`** from the home hero (`home.css`) — combined with
  `center/cover` it forced a full-viewport repaint on every scroll frame, the top
  cause of mobile scroll-jank / tab crashes; same look, no per-frame cost.
  (3) **LCP hero image preloaded** in `index.html` `<head>` for faster first paint.
  (4) **Lazy-loading added** to the JS-generated cart + orders list images
  (`cart.js`, `orders.js`); home page already lazy-loaded 56/60 images (logo +
  3 heroes stay eager). Done on branch `perf-optimization`.
- **Flat VAT per order + cap repricing + live Nomba webhook.** (1) A flat
  **£0.90 VAT** is now added to every order — shown as its own line on the cart
  and checkout summaries and **included in the amount charged** via Nomba.
  Helpers `vatDisplayAmount()` / `vatChargeNgn()` in `base.js` express it in the
  active display currency and convert to NGN for the charge; the order stores
  `vat` (NGN) and it's passed to both the client and Worker email params (add a
  `{{vat}}` line to the EmailJS templates to show it). (2) Olive Globe + Voltage
  Globe caps priced via `PRICE_OVERRIDE` at ₦40,000 base (display ₦45,000).
  (3) Worker `/webhook` now answers GET/HEAD 200 and acknowledges Nomba's
  unsigned validation ping with 200 (real events are still authenticated
  end-to-end by the independent Nomba lookup in `finalizeOrder`), which is what
  Nomba requires to save the webhook URL.
- **No checkout flash + emails now send.** On return from Nomba the page shows
  "Verifying…" immediately (the checkout form no longer flashes before the Orders
  redirect). Confirmation emails are sent on every successful return (not only a
  confirmed "paid") and are **awaited before the redirect** (capped 6s) so the
  navigation can't abort the in-flight EmailJS request — that was why no emails
  arrived. Skipped only if the server already emailed (webhook, once live).
- **Post-payment bounce-back fixed.** Removed the ref "mismatch" guard that
  bailed out of the return flow (in sandbox Nomba's returned ref differs from the
  create-checkout ref), which left successful payers stuck cycling back to the
  checkout form. Verify status mapping now only treats explicit failures
  (FAILED/DECLINED/CANCELLED/…) as failed — anything else proceeds to Orders. On
  a genuine failure the checkout form is restored **with all the products intact**
  (cart is never cleared on a failed attempt) so the customer can retry.
- **Post-payment flow fixed.** After Nomba returns, the order is recorded and
  the customer is **redirected to `orders.html?new=<id>`** (desktop + mobile),
  where the just-placed order is expanded/highlighted. A paying customer is only
  sent back to the form on an EXPLICIT "failed"; an inconclusive/timed-out
  verification records a "processing" order and still lands on Orders (the Worker
  webhook confirms + emails server-side). Worker verify calls now have a 12s
  timeout so a slow Worker can't strand the user on "Verifying…".
- Mobile polish: single Nomba payment option now spans full width (was
  squished in a 3-column grid); shop filter row constrained to the viewport so
  the 6 pills wrap cleanly. Verified about/contact/shop/checkout at phone width
  (no horizontal overflow).
- **Payment is now Nomba-only.** The bank-transfer option is commented out in
  `checkout.html`; `checkout.js` dropped the bank note + bank-transfer branch;
  `worker.js` and the checkout always report `payment_method: 'Nomba'`.
- **Physical address added site-wide.** "16 Iyabo Arole Street, Ikorodu Grammar
  School, Lagos, Nigeria" now shows in every page footer (`.footer-address`) and
  as the Studio address on the contact page (links to Google Maps).
- **Customer gallery** ("Worn By The Real Ones") on the About and Contact pages:
  a staggered mosaic that shows a **random 6** shots from `images/PNGIMG/gallery/`
  on each load, with a brand divider and verified-fit badges (`gallery.css` +
  `gallery.js`). All 30 gallery photos optimized and converted to WebP.
- **Email templates** now declare `color-scheme: light dark` so clients don't
  re-tint them in dark/light mode; admin header text set to white for max
  contrast. Payment method reads "Nomba".
- Long Sleeves (Forest / Onyx / Ivory Two-Tone) now **active at ₦60k** (via
  `PRICE_OVERRIDE`). Checkout **Postal / ZIP code is now optional** (label,
  `required` attr, and JS validation all relaxed).
- **Accurate category labels.** A jersey no longer reads "Tops & Hoodies".
  Categories are now assigned centrally by garment type (`CATEGORY_BY_TAG` in
  `products.js`): Hoodies → *Tops & Hoodies*; Tees/Crewnecks, Tanks & Long
  Sleeves → *Statement Tops*; Jerseys + Shorts → *Jerseys & Shorts*; Joggers →
  *Joggers*; Caps/Bucket Hats → *Headwear*. Shop filters updated to match
  (split the old "Joggers & Shorts" into *Jerseys & Shorts* + *Joggers*). Set
  merge in `base.js` now finds the "top" by garment type, not category, so
  jersey+shorts sets still collapse correctly.
- **Contact page:** socials grid fixed (was 4 columns for 3 items → centered
  3-column) and the dual-image Custom Fit banner added above the community
  section (IMG_6428 / IMG_6430).
- **Home product images now open the preview page.** Removed the home.js
  handler that hijacked image clicks into add-to-cart (and blocked the anchor):
  clicking any home-page card image now navigates to `product.html` via its
  native link; only the **+** button adds to cart.
- **Twin Faces & Cream Faces tanks priced at ₦60k** (now active, no longer
  Coming Soon) via a new per-product `PRICE_OVERRIDE` map in `products.js`.
- **Shop "Request a Custom Fit" banner moved into the middle of the product
  grid** (full-width row, snapped to a row boundary so it never leaves a gap)
  and now uses `IMG_6422`. Injected by `shop.js` from a `<template>`.
- Custom-order WhatsApp CTAs now point to the short link `wa.link/igce8d`
  (both Custom Fit banners). Contact form **Subject** dropdown trimmed: removed
  "Sizing & Fit" and "Wholesale Enquiry" (now Order Status / Press & Collabs /
  Custom Order / Something else).
- **Added a "Request a Custom Fit" banner.** Slim glass banner (reuses the
  `lifestyle-banner` component + a new dual-CTA `lifestyle-cta-ghost` style)
  inviting bespoke orders: primary **Request on WhatsApp** CTA
  (`wa.me/message/3VNCZSD34JUIE1`) and a secondary **Email Us** CTA (prefilled
  `mailto:fakeasmile29@gmail.com`). On `shop.html` (single image, above footer)
  and on `index.html` as a **dual-image** layout — `IMG_6443` left, `IMG_6438`
  right, text centred (`lifestyle-shell-dual`; collapses to one image on mobile).
- **Fixed 3 tees mis-tagged as "Crewneck" → were stuck in Coming Soon.** Sunset
  Echo, Midnight Echo, and Sand Echo are short-sleeve tees but carried a
  `Crewneck` tag, which has no catalog price and so auto-flagged them Coming Soon.
  Retagged to **Tee** (now active at ₦38k + markup), with their copy/material
  corrected to tee wording. Static home cards and aria/alt text updated to match;
  no `Crewneck` products remain.
- **Coming-Soon look now consistent on the product preview page.** The detail page
  (`product.html`) now dims its gallery/thumb images for inactive products with the
  same grayscale/brightness treatment as the shop cards (`.product-detail.coming-soon`
  in `base.css`, toggled in `product.js`).
- **Complete outfits sold as ONE product at ONE price.** Hoodie+joggers sets no
  longer sum the two pieces (was ₦60k+₦40k=₦100k) — each outfit has a single
  `OUTFIT_PRICE` (₦80,000, the catalog "track suit"; in `products.js`, review per
  set). Both the top and bottom inherit it, and adding either piece adds the one
  outfit at that price (`base.js` set merge uses `outfitPrice`, not the sum).
  Standalone (non-set) hoodies keep their ₦60k price.
- Joggers are now **priced/active** (₦40,000 base — review). Fixed stacked badges
  on inactive cards: one badge only — a **Limited** item keeps its Limited badge,
  Bestseller/New/none show **Coming Soon** (applied on shop, product detail,
  related, and home carousels).
- **Per-item price markup + Coming-Soon products.** (1) Contact emails now point to
  `fakeasmile29@gmail.com`. (2) Catalog prices set best-guess **by type** from the
  WhatsApp catalog screenshots (`CATALOG_PRICE_BY_TAG` in `products.js`: Hoodie
  ₦60k, Tee ₦38k, Bucket Hat ₦35k, Cap ₦20k — 19 products). (3) Every product
  carries a **per-item markup in the displayed currency**: +₦5,000 in Naira, +£15
  in Pounds, applied at listing, cart, and checkout (`unitDisplayAmount` /
  `formatMarked` / `unitChargeNgn` in `base.js`). GBP is display; the £ total is
  converted to NGN and charged via Nomba. (4) Products with **no catalog price**
  (Jersey, Tank, Long Sleeve, Crewneck, Joggers, Shorts — 22 products) show a
  **"Coming Soon"** badge with a disabled Add-to-Cart (shop, product, related, and
  the synced home carousels; `addToCart` also hard-blocks them). Orders/emails store
  the marked NGN so records stay consistent. *(Prices are a best-guess for review —
  adjust `CATALOG_PRICE_BY_TAG` or individual products.)*
- Hooked up real **social links** site-wide (Instagram `@trendsbyfakesmile`, TikTok,
  WhatsApp) — replacing the `#` placeholders in every page footer and the contact
  page's community block. Dropped the unused X/Twitter and YouTube icons (no handles).
- Temporarily **hid 4 tees** (Olive Anthem, Onyx Stack, Storm Anthem, Mist Stack) —
  commented out in `products.js` (catalog now 41 products); uncomment the block to
  relist them.
- Content: founding year corrected to **2023** across all pages (hero marquees,
  about "started in 2023" / "Est. 2023"); home hero copy replaced with the
  "more than a brand… welcome to the movement" manifesto; free-shipping threshold
  in the contact FAQ raised **₦50,000 → ₦100,000**.
- **Server-side order completion via Nomba webhook (browser-independent).** The
  Worker now exposes `/webhook` (HMAC-SHA256 signature-verified), `/finalize`
  (idempotent), and `/order-status`, and persists the full order in Cloudflare
  **KV** at create-checkout time. On `payment_success` (or browser return), one
  shared `finalizeOrder()` marks the order paid and sends the seller + customer
  emails **server-side, exactly once** (KV `emailsSent` flag) — so an order is
  recorded and emailed even if the customer's browser never returns from Nomba.
  checkout.js now sends the full order to `/create-checkout` and completes through
  `/finalize`, only emailing client-side when the server reports it didn't (no
  duplicates). Fully backward-compatible: with no KV/webhook configured it falls
  back to the previous browser-side flow. **Requires a Worker redeploy + KV +
  webhook setup — see `DEPLOY-WORKER.md` §9.** Note: testable only with live keys
  (Nomba sandbox doesn't deliver webhooks reliably).
- **Worker now sends `amount` as a string** (`"10000.00"`), per Nomba's checkout
  spec. It was sending a raw number — a spec violation that can make Nomba ignore
  the `callbackUrl` and fall back to a default redirect (lands on nomba.com after
  payment instead of returning to checkout.html). **Requires a Worker redeploy** to
  take effect (the site auto-deploys, but `worker.js` runs on Cloudflare and must
  be re-uploaded). If it still redirects to nomba.com on **sandbox** keys after
  redeploy, that's a sandbox limitation — verify with **live** keys; the
  "Finish order" resume banner recovers the order either way.
- **Payment completion fix + resume safety net.** Discovered Nomba *ignores* the
  `orderId` we send and generates its **own `orderReference` (a UUID)** — that is
  what it appends to the return URL and the only id its verify endpoint knows. We
  now capture `data.orderReference` from the create-checkout response, store it on
  the pending order (`nombaRef`), and match/verify against it on return (previously
  we compared/verified against our `FS-XXX`, so the order never finalized). Added a
  site-wide **"Finish order" banner** (`base.js` + `.fs-resume-banner`): if the
  provider drops the user somewhere other than our `callbackUrl` (seen on mobile /
  Nomba sandbox, which lands on nomba.com), reopening any page within 30 min of a
  pending payment offers a one-tap return to checkout.html to verify + complete the
  order. Note: Nomba **sandbox** does not reliably honor `callbackUrl` (redirects to
  nomba.com) and its verify endpoint returns canned sample data — both behave
  correctly with live keys.
- **Fixed mobile payment return (stuck on nomba.com after paying).** Two bugs:
  (1) the `callbackUrl` was built as `${RETURN_URL}?orderRef=<id>`, but Nomba
  *appends its own* `?orderReference=<id>` — the resulting double-`?` URL was
  malformed, so the post-payment redirect failed. Now we pass a clean
  `callbackUrl` and read Nomba's `orderReference`. (2) The pending order was kept
  in `sessionStorage`, which mobile Safari clears across the cross-site round-trip,
  so the order never completed on return — moved to `localStorage` with a 30-min
  stale guard and a fallback that completes the order even if the query string is
  dropped. (checkout.js only — no Worker redeploy needed.)
- **Fixed iOS Safari crash ("A problem repeatedly occurred").** Root cause was
  image *memory*, not file size: 117/126 images were >4000px (many 3840×5760 = 22 MP),
  each needing ~88 MB of RAM when decoded, and the home page eager-loaded 58 of them
  at once — far past iOS Safari's per-tab limit. Fixes: (1) capped every image's long
  edge at **2560px** (Lanczos, WebP q82) — invisible at display sizes, peak decoded
  memory ~8 GB → ~2.5 GB worst case; (2) added `loading="lazy"` + `decoding="async"`
  to all images (above-the-fold hero/logo/product-main stay `eager` with
  `fetchpriority="high"`) so only near-viewport images decode; (3) removed 6
  unreferenced duplicate root `IMG_*.webp`.
- Fixed broken thumbnails for orders/cart saved **before** the WebP migration:
  `base.js` now exposes `fsImg()`, which rewrites any stored `.png`/`.jpg` path to
  `.webp` at render time (orders, cart, checkout, toast) and on re-save; image tags
  also carry an `onerror` fallback to the brand logo.
- **Images converted to WebP** (quality 80): all 126 product/lifestyle/brand images
  re-encoded from PNG/JPG and the originals removed. Catalog shrank ~64%
  (147 MB → 54 MB); every `.png`/`.jpg` reference across HTML/CSS/JS now points to
  `.webp`. Result: substantially faster page loads.

- Cart mobile layout tightened; phantom discount line fixed.
- Product catalog re-audited against the image folder — 7 mis-mapped products
  removed, forest/ivory/onyx long sleeves corrected, 6 new properly-mapped
  products added (court jerseys/shorts, cream-faces tank).
- 3 new hoodies added: Shadow Crest (119), Heather Crest (189), Pearl Crest (190).
- 2 new curved-brim caps added to Headwear: Olive Globe (651), Voltage Globe (652).
  First caps in the catalog (existing headwear is all bucket hats); priced ₦8,500.
- Orders page: each order card is now **collapsed by default** — the header shows
  ID, date, item count, total, and status; a chevron toggles the tracker / items /
  ship / payment / Buy Again. Reduces visual noise when a customer has multiple
  orders. Mobile breakpoints rewritten (900 / 720 / 480 / 360) so the layout
  reflows cleanly on every screen size.
- Cart item card rebuilt: **X (remove) is now an absolute top-right button** and
  the qty (–/+) + line subtotal share a single bottom row separated by a dashed
  divider. Desktop keeps qty/subtotal in column 2 under the body; mobile lets
  that bottom row span the full card width (image stays top-left, X stays
  top-right, qty bottom-left, subtotal bottom-right — one consistent layout).
- Currency system added — GBP default, NGN by IP, live FX rate.
- "More From The Drop" related section: now 1 random product per category.
- Checkout page + Orders page built and wired into cart / currency / order storage.
- **Real payments wired**: Nomba payment processor via Cloudflare Worker proxy
  (`worker.js`), EmailJS for seller + customer order confirmation emails.
  Checkout page now offers "Pay with Nomba" (card / USSD / transfer) and "Bank
  transfer" (manual). Deployment guide in `DEPLOY-WORKER.md`.
