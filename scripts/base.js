/* ============================================= */
/* === BASE SCRIPT (shared by every page) ====== */
/* ============================================= */

// ===== SITE ROOT (pages that live in a sub-folder) =====
// Static product pages are served from /products/<id>, one level below the
// root. Those pages declare <html data-root="../"> so every site-relative path
// (images, scripts-generated links, tab bar hrefs) can be resolved from root.
// Root-level pages leave data-root unset → FS_ROOT is '' and nothing changes.
const FS_ROOT = document.documentElement.getAttribute('data-root') || '';

// Resolve a site-relative URL ("images/x.webp", "cart.html") against FS_ROOT.
// Absolute, protocol, anchor, mailto and data: URLs pass through untouched.
function fsUrl(p) {
    if (!p) return p;
    const s = String(p);
    if (/^(https?:|\/\/|\/|#|mailto:|tel:|data:|\.\.\/)/i.test(s)) return s;
    return FS_ROOT + s;
}

// Canonical URL of a product's static detail page (site-relative, then rooted).
function productUrl(id) {
    return fsUrl('products/' + encodeURIComponent(String(id || '')) + '.html');
}

// ===== IMAGE PATH NORMALIZER =====
// All images are WebP now. Orders/cart items saved in localStorage BEFORE the
// WebP migration still hold .png/.jpg paths that no longer exist, so rewrite any
// raster extension to .webp. fsImgPath() is the STORAGE form (site-relative,
// never prefixed — cart/orders are shared across pages at different depths);
// fsImg() is the RENDER form (same path, resolved against FS_ROOT).
function fsImgPath(path) {
    if (!path) return 'images/Fakesmile-1.webp';
    return String(path).replace(/\.(png|jpe?g)(\?.*)?$/i, '.webp$2');
}
function fsImg(path) {
    return fsUrl(fsImgPath(path));
}

// ===== RESUME UNFINISHED PAYMENT =====
// Safety net for the Nomba return trip: if the payment provider drops the user
// somewhere other than our callbackUrl (seen on mobile / sandbox — they end up
// on nomba.com), the order would never finalize. We keep the in-progress order
// in localStorage.fs_pending_order; whenever the user reopens any page of the
// site with a RECENT pending order, show a banner to finish it on checkout.html
// (where handleReturnFromNomba verifies + completes it).
(function resumePendingPayment() {
    function run() {
        try {
            const raw = localStorage.getItem('fs_pending_order');
            if (!raw) return;
            const pending = JSON.parse(raw);
            const recent = pending && pending.placedAt &&
                (Date.now() - pending.placedAt) < 30 * 60 * 1000;
            if (!recent) { localStorage.removeItem('fs_pending_order'); return; }
            // checkout.html handles completion itself — no banner needed there.
            if (/checkout\.html$/i.test(window.location.pathname)) return;

            const bar = document.createElement('div');
            bar.className = 'fs-resume-banner';
            bar.innerHTML =
                '<span class="fs-resume-text">Payment started: finish your order ' +
                (pending.id ? '<strong>' + pending.id + '</strong>' : '') + '</span>' +
                '<a class="fs-resume-btn" href="' + fsUrl('checkout.html') + '">Finish order</a>' +
                '<button class="fs-resume-close" aria-label="Dismiss">&times;</button>';
            document.body.appendChild(bar);
            bar.querySelector('.fs-resume-close').addEventListener('click', () => bar.remove());
        } catch (_) {}
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run);
    } else {
        run();
    }
})();

// ===== ACTIVE NAV LINK =====
const navLinks = document.querySelectorAll('.main-nav a');
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        // For in-page anchor links, swap active state.
        // External page links handle active via the new page's HTML.
        const href = link.getAttribute('href') || '';
        if (href.startsWith('#')) {
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        }
    });
});


// ===== CURRENCY (auto: GBP default, NGN for Nigeria IPs) =====
// All prices in products.js + cart storage are NGN integers. formatPrice()
// converts to GBP using a LIVE exchange rate fetched from a public FX API
// (fawazahmed0 currency-api, sourced from the world FX market — same daily
// rates the major UK/EU market data feeds publish). The rate is cached in
// localStorage for 24 hours so we don't hammer the API.
const CURRENCY_KEY = 'fs_currency';
const FX_CACHE_KEY = 'fs_fx_rate';
const FX_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const FX_API_PRIMARY  = 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/gbp.json';
const FX_API_FALLBACK = 'https://latest.currency-api.pages.dev/v1/currencies/gbp.json';
const FX_FALLBACK_NGN_PER_GBP = 2000; // used only if both API + cache are unavailable
const CURRENCIES = {
    NGN: { symbol: '₦' },
    GBP: { symbol: '£' },
};

let currentCurrency = localStorage.getItem(CURRENCY_KEY);
if (!currentCurrency || !CURRENCIES[currentCurrency]) currentCurrency = 'GBP';

// Seed the live rate from cache so the first paint already has a real number
let ngnPerGbp = FX_FALLBACK_NGN_PER_GBP;
try {
    const cached = JSON.parse(localStorage.getItem(FX_CACHE_KEY) || 'null');
    if (cached && typeof cached.ratio === 'number' && cached.ratio > 0) {
        ngnPerGbp = cached.ratio;
    }
} catch (_) { /* keep fallback */ }

function formatPrice(ngnValue) {
    const n = Number(ngnValue) || 0;
    if (currentCurrency === 'NGN') {
        return CURRENCIES.NGN.symbol + Math.round(n).toLocaleString() + '.00';
    }
    const gbp = n / ngnPerGbp;
    return CURRENCIES.GBP.symbol + gbp.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ===== PER-ITEM MARKUP =====
// Business rule: every product carries a per-unit surcharge in the DISPLAYED
// currency — +₦5,000 when shown in Naira, +£15 when shown in Pounds. products.js
// prices are NGN base values. GBP shoppers see the GBP price (incl. £15) but pay
// in NGN: the GBP total is converted back to NGN at checkout (Nomba is NGN-only).
const MARKUP_NGN = 5000;
const MARKUP_GBP = 15;

// Per-unit price as a NUMBER in the active display currency, incl. markup.
function unitDisplayAmount(baseNgn) {
    const n = Number(baseNgn) || 0;
    if (currentCurrency === 'NGN') return n + MARKUP_NGN;
    return n / ngnPerGbp + MARKUP_GBP;
}
// Format a number that is ALREADY in the active display currency.
function formatMoney(amount) {
    const a = Number(amount) || 0;
    if (currentCurrency === 'NGN') return CURRENCIES.NGN.symbol + Math.round(a).toLocaleString() + '.00';
    return CURRENCIES.GBP.symbol + a.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
// Format a product/cart price: base NGN per unit × qty, WITH per-item markup.
function formatMarked(baseNgn, qty) {
    return formatMoney(unitDisplayAmount(baseNgn) * (qty == null ? 1 : qty));
}
// Marked per-unit price expressed in NGN — what actually gets charged via Nomba.
// NGN view: base + ₦5,000. GBP view: the GBP unit price converted back to NGN.
function unitChargeNgn(baseNgn) {
    const n = Number(baseNgn) || 0;
    if (currentCurrency === 'NGN') return Math.round(n + MARKUP_NGN);
    return Math.round((n / ngnPerGbp + MARKUP_GBP) * ngnPerGbp);
}

// ===== VAT (flat, per order) =====
// Business rule: a flat £0.90 VAT is added to EVERY order — shown on the cart
// & checkout summary and included in the amount charged via Nomba. Expressed in
// GBP; converted to NGN for Naira shoppers and for the NGN-only Nomba charge.
const VAT_GBP = 0.9;
// VAT as a NUMBER in the active display currency.
function vatDisplayAmount() {
    return currentCurrency === 'NGN' ? VAT_GBP * ngnPerGbp : VAT_GBP;
}
// VAT expressed in NGN — what actually gets added to the Nomba charge.
function vatChargeNgn() {
    return Math.round(VAT_GBP * ngnPerGbp);
}

async function fetchExchangeRate() {
    // Skip network if cache is still fresh
    try {
        const cached = JSON.parse(localStorage.getItem(FX_CACHE_KEY) || 'null');
        if (cached && cached.fetchedAt && (Date.now() - cached.fetchedAt) < FX_CACHE_TTL_MS) {
            return;
        }
    } catch (_) { /* fall through and fetch */ }

    for (const url of [FX_API_PRIMARY, FX_API_FALLBACK]) {
        try {
            const r = await fetch(url);
            if (!r.ok) continue;
            const d = await r.json();
            const rate = d && d.gbp && d.gbp.ngn;
            if (typeof rate === 'number' && rate > 0) {
                ngnPerGbp = rate;
                localStorage.setItem(FX_CACHE_KEY, JSON.stringify({
                    ratio: rate,
                    date: d.date || null,
                    fetchedAt: Date.now(),
                }));
                applyCurrencyToPage();
                renderHeaderCart();
                document.dispatchEvent(new CustomEvent('currency:update', { detail: { code: currentCurrency, rate } }));
                return;
            }
        } catch (_) { /* try next mirror */ }
    }
}

// Returns the underlying NGN integer for a price element, preferring the
// data-price-ngn attribute and falling back to parsing the textContent
// (which is in NGN on first run because every page hardcodes ₦ in HTML).
function readCardPriceNgn(priceEl) {
    if (!priceEl) return 0;
    const attr = priceEl.getAttribute && priceEl.getAttribute('data-price-ngn');
    if (attr) return parseInt(attr, 10) || 0;
    const num = parseInt((priceEl.textContent || '').replace(/[^\d]/g, ''), 10);
    return isNaN(num) ? 0 : num;
}

function applyCurrencyToPage() {
    // Product unit prices (data-price-ngn) — show base + per-item markup.
    document.querySelectorAll('[data-price-ngn]').forEach((el) => {
        const ngn = parseInt(el.getAttribute('data-price-ngn'), 10);
        if (!isNaN(ngn)) el.innerHTML = formatMarked(ngn, 1);
    });
    // Catalog cards: first run extracts NGN from the hardcoded ₦ HTML, then tags
    document.querySelectorAll('.product-price:not([data-price-ngn])').forEach((el) => {
        const num = parseInt((el.textContent || '').replace(/[^\d]/g, ''), 10);
        if (!isNaN(num) && num > 0) {
            el.setAttribute('data-price-ngn', num);
            el.innerHTML = formatMarked(num, 1);
        }
    });
}

function setCurrency(code) {
    if (!CURRENCIES[code] || code === currentCurrency) return;
    currentCurrency = code;
    localStorage.setItem(CURRENCY_KEY, code);
    applyCurrencyToPage();
    renderHeaderCart();
    document.dispatchEvent(new CustomEvent('currency:update', { detail: { code } }));
}

async function detectCurrencyByIP() {
    // Respect a saved user preference if one exists
    if (localStorage.getItem(CURRENCY_KEY)) return;
    try {
        const r = await fetch('https://ipapi.co/json/');
        if (!r.ok) return;
        const d = await r.json();
        const country = (d.country_code || d.country || '').toUpperCase();
        const next = (country === 'NG') ? 'NGN' : 'GBP';
        if (next !== currentCurrency) setCurrency(next);
    } catch (_) { /* network blocked — keep GBP default */ }
}

// ===== CART FUNCTIONALITY (persisted across pages) =====
const PRODUCT_PRICE = 5000;
const CART_KEY = 'fs_cart_items';

const cartCountEl = document.querySelector('.cart-count');
const cartAmountEl = document.querySelector('.cart-amount');

function readCart() {
    try {
        const items = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
        // Discontinued lines (bucket hats) must not stay buyable from an old cart.
        return items.filter((i) => !String((i && i.id) || '').includes('bucket-hat'));
    } catch (_) { return []; }
}

function writeCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    localStorage.setItem('fs_cart_count', String(getCartCount(items)));
    localStorage.setItem('fs_cart_total', String(getCartTotal(items)));
    document.dispatchEvent(new CustomEvent('cart:update', { detail: { items } }));
}

function getCartCount(items) {
    return (items || readCart()).reduce((sum, i) => sum + (i.qty || 0), 0);
}

function getCartTotal(items) {
    return (items || readCart()).reduce((sum, i) => sum + (i.price || 0) * (i.qty || 0), 0);
}

function renderHeaderCart() {
    const items = readCart();
    if (cartCountEl) cartCountEl.textContent = getCartCount(items);
    if (cartAmountEl) {
        const totalDisp = items.reduce((s, i) => s + unitDisplayAmount(i.price) * (i.qty || 0), 0);
        cartAmountEl.innerHTML = formatMoney(totalDisp);
    }
}

function pulseCart() {
    const cartIcon = document.querySelector('.cart-icon');
    if (!cartIcon) return;
    cartIcon.style.transform = 'scale(1.3)';
    cartIcon.style.transition = 'transform 0.2s ease';
    setTimeout(() => { cartIcon.style.transform = 'scale(1)'; }, 200);
}

function showCartToast(item) {
    const existing = document.querySelector('.cart-toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'cart-toast';
    const safeName = (item && item.name ? item.name : 'Item').replace(/</g, '&lt;');
    const img = item && item.image ? fsImg(item.image) : '';
    const fallback = fsImg('images/Fakesmile-1.webp');
    toast.innerHTML = `
        ${img ? `<span class="toast-thumb"><img src="${img}" alt="" onerror="this.onerror=null;this.src='${fallback}'"></span>` : ''}
        <span class="toast-body">
            <span class="toast-eyebrow">Added to bag</span>
            <strong class="toast-name">${safeName}</strong>
        </span>
        <a href="${fsUrl('cart.html')}" class="toast-cta" aria-label="View cart">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
        </a>
    `;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, 2400);
}

function slugify(s) {
    return (s || '').toString().toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function addToCart(input) {
    // accept either a number (legacy hero price) or a full item object
    let item = typeof input === 'number'
        ? { id: 'fakesmile-drop', name: 'FakeSmile Drop', tag: 'Featured', price: input, image: 'images/Fakesmile-1.webp' }
        : Object.assign({}, input);
    if (!item || !item.id) item.id = slugify(item.name) || 'item-' + Date.now();

    const baseId = item.id;

    // ===== COMING-SOON / SOLD-OUT GUARD =====
    // Products with no catalog price yet, or currently marked sold out,
    // can't be purchased.
    if (typeof PRODUCTS !== 'undefined' && PRODUCTS[baseId] &&
        (PRODUCTS[baseId].comingSoon || PRODUCTS[baseId].soldOut)) {
        return;
    }

    // ===== SIZE DEFAULT =====
    // If no size was passed AND the product has sizes defined, default to "M"
    // (or the first listed size). This lets shop/catalog "+" clicks still pick
    // up a size — the product detail page passes the user-selected size.
    if (!item.size && typeof PRODUCTS !== 'undefined' && PRODUCTS[baseId]) {
        const p = PRODUCTS[baseId];
        if (p.details && p.details.Sizes) {
            const sizes = p.details.Sizes.split('/').map((s) => s.trim()).filter(Boolean);
            if (sizes.length > 0) {
                item.size = sizes.indexOf('M') >= 0 ? 'M' : sizes[0];
            }
        }
    }

    // ===== SET MERGE =====
    // FakeSmile sells matching outfits (hoodie+joggers, jersey+shorts) as
    // ONE product. If the item belongs to a partnered set, rewrite it into
    // a canonical "set" entry so both pieces collapse into the same cart row.
    if (typeof PRODUCTS !== 'undefined' && PRODUCTS[baseId] && PRODUCTS[baseId].partner) {
        const p = PRODUCTS[baseId];
        const partner = PRODUCTS[p.partner];
        if (partner) {
            // Identify the top by garment type, not category (jerseys live in
            // their own "Jerseys & Shorts" category but are still the top).
            const bottomTags = ['Joggers', 'Shorts'];
            const isTop = !bottomTags.includes(p.tag);
            const top = isTop ? p : partner;
            const bottom = isTop ? partner : p;
            const setId = top.id + '-set';
            // Sold as ONE complete outfit at a single price (top.outfitPrice).
            // Fall back to summing the pieces only if no outfit price is set.
            const outfitPrice = (top.outfitPrice != null)
                ? top.outfitPrice
                : (top.price || 0) + (bottom.price || 0);
            item = {
                id: setId,
                name: top.name,
                tag: top.tag + ' + ' + bottom.tag,
                price: outfitPrice,
                image: top.completewear || top.image,
                size: item.size || '',
                qty: item.qty || 1,
            };
        }
    }

    // The cart entry key combines product id + size so different sizes of
    // the same product show as separate rows in the cart.
    const sizeKey = item.size ? '-' + String(item.size).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    const cartId = item.id + sizeKey;

    const items = readCart();
    const existing = items.find((i) => i.id === cartId);
    if (existing) {
        existing.qty = (existing.qty || 0) + (item.qty || 1);
    } else {
        items.push({
            id: cartId,
            productId: item.id, // base id (without size) for future product look-ups
            name: item.name || 'Product',
            tag: item.tag || '',
            size: item.size || '',
            price: item.price || 0,
            image: item.image ? fsImgPath(item.image) : '', // storage form (never rooted)
            qty: item.qty || 1,
        });
    }
    writeCart(items);
    renderHeaderCart();
    pulseCart();
    showCartToast(item);
}

function removeFromCart(id) {
    const items = readCart().filter(i => i.id !== id);
    writeCart(items);
    renderHeaderCart();
}

function setCartQty(id, qty) {
    const items = readCart();
    const item = items.find(i => i.id === id);
    if (!item) return;
    if (qty <= 0) return removeFromCart(id);
    item.qty = qty;
    writeCart(items);
    renderHeaderCart();
}

function clearCart() {
    writeCart([]);
    renderHeaderCart();
}

applyCurrencyToPage();
renderHeaderCart();
detectCurrencyByIP();
fetchExchangeRate();

// Single source of truth: EVERY cart change dispatches `cart:update`, so the
// header cart count/total re-renders from it too — guaranteeing the top-bar
// count and the bottom tab-bar badge always show the same number.
document.addEventListener('cart:update', renderHeaderCart);

// Sync header across tabs/windows
window.addEventListener('storage', (e) => {
    if (e.key === CART_KEY) renderHeaderCart();
    if (e.key === CURRENCY_KEY) {
        const code = e.newValue;
        if (CURRENCIES[code] && code !== currentCurrency) {
            currentCurrency = code;
            applyCurrencyToPage();
            renderHeaderCart();
            document.dispatchEvent(new CustomEvent('currency:update', { detail: { code } }));
        }
    }
});

// ===== SHARED WORKER ENDPOINT (Nomba orders + drop-alert subscribers) =====
// Same Cloudflare Worker used by checkout.js (NOMBA_WORKER_URL there — kept
// as a separate constant since base.js loads on every page, not just
// checkout.html, and both files declare a top-level const of their own).
const FS_WORKER_BASE = 'https://fakesmile-nomba.josephnwach11.workers.dev';

// POST an email to the Worker's /subscribe endpoint (KV-backed, see
// worker.js) so drop-alert signups are a real, exportable list — not a
// decorative form. Shared by the footer newsletter form and the drop-alert
// banner below. Returns { ok, alreadySubscribed } or throws.
async function fsSubscribeEmail(email, source) {
    const res = await fetch(FS_WORKER_BASE + '/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: source || 'unknown' }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong');
    return data;
}

// ===== FOOTER =====
const footerYear = document.getElementById('footer-year');
if (footerYear) footerYear.textContent = new Date().getFullYear();

const newsletterForm = document.getElementById('newsletter-form');
if (newsletterForm) {
    const input = newsletterForm.querySelector('input[type="email"]');
    const hint = newsletterForm.querySelector('.newsletter-hint');
    const submitBtn = newsletterForm.querySelector('.newsletter-submit');
    const submit = newsletterForm.querySelector('.newsletter-submit span');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    newsletterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const value = input.value.trim();
        if (!emailRegex.test(value)) {
            hint.textContent = 'Drop a valid email so we can keep you in the loop.';
            hint.classList.add('error');
            input.focus();
            return;
        }
        hint.classList.remove('error');
        submit.textContent = 'Subscribing…';
        submitBtn.disabled = true;
        try {
            const data = await fsSubscribeEmail(value, 'footer');
            localStorage.setItem('fs_drop_alert_subscribed', '1');
            hint.textContent = data.alreadySubscribed
                ? "You're already in the movement, thanks!"
                : `You're in. Welcome to the movement, ${value.split('@')[0]}.`;
            submit.textContent = 'Subscribed';
            input.value = '';
        } catch (err) {
            hint.classList.add('error');
            hint.textContent = "Couldn't reach the server. Try again in a moment.";
            submit.textContent = 'Subscribe';
        } finally {
            submitBtn.disabled = false;
            setTimeout(() => { if (submit.textContent !== 'Subscribed') submit.textContent = 'Subscribe'; }, 2500);
        }
    });
}

// ===== HEADER SCROLL EFFECT =====
const header = document.querySelector('.liquid-glass-header');
if (header) {
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.style.background = 'linear-gradient(135deg, rgba(20, 60, 50, 0.7) 0%, rgba(10, 30, 25, 0.8) 50%, rgba(20, 60, 50, 0.7) 100%)';
        } else {
            header.style.background = '';
        }
    });
}

// Note: clicking a product image navigates to product.html via a native <a> tag
// wrapping the image (see .product-image-wrap in index.html). No JS needed —
// the anchor's href works in every browser, even when other listeners call
// preventDefault on mousedown.

// ===== MOBILE APP-STYLE BOTTOM TAB BAR =====
// Injected on every page so the phone experience reads like a native app: a
// fixed glass tab bar (Home / Shop / Cart / Orders / Contact) with icons,
// labels, an active state and a live cart badge. Hidden on desktop via CSS
// (.fs-tabbar defaults to display:none; only shown ≤768px). The inline top
// nav is hidden at the same breakpoint so the two never coexist.
(function mobileTabBar() {
    // Map the current page (filename or clean URL) to the tab it belongs under.
    function currentKey() {
        const path = window.location.pathname.toLowerCase();
        if (/\/products\//.test(path)) return 'shop';   // static product pages
        const file = (path.split('/').pop() || '').replace(/\.html$/i, '');
        if (file === '' || file === 'index') return 'home';
        if (file === 'product') return 'shop';      // product detail sits under Shop
        if (file === 'checkout') return 'cart';      // checkout sits under Cart
        if (file === 'about') return 'contact';      // About grouped with the Contact tab
        // Support + legal pages live under the Contact tab too.
        if (['faq', 'shipping', 'returns', 'size-guide', 'privacy', 'terms', 'cookies'].includes(file)) return 'contact';
        return file;
    }

    const TABS = [
        { key: 'home', href: 'index.html', label: 'Home',
          icon: '<path d="M3 9.5 12 3l9 6.5"/><path d="M5 9v11a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9"/>' },
        { key: 'shop', href: 'shop.html', label: 'Shop',
          icon: '<path d="M6 2 3 6v14a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>' },
        { key: 'cart', href: 'cart.html', label: 'Cart', badge: true,
          icon: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>' },
        { key: 'orders', href: 'orders.html', label: 'Orders',
          icon: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.3 7 12 12l8.7-5"/><path d="M12 22V12"/>' },
        { key: 'contact', href: 'contact.html', label: 'Contact',
          icon: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/>' },
    ];

    function updateBadge() {
        const badge = document.querySelector('.fs-tab-badge');
        if (!badge) return;
        const count = (typeof getCartCount === 'function') ? getCartCount() : 0;
        const text = count > 99 ? '99+' : String(count);
        // Always visible so the count is always on screen and its increment is
        // obvious; the "empty" (0) state is styled muted, non-zero glows green.
        badge.hidden = false;
        badge.classList.toggle('is-zero', count <= 0);
        if (badge.textContent !== text) {
            badge.textContent = text;
            badge.classList.remove('is-pop');
            void badge.offsetWidth;      // restart the pop animation
            badge.classList.add('is-pop');
        }
    }

    function build() {
        if (document.querySelector('.fs-tabbar')) return;
        const active = currentKey();
        const nav = document.createElement('nav');
        nav.className = 'fs-tabbar';
        nav.setAttribute('aria-label', 'Primary');
        nav.innerHTML = TABS.map((t) =>
            '<a class="fs-tab' + (t.key === active ? ' is-active' : '') + '" href="' + fsUrl(t.href) + '"' +
            (t.key === active ? ' aria-current="page"' : '') + '>' +
                '<span class="fs-tab-ico" aria-hidden="true">' +
                    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" ' +
                    'stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' + t.icon + '</svg>' +
                    (t.badge ? '<span class="fs-tab-badge is-zero">0</span>' : '') +
                '</span>' +
                '<span class="fs-tab-label">' + t.label + '</span>' +
            '</a>'
        ).join('');
        document.body.appendChild(nav);
        updateBadge();
    }

    document.addEventListener('cart:update', updateBadge);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', build);
    } else {
        build();
    }
})();

// ===== DROP ALERT BANNER (email capture for new-drop notifications) =====
// A floating popup, styled to match the footer's "Join the movement" glass
// card, shown once per calendar day per visitor (and again right after a
// Google sign-in — a natural signup moment), that captures an email via
// fsSubscribeEmail() into the same Cloudflare Worker used for Nomba orders
// (POST /subscribe → KV, prefix "sub:"), so drops can actually be announced
// later — not a decorative form. See DEPLOY-WORKER.md for the (optional)
// owner-notification email setup and how to pull the subscriber list.
(function dropAlertBanner() {
    const SHOWN_KEY = 'fs_drop_alert_shown_date';
    const SUBSCRIBED_KEY = 'fs_drop_alert_subscribed';

    // Don't distract someone mid-payment.
    if (/checkout\.html$/i.test(window.location.pathname)) return;

    function todayStr() {
        const d = new Date();
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let bannerEl = null;

    function closeBanner() {
        if (!bannerEl) return;
        const el = bannerEl;
        bannerEl = null;
        el.classList.remove('is-in');
        setTimeout(() => el.remove(), 250);
    }

    function buildBanner(opts) {
        // Replacing an already-open banner (e.g. sign-in fires while the daily
        // one is still up) removes it INSTANTLY, not via closeBanner()'s fade —
        // fading the old one out while fading the new one in at the same fixed
        // position double-exposed both for ~250ms. closeBanner() (animated) is
        // reserved for genuine dismiss/success-close, where there's no
        // replacement banner competing for the same screen position.
        if (bannerEl) { bannerEl.remove(); bannerEl = null; }
        const el = document.createElement('div');
        el.className = 'fs-drop-banner';
        el.setAttribute('role', 'complementary');
        el.setAttribute('aria-label', 'New drop alerts sign-up');
        el.innerHTML =
            '<button type="button" class="fs-drop-close" aria-label="Dismiss">' +
                '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
            '</button>' +
            '<p class="fs-drop-pretitle">Join the movement</p>' +
            '<h4 class="fs-drop-title">Be first on every <span class="accent">drop</span>.</h4>' +
            '<p class="fs-drop-sub">Early access. Exclusive colorways. Members-only restocks.</p>' +
            '<form class="fs-drop-form" novalidate>' +
                '<div class="fs-drop-field">' +
                    '<svg class="fs-drop-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>' +
                    '<input type="email" class="fs-drop-input" placeholder="your@email.com" aria-label="Email address" required>' +
                '</div>' +
                '<button type="submit" class="fs-drop-submit">' +
                    '<span>Subscribe</span>' +
                    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>' +
                '</button>' +
            '</form>' +
            '<p class="fs-drop-hint" aria-live="polite"></p>';

        document.body.appendChild(el);
        bannerEl = el;
        requestAnimationFrame(() => el.classList.add('is-in'));

        const input = el.querySelector('.fs-drop-input');
        if (opts && opts.email) input.value = opts.email;

        el.querySelector('.fs-drop-close').addEventListener('click', closeBanner);

        const form = el.querySelector('.fs-drop-form');
        const hint = el.querySelector('.fs-drop-hint');
        const submitBtn = el.querySelector('.fs-drop-submit');
        const submitLabel = submitBtn.querySelector('span');

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const value = input.value.trim();
            if (!emailRegex.test(value)) {
                hint.classList.add('is-error');
                hint.textContent = 'Drop a valid email so we can reach you.';
                input.focus();
                return;
            }
            hint.classList.remove('is-error');
            hint.textContent = 'Adding you to the list…';
            submitLabel.textContent = 'Sending…';
            submitBtn.disabled = true;
            try {
                const data = await fsSubscribeEmail(value, opts && opts.source || 'banner');
                localStorage.setItem(SUBSCRIBED_KEY, '1');
                hint.classList.remove('is-error');
                hint.textContent = data.alreadySubscribed
                    ? "You're already on the list, thanks!"
                    : "You're on the list! Watch your inbox.";
                submitLabel.textContent = 'Added';
                setTimeout(closeBanner, 2200);
            } catch (err) {
                hint.classList.add('is-error');
                hint.textContent = "Couldn't reach the server. Try again in a moment.";
                submitLabel.textContent = 'Subscribe';
                submitBtn.disabled = false;
            }
        });
    }

    function run() {
        if (localStorage.getItem(SUBSCRIBED_KEY) === '1') return;
        if (localStorage.getItem(SHOWN_KEY) === todayStr()) return;
        localStorage.setItem(SHOWN_KEY, todayStr());
        setTimeout(() => buildBanner({ source: 'daily' }), 1400);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();

    // Right after a successful Google sign-in (a natural signup moment),
    // show it immediately — bypassing the once-a-day gate — prefilled with
    // their Google email, unless they're already subscribed.
    document.addEventListener('user:update', (e) => {
        const user = e.detail && e.detail.user;
        if (!user || localStorage.getItem(SUBSCRIBED_KEY) === '1') return;
        localStorage.setItem(SHOWN_KEY, todayStr());
        setTimeout(() => buildBanner({ name: user.name, email: user.email, source: 'signin' }), 500);
    });
})();

/* ==============================================================
   PAGE HERO LOOKBOOK — slanted strips of our own fashion photos behind the
   banner on every inner page, tinted into the brand green (styles in
   base.css). To change which shots a page shows, edit SETS below; the
   photos are small crops in images/hero/ (names = gallery IMG numbers).
   ============================================================== */
(function heroLookbook() {
    const hero = document.querySelector('.page-hero');
    const me = document.currentScript && document.currentScript.src;
    if (!hero || !me || hero.querySelector('.page-hero-lookbook')) return;

    const SETS = {
        shop:     ['6417', '6422', '6423', '6434', '6414', '6440', '6431', '6427'],
        about:    ['6424', '6427', '6423', '6418', '6432', '6443', '6422', '6413'],
        contact:  ['6414', '6413', '6424', '6434', '6428', '6440', '6417', '6431'],
        cart:     ['6440', '6434', '6423', '6414', '6417', '6424', '6432', '6422'],
        checkout: ['6443', '6422', '6417', '6424', '6434', '6413', '6431', '6432'],
        orders:   ['6432', '6423', '6428', '6414', '6440', '6434', '6418', '6427'],
        product:  ['6424', '6422', '6440', '6431', '6434', '6417', '6423', '6414'],
        other:    ['6431', '6434', '6424', '6440', '6422', '6417', '6427', '6423']
    };
    const path = window.location.pathname;
    const page = path.indexOf('/products/') !== -1
        ? 'product'
        : path.split('/').pop().replace('.html', '');
    const count = window.innerWidth <= 720 ? 4 : window.innerWidth <= 1400 ? 6 : 8;

    const wall = document.createElement('div');
    wall.className = 'page-hero-lookbook';
    wall.setAttribute('aria-hidden', 'true');
    (SETS[page] || SETS.other).slice(0, count).forEach((id, i) => {
        const strip = document.createElement('span');
        strip.className = 'page-hero-look';
        strip.style.setProperty('--i', i);
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.src = new URL('../images/hero/' + id + '.webp', me).href;
        strip.appendChild(img);
        wall.appendChild(strip);
    });

    const bg = hero.querySelector('.page-hero-bg');
    hero.insertBefore(wall, bg ? bg.nextSibling : hero.firstChild);
})();

/* ==============================================================
   ARTWORK VIEWER — any element with data-art-zoom="<image>" opens that
   image full screen; tap the picture again to zoom in and pan around.
   ============================================================== */
(function artworkViewer() {
    const triggers = document.querySelectorAll('[data-art-zoom]');
    if (!triggers.length || typeof HTMLDialogElement === 'undefined') return;

    const dialog = document.createElement('dialog');
    dialog.className = 'art-dialog';
    dialog.setAttribute('aria-label', 'Artwork viewer');
    dialog.innerHTML = '<button type="button" class="art-dialog-close" aria-label="Close">&times;</button>' +
        '<div class="art-dialog-scroll"><img alt=""></div>';
    document.body.appendChild(dialog);
    const img = dialog.querySelector('img');

    triggers.forEach((trigger) => {
        trigger.addEventListener('click', () => {
            img.src = trigger.dataset.artZoom;
            img.alt = trigger.dataset.artAlt || '';
            dialog.classList.remove('is-zoomed');
            dialog.showModal();
        });
    });

    dialog.addEventListener('click', (e) => {
        if (e.target === img) dialog.classList.toggle('is-zoomed');
        else dialog.close();
    });
})();
