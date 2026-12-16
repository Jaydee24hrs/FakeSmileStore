/* ============================================= */
/* === PRODUCT DETAIL SCRIPT (product.html) ==== */
/* ============================================= */

(function () {
    const detailEl = document.getElementById('product-detail');
    const notFoundEl = document.getElementById('pd-not-found');
    const layoutEl = detailEl ? detailEl.querySelector('.pd-layout') : null;
    const tabsEl = detailEl ? detailEl.querySelector('.pd-tabs') : null;
    const relatedEl = detailEl ? detailEl.querySelector('.pd-related') : null;

    // ===== Resolve product =====
    // Static product pages (products/<id>.html, built by tools/build-products.py)
    // carry <body data-product-id>; the legacy product.html template reads ?id=.
    // Static pages arrive fully rendered — this script simply re-hydrates the
    // same DOM (idempotent) and wires up the interactions.
    const params = new URLSearchParams(window.location.search);
    const isStatic = !!document.body.dataset.productId;
    const id = (document.body.dataset.productId || params.get('id') || '').trim();
    const product = typeof getProduct === 'function' ? getProduct(id) : null;

    // Human-readable, unique alt text per view (Image Search + accessibility).
    const altFor = (p, view) => {
        const base = p.name + ' ' + p.tag;
        if (view === 'back') return base + ', back view, FakeSmile streetwear';
        if (view === 'outfit') return base + ' worn as a full FakeSmile outfit';
        return base + ', front view, FakeSmile streetwear';
    };

    if (!product) {
        if (layoutEl) layoutEl.hidden = true;
        if (tabsEl) tabsEl.hidden = true;
        if (relatedEl) relatedEl.hidden = true;
        if (notFoundEl) notFoundEl.hidden = false;
        // Don't let search engines index a "not found" template.
        const nf = document.createElement('meta');
        nf.name = 'robots'; nf.content = 'noindex';
        document.head.appendChild(nf);
        return;
    }

    // ===== SEO (legacy product.html?id= route only) =====
    // Static pages already ship canonical/meta/JSON-LD in their <head>. The
    // legacy template is 301'd to /products/<id> by .htaccess on the live
    // server; if it's ever reached directly, point canonical at the static page
    // and inject the same Product / Breadcrumb JSON-LD so nothing is lost.
    if (!isStatic) (function injectProductSeo() {
        const SITE = 'https://fakesmilestore.com';
        const abs = (p) => SITE + '/' + String(p || '').replace(/^\/+/, '').replace(/ /g, '%20');
        const url = SITE + '/products/' + encodeURIComponent(product.id);
        const fullName = product.name + ' ' + product.tag;
        const desc = (product.description || '').slice(0, 155);

        let canon = document.querySelector('link[rel="canonical"]');
        if (!canon) { canon = document.createElement('link'); canon.rel = 'canonical'; document.head.appendChild(canon); }
        canon.href = url;
        const setMeta = (sel, val) => { const el = document.querySelector(sel); if (el && val) el.content = val; };
        setMeta('meta[name="description"]', desc);
        setMeta('meta[property="og:title"]', document.title);
        setMeta('meta[property="og:description"]', desc);
        setMeta('meta[property="og:url"]', url);
        setMeta('meta[property="og:image"]', abs(product.image));

        const productLd = {
            '@context': 'https://schema.org',
            '@type': 'Product',
            '@id': url + '#product',
            name: fullName,
            url: url,
            image: [product.image, product.backImage, product.completewear].filter(Boolean).map(abs),
            description: product.description || '',
            sku: 'FS-' + product.id.toUpperCase(),
            brand: { '@type': 'Brand', name: 'FakeSmile' },
            manufacturer: { '@id': SITE + '/#org' },
            category: product.category,
            material: product.details && product.details.Material,
            countryOfOrigin: { '@type': 'Country', name: 'Nigeria' },
        };
        if (!product.comingSoon) {
            // NGN price as shown to Naira shoppers (base + per-item markup) —
            // this is the amount actually charged via Nomba.
            const markup = (typeof MARKUP_NGN === 'number') ? MARKUP_NGN : 0;
            const ngn = Math.round((Number(product.price) || 0) + markup);
            productLd.offers = {
                '@type': 'Offer',
                url: url,
                priceCurrency: 'NGN',
                price: String(ngn),
                availability: product.soldOut ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
                itemCondition: 'https://schema.org/NewCondition',
                seller: { '@id': SITE + '/#org' },
                shippingDetails: {
                    '@type': 'OfferShippingDetails',
                    shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'NGN' },
                    shippingDestination: [
                        { '@type': 'DefinedRegion', addressCountry: 'NG' },
                        { '@type': 'DefinedRegion', addressCountry: 'GB' },
                    ],
                    deliveryTime: {
                        '@type': 'ShippingDeliveryTime',
                        handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 3, unitCode: 'DAY' },
                        transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 14, unitCode: 'DAY' },
                    },
                },
                hasMerchantReturnPolicy: { '@id': SITE + '/#returns' },
            };
        }
        const crumbLd = {
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
                { '@type': 'ListItem', position: 2, name: 'Shop', item: SITE + '/shop' },
                { '@type': 'ListItem', position: 3, name: fullName, item: url },
            ],
        };
        [productLd, crumbLd].forEach((obj) => {
            const s = document.createElement('script');
            s.type = 'application/ld+json';
            s.textContent = JSON.stringify(obj);
            document.head.appendChild(s);
        });
    })();

    // ===== Populate hero strip =====
    document.title = `${product.name} ${product.tag} | FakeSmile`;
    const wordmark = document.getElementById('product-wordmark');
    if (wordmark) {
        const w = (product.name || 'DROP').toUpperCase();
        wordmark.textContent = w;
        wordmark.dataset.text = w;
    }
    const crumbCat = document.getElementById('crumb-cat');
    const crumbName = document.getElementById('crumb-name');
    if (crumbCat) {
        crumbCat.textContent = product.category;
        crumbCat.href = fsUrl('shop.html?cat=' + encodeURIComponent(product.category));
    }
    if (crumbName) crumbName.textContent = `${product.name} ${product.tag}`;
    const heroAccent = document.getElementById('hero-title-accent');
    if (heroAccent) heroAccent.textContent = product.tag;
    const heroSub = document.getElementById('hero-sub');
    if (heroSub) heroSub.textContent = `${product.category} · Crafted in Lagos · Free worldwide shipping.`;

    // ===== Populate info panel =====
    const soldOut = !product.comingSoon && !!product.soldOut;
    const badgeEl = document.getElementById('pd-badge');
    if (badgeEl) {
        // One badge: inactive products keep a "Limited" badge but show "Coming
        // Soon" for Bestseller/New/none. Sold-out always shows "Sold Out".
        let badgeText = product.badge;
        if (product.comingSoon) badgeText = (product.badge === 'Limited') ? 'Limited' : 'Coming Soon';
        else if (soldOut) badgeText = 'Sold Out';
        badgeEl.classList.toggle('product-badge-soon', badgeText === 'Coming Soon');
        badgeEl.classList.toggle('product-badge-sold', badgeText === 'Sold Out');
        if (badgeText) {
            badgeEl.textContent = badgeText;
            badgeEl.hidden = false;
        } else {
            badgeEl.hidden = true;
        }
    }

    const imgEl = document.getElementById('pd-image');
    if (imgEl) {
        imgEl.src = fsImg(product.image);
        imgEl.alt = altFor(product, 'front');
    }

    // Review CTA: pre-fill the email subject with this product's name.
    const reviewMail = document.getElementById('pd-review-mail');
    if (reviewMail) {
        reviewMail.href = 'mailto:fakeasmile29@gmail.com?subject=' +
            encodeURIComponent('Review: ' + product.name + ' ' + product.tag) +
            '&body=' + encodeURIComponent('Order number (FS-...): \nHow does it fit? \nA few words: \n(Attach a photo if you like!)');
    }
    // Match the shop card: dim the gallery for coming-soon/sold-out products
    // so the inactive state reads the same on the listing and preview page.
    const galleryEl = document.getElementById('product-detail');
    if (galleryEl) {
        galleryEl.classList.toggle('coming-soon', !!product.comingSoon);
        galleryEl.classList.toggle('sold-out', soldOut);
    }

    const categoryEl = document.getElementById('pd-category');
    if (categoryEl) categoryEl.textContent = product.category;
    const nameEl = document.getElementById('pd-name');
    if (nameEl) nameEl.textContent = product.name;
    const nameTagEl = document.getElementById('pd-name-tag');
    if (nameTagEl) nameTagEl.textContent = product.tag;
    const priceEl = document.getElementById('pd-price');
    if (priceEl) {
        if (product.comingSoon) {
            priceEl.removeAttribute('data-price-ngn');
            priceEl.innerHTML = 'Coming Soon';
            priceEl.classList.add('product-price-soon');
        } else {
            priceEl.setAttribute('data-price-ngn', product.price);
            priceEl.innerHTML = formatMarked(product.price, 1);
        }
    }
    const descEl = document.getElementById('pd-desc');
    if (descEl) descEl.textContent = product.description || '';
    const descLongEl = document.getElementById('pd-desc-long');
    if (descLongEl) descLongEl.textContent = product.description || '';

    const skuEl = document.getElementById('pd-sku');
    if (skuEl) skuEl.textContent = 'FS-' + product.id.toUpperCase();
    const metaCatEl = document.getElementById('pd-meta-cat');
    if (metaCatEl) metaCatEl.textContent = product.category;
    const metaTagEl = document.getElementById('pd-meta-tag');
    if (metaTagEl) metaTagEl.textContent = product.tag;

    // ===== Size chips =====
    const sizeChipsEl = document.getElementById('pd-size-chips');
    const sizeRowEl = document.getElementById('pd-sizes-row');
    let selectedSize = '';
    if (sizeChipsEl) {
        const sizesString = (product.details && product.details.Sizes) ? product.details.Sizes : '';
        const sizes = sizesString.split('/').map((s) => s.trim()).filter(Boolean);
        sizeChipsEl.innerHTML = '';
        if (sizes.length <= 1 && /OS|One/i.test(sizesString)) {
            // Single one-size: show a static chip
            const chip = document.createElement('span');
            chip.className = 'pd-size-chip is-static';
            chip.textContent = sizesString || 'One Size';
            sizeChipsEl.appendChild(chip);
            selectedSize = sizesString || 'One Size';
        } else if (sizes.length) {
            sizes.forEach((s, i) => {
                const chip = document.createElement('button');
                chip.type = 'button';
                chip.className = 'pd-size-chip';
                chip.textContent = s;
                chip.dataset.size = s;
                if (i === 1 || (i === 0 && sizes.length === 1)) {
                    chip.classList.add('selected');
                    selectedSize = s;
                }
                chip.addEventListener('click', () => {
                    sizeChipsEl.querySelectorAll('.pd-size-chip').forEach((c) => c.classList.remove('selected'));
                    chip.classList.add('selected');
                    selectedSize = s;
                });
                sizeChipsEl.appendChild(chip);
            });
            if (!selectedSize) selectedSize = sizes[0];
        } else if (sizeRowEl) {
            sizeRowEl.style.display = 'none';
        }
    }

    // ===== Thumbs — this product's images + partner's image =====
    // Strip is: front, back (if any), completewear (full-set, if any),
    // and the matching partner item (e.g. hoodie shows its joggers, jersey
    // shows its shorts). The user sells tops + bottoms as sets, so the
    // partner thumbnail makes that pairing visible on every product page.
    const thumbsEl = document.getElementById('pd-thumbs');
    const imageFrame = document.getElementById('pd-image-frame');
    if (thumbsEl) {
        thumbsEl.innerHTML = '';
        // Each entry: [site-relative src, alt text for the hero when selected]
        const sources = [[product.image, altFor(product, 'front')]];
        if (product.backImage) sources.push([product.backImage, altFor(product, 'back')]);
        if (product.completewear) sources.push([product.completewear, altFor(product, 'outfit')]);

        // Add the matching partner item's front image (the joggers for a
        // hoodie, the shorts for a jersey, etc.)
        if (product.partner && typeof getProduct === 'function') {
            const partner = getProduct(product.partner);
            if (partner && partner.image) {
                sources.push([partner.image,
                    partner.name + ' ' + partner.tag + ', the matching piece for the ' + product.name + ' ' + product.tag]);
            }
        }

        const activeIndex = 0;

        sources.forEach(([src, alt], i) => {
            const t = document.createElement('button');
            t.type = 'button';
            t.className = 'pd-thumb' + (i === activeIndex ? ' active' : '');
            t.setAttribute('aria-label', 'View: ' + alt);
            const im = document.createElement('img');
            im.src = fsImg(src);
            im.alt = alt;
            t.appendChild(im);
            t.addEventListener('click', () => {
                thumbsEl.querySelectorAll('.pd-thumb').forEach((x) => x.classList.remove('active'));
                t.classList.add('active');
                if (imgEl) {
                    imgEl.style.opacity = '0';
                    setTimeout(() => {
                        imgEl.src = fsImg(src);
                        imgEl.alt = alt;
                        imgEl.style.opacity = '';
                    }, 180);
                }
            });
            thumbsEl.appendChild(t);
        });

        // If the product has only a single image, hide the strip entirely so
        // there's no awkward single-thumb row.
        if (sources.length < 2) thumbsEl.style.display = 'none';
    }

    // ===== Hover-zoom on hero image =====
    if (imageFrame && imgEl) {
        imageFrame.addEventListener('mousemove', (e) => {
            const r = imageFrame.getBoundingClientRect();
            const x = ((e.clientX - r.left) / r.width) * 100;
            const y = ((e.clientY - r.top) / r.height) * 100;
            imgEl.style.transformOrigin = `${x}% ${y}%`;
            imgEl.style.transform = 'scale(1.18)';
        });
        imageFrame.addEventListener('mouseleave', () => {
            imgEl.style.transform = '';
        });
    }

    // ===== Quantity stepper =====
    const qtyValueEl = document.getElementById('pd-qty-value');
    const qtyMinusEl = document.getElementById('pd-qty-minus');
    const qtyPlusEl = document.getElementById('pd-qty-plus');
    let qty = 1;
    function setQty(n) {
        qty = Math.max(1, Math.min(99, n));
        if (qtyValueEl) qtyValueEl.textContent = qty;
    }
    if (qtyMinusEl) qtyMinusEl.addEventListener('click', () => setQty(qty - 1));
    if (qtyPlusEl) qtyPlusEl.addEventListener('click', () => setQty(qty + 1));

    // ===== Add to Cart =====
    const addBtn = document.getElementById('pd-add-btn');
    if (addBtn && (product.comingSoon || soldOut)) {
        addBtn.disabled = true;
        addBtn.setAttribute('aria-disabled', 'true');
        addBtn.classList.add('is-disabled');
        const span = addBtn.querySelector('span');
        if (span) span.textContent = product.comingSoon ? 'Coming Soon' : 'Sold Out';
    } else if (addBtn && typeof addToCart === 'function') {
        addBtn.addEventListener('click', () => {
            addToCart({
                id: product.id,
                name: product.name,
                tag: product.tag,
                size: selectedSize || '',
                price: product.price,
                image: product.image,
                qty: qty,
            });
            const span = addBtn.querySelector('span');
            const original = span ? span.textContent : 'Add To Cart';
            if (span) span.textContent = 'Added!';
            addBtn.classList.add('added');
            setTimeout(() => {
                if (span) span.textContent = original;
                addBtn.classList.remove('added');
            }, 1400);
        });
    }

    // ===== Wishlist (visual only) =====
    const wishBtn = document.getElementById('pd-wish');
    if (wishBtn) {
        wishBtn.addEventListener('click', () => {
            wishBtn.classList.toggle('active');
        });
    }

    // ===== Tabs =====
    const tabBtns = document.querySelectorAll('.pd-tab');
    const tabPanels = document.querySelectorAll('.pd-tab-panel');
    tabBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.tab;
            tabBtns.forEach((b) => {
                b.classList.toggle('active', b === btn);
                b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
            });
            tabPanels.forEach((p) => {
                p.classList.toggle('active', p.dataset.panel === target);
            });
        });
    });

    // ===== Additional Info table =====
    const infoTable = document.querySelector('#pd-info-table tbody');
    if (infoTable && product.details) {
        infoTable.innerHTML = '';
        Object.keys(product.details).forEach((key) => {
            const tr = document.createElement('tr');
            const th = document.createElement('th');
            th.scope = 'row';
            th.textContent = key;
            const td = document.createElement('td');
            td.textContent = product.details[key];
            tr.appendChild(th);
            tr.appendChild(td);
            infoTable.appendChild(tr);
        });
    }

    // ===== Related products (1 of each: hoodie, tee, joggers, shorts, headwear) =====
    const grid = document.getElementById('pd-related-grid');
    if (grid && typeof getRelatedProducts === 'function') {
        const related = getRelatedProducts(product.id);
        grid.innerHTML = '';
        related.forEach((p) => {
            const a = document.createElement('a');
            a.className = 'pd-related-card';
            a.href = productUrl(p.id);
            const pSoldOut = !p.comingSoon && !!p.soldOut;
            a.innerHTML = `
                <div class="pd-related-img">
                    ${(p.comingSoon && p.badge !== 'Limited')
                        ? '<span class="pd-related-soon">Coming Soon</span>'
                        : pSoldOut
                            ? '<span class="pd-related-sold">Sold Out</span>'
                            : (p.badge ? `<span class="pd-related-badge">${p.badge}</span>` : '')}
                    <img loading="lazy" decoding="async" src="${fsImg(p.image)}" alt="${altFor(p, 'front')}">
                </div>
                <div class="pd-related-info">
                    <span class="pd-related-tag">${p.tag}</span>
                    <h4 class="pd-related-name">${p.name}</h4>
                    <div class="pd-related-meta">
                        ${p.comingSoon ? '<span class="pd-related-price product-price-soon">Coming Soon</span>' : `<span class="pd-related-price" data-price-ngn="${p.price}">${formatMarked(p.price, 1)}</span>`}
                        <button type="button" class="pd-related-add" aria-label="Add ${p.name} to cart" data-id="${p.id}">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                        </button>
                    </div>
                </div>
            `;
            grid.appendChild(a);
        });

        // delegated add-to-cart on related cards
        grid.addEventListener('click', (e) => {
            const btn = e.target.closest('.pd-related-add');
            if (!btn) return;
            e.preventDefault();
            e.stopPropagation();
            const pid = btn.dataset.id;
            const p = typeof getProduct === 'function' ? getProduct(pid) : null;
            if (!p || typeof addToCart !== 'function') return;
            addToCart({
                id: p.id,
                name: p.name,
                tag: p.tag,
                price: p.price,
                image: p.image,
            });
            btn.style.transform = 'scale(1.25) rotate(180deg)';
            setTimeout(() => { btn.style.transform = ''; }, 350);
        });
    }
})();
