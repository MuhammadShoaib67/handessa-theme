/* ==========================================================================
   Handessa v2 — theme.js (vanilla JS, no dependencies)
   Powers: announcement dismiss, mobile menu, search overlay, cart drawer
   (AJAX Cart API), product gallery / variants / quantity / wishlist,
   testimonial slider, newsletter validation, back-to-top.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var routes = (window.theme && window.theme.routes) || {};
  var moneyFormat = (window.theme && window.theme.moneyFormat) || '${{amount}}';

  function formatMoney(cents) {
    // Shopify money_format is like "${{amount}}" — replace the placeholder.
    var amount = (cents / 100).toFixed(2);
    return moneyFormat.replace('{{amount}}', amount).replace('{{ amount }}', amount);
  }
  function announce(msg) {
    var region = $('[data-live-region]');
    if (region) { region.textContent = ''; window.setTimeout(function () { region.textContent = msg; }, 50); }
  }
  function postJSON(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) { if (!r.ok) { throw new Error('Request failed: ' + r.status); } return r.json(); });
  }
  function getCart() { return fetch('/cart.js', { headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }); }

  /* ---------- 1. Announcement bar: dismiss, remembered in localStorage ---------- */
  var annBar = $('[data-announcement-bar]');
  var annClose = $('[data-announcement-close]');
  if (annBar) {
    try {
      if (window.localStorage.getItem('handessa_announcement_dismissed') === '1') { annBar.hidden = true; }
    } catch (e) { /* storage unavailable — bar stays visible */ }
    if (annClose) {
      annClose.addEventListener('click', function () {
        annBar.hidden = true;
        try { window.localStorage.setItem('handessa_announcement_dismissed', '1'); } catch (e) {}
      });
    }
  }

  /* ---------- 2. Mobile menu ---------- */
  var menuToggle = $('[data-menu-toggle]');
  var mobileMenu = $('[data-mobile-menu]');
  var menuClose = $('[data-menu-close]');
  var menuOverlay = $('[data-menu-overlay]');
  function openMenu() { if (mobileMenu) { mobileMenu.classList.add('is-open'); document.body.style.overflow = 'hidden'; if (menuToggle) menuToggle.setAttribute('aria-expanded', 'true'); } }
  function closeMenu() { if (mobileMenu) { mobileMenu.classList.remove('is-open'); document.body.style.overflow = ''; if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false'); } }
  if (menuToggle) { menuToggle.addEventListener('click', openMenu); }
  if (menuClose) { menuClose.addEventListener('click', closeMenu); }
  if (menuOverlay) { menuOverlay.addEventListener('click', closeMenu); }
  if (mobileMenu) {
    $$('a', mobileMenu).forEach(function (link) { link.addEventListener('click', closeMenu); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); closeSearch(); closeCart(); } });

  /* ---------- 3. Search overlay ---------- */
  var searchOverlay = $('[data-search-overlay]');
  var searchInput = $('[data-search-input]');
  function openSearch() {
    if (!searchOverlay) { return; }
    searchOverlay.hidden = false;
    searchOverlay.setAttribute('aria-hidden', 'false');
    if (searchInput) { searchInput.focus(); }
  }
  function closeSearch() {
    if (!searchOverlay) { return; }
    searchOverlay.hidden = true;
    searchOverlay.setAttribute('aria-hidden', 'true');
  }
  $$('[data-search-open]').forEach(function (btn) { btn.addEventListener('click', openSearch); });
  $$('[data-search-close]').forEach(function (btn) { btn.addEventListener('click', closeSearch); });
  if (searchOverlay) {
    searchOverlay.addEventListener('click', function (e) { if (e.target === searchOverlay) { closeSearch(); } });
  }

  /* ---------- 4. Cart drawer (AJAX Cart API) ---------- */
  var drawer = $('[data-cart-drawer]');
  var overlay = $('[data-cart-overlay]');
  var FREE_SHIPPING_THRESHOLD = 75; // USD — matches settings.free_shipping_threshold default
  var thresholdEl = $('[data-free-shipping-threshold]');
  if (thresholdEl && thresholdEl.value) { FREE_SHIPPING_THRESHOLD = parseFloat(thresholdEl.value) || 75; }

  function openCart() {
    if (!drawer) { return; }
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    if (overlay) { overlay.hidden = false; }
    document.body.style.overflow = 'hidden';
    renderCart();
  }
  function closeCart() {
    if (!drawer) { return; }
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    if (overlay) { overlay.hidden = true; }
    document.body.style.overflow = '';
  }
  $$('[data-cart-open]').forEach(function (btn) { btn.addEventListener('click', openCart); });
  $$('[data-cart-close]').forEach(function (btn) { btn.addEventListener('click', closeCart); });
  if (overlay) { overlay.addEventListener('click', closeCart); }

  function cartItemHTML(item) {
    var variant = item.variant_title && item.variant_title !== 'Default Title' ? '<span class="cart-drawer-item__variant">' + item.variant_title + '</span>' : '';
    var img = item.image ? '<img src="' + item.image.replace(/(\.[a-z]+)$/i, '_144x144$1') + '" alt="' + item.title.replace(/"/g, '&quot;') + '" loading="lazy">' : '';
    return '<div class="cart-drawer-item">' + img +
      '<div class="cart-drawer-item__info">' +
        '<a class="cart-drawer-item__title" href="' + item.url + '">' + item.product_title + '</a>' + variant +
        '<div class="cart-drawer-item__row">' +
          '<span class="qty-stepper">' +
            '<button type="button" data-cart-qty-change="' + item.key + '" data-qty="' + (item.quantity - 1) + '" aria-label="Decrease quantity">&minus;</button>' +
            '<input type="number" value="' + item.quantity + '" min="0" aria-label="Quantity" data-cart-qty-input="' + item.key + '" readonly>' +
            '<button type="button" data-cart-qty-change="' + item.key + '" data-qty="' + (item.quantity + 1) + '" aria-label="Increase quantity">+</button>' +
          '</span>' +
          '<strong>' + formatMoney(item.final_line_price) + '</strong>' +
        '</div>' +
        '<button type="button" class="cart-drawer-item__remove" data-cart-remove="' + item.key + '">Remove</button>' +
      '</div></div>';
  }

  function renderCart() {
    var itemsEl = $('[data-cart-items]');
    var footerEl = $('[data-cart-footer]');
    var subtotalEl = $('[data-cart-subtotal]');
    var shippingText = $('[data-shipping-text]');
    var shippingFill = $('[data-shipping-fill]');
    if (!itemsEl) { return; }
    getCart().then(function (cart) {
      // Header count badges (all of them)
      $$('[data-cart-count]').forEach(function (el) { el.textContent = cart.item_count; });
      var countBadge = $('.cart-count');
      if (countBadge) { countBadge.hidden = cart.item_count === 0; }
      if (cart.item_count === 0) {
        itemsEl.innerHTML = '<p class="cart-drawer__empty">Your cart is empty.</p>';
        if (footerEl) { footerEl.hidden = true; }
        if (shippingText) { shippingText.textContent = 'Free shipping on orders over ' + formatMoney(FREE_SHIPPING_THRESHOLD * 100) + '.'; }
        if (shippingFill) { shippingFill.style.width = '0%'; }
        return;
      }
      itemsEl.innerHTML = cart.items.map(cartItemHTML).join('');
      if (footerEl) { footerEl.hidden = false; }
      if (subtotalEl) { subtotalEl.textContent = formatMoney(cart.total_price); }
      // Free-shipping progress
      var remaining = FREE_SHIPPING_THRESHOLD * 100 - cart.total_price;
      var pct = Math.min(100, Math.round((cart.total_price / (FREE_SHIPPING_THRESHOLD * 100)) * 100));
      if (shippingFill) { shippingFill.style.width = pct + '%'; }
      if (shippingText) {
        shippingText.textContent = remaining > 0
          ? 'You are ' + formatMoney(remaining) + ' away from free shipping'
          : 'You have unlocked free shipping!';
      }
      bindCartItemButtons(itemsEl);
    }).catch(function () {
      if (itemsEl) { itemsEl.innerHTML = '<p class="cart-drawer__empty">Could not load your cart. <a href="/cart">View cart</a>.</p>'; }
    });
  }

  function bindCartItemButtons(container) {
    $$('[data-cart-qty-change]', container).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-cart-qty-change');
        var qty = parseInt(btn.getAttribute('data-qty'), 10);
        changeLine(key, qty);
      });
    });
    $$('[data-cart-remove]', container).forEach(function (btn) {
      btn.addEventListener('click', function () { changeLine(btn.getAttribute('data-cart-remove'), 0); });
    });
  }
  function changeLine(key, qty) {
    postJSON('/cart/change.js', { id: key, quantity: qty })
      .then(function () { renderCart(); })
      .catch(function () { announce('Could not update your cart. Please try again.'); });
  }

  // Add to cart — product forms + quick-add buttons (event delegation, works for dynamically added cards too)
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || !form.matches('[data-add-to-cart-form], [data-product-form]')) { return; }
    e.preventDefault();
    var btn = $('[data-add-to-cart-submit]', form);
    var originalText = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Adding...'; }
    var formData = new FormData(form);
    fetch('/cart/add.js', { method: 'POST', body: formData, headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) { throw new Error('Add failed'); } return r.json(); })
      .then(function () { announce('Added to cart'); openCart(); })
      .catch(function () { announce('Could not add to cart. Please try again.'); if (btn) { btn.disabled = false; btn.textContent = originalText; } })
      .finally(function () { if (btn) { btn.disabled = false; btn.textContent = originalText; } });
  });
  document.addEventListener('click', function (e) {
    var quick = e.target.closest('[data-quick-add]');
    if (!quick) { return; }
    e.preventDefault();
    var variantId = quick.getAttribute('data-quick-add');
    quick.disabled = true;
    var originalText = quick.textContent;
    quick.textContent = 'Adding...';
    postJSON('/cart/add.js', { id: variantId, quantity: 1 })
      .then(function () { announce('Added to cart'); openCart(); })
      .catch(function () { announce('Could not add to cart. Please try again.'); })
      .finally(function () { quick.disabled = false; quick.textContent = originalText; });
  });
  // Initial header count sync (no drawer open needed)
  getCart().then(function (cart) {
    $$('[data-cart-count]').forEach(function (el) { el.textContent = cart.item_count; });
    var badge = $('.cart-count');
    if (badge) { badge.hidden = cart.item_count === 0; }
  }).catch(function () { /* cart unavailable — drawer still works on open */ });

  /* ---------- 5. Product page: gallery, variants, quantity, wishlist ---------- */
  var productForm = $('[data-product-form]');
  if (productForm) {
    // Gallery thumbnails switch the main image
    var mainImg = $('[data-gallery-main-img]');
    $$('[data-gallery-thumb]').forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        var full = thumb.getAttribute('data-full-src');
        var alt = thumb.getAttribute('data-alt') || '';
        if (mainImg && full) { mainImg.src = full; mainImg.alt = alt; }
        $$('[data-gallery-thumb]').forEach(function (t) { t.classList.remove('is-active'); });
        thumb.classList.add('is-active');
      });
    });

    // Variant pills: change price + featured image, update hidden variant id
    var variantDataEl = $('[data-variant-json]');
    var variants = [];
    try { variants = variantDataEl ? JSON.parse(variantDataEl.textContent) : []; } catch (err) { variants = []; }
    var priceEl = $('[data-product-price]');
    var compareEl = $('[data-product-compare-price]');
    var idInput = $('[data-variant-id-input]', productForm);
    var selected = {}; // option name -> chosen value
    // Seed from the server-rendered selected pills (option.selected_value),
    // so a single-option click still resolves the full variant.
    $$('[data-variant-pill].is-selected').forEach(function (pill) {
      selected['option' + pill.getAttribute('data-option-index')] = pill.getAttribute('data-value');
    });
    function currentVariant() {
      return variants.find(function (v) {
        return v.options.every(function (opt, i) {
          var name = v.options.length > 1 ? ('option' + (i + 1)) : 'option1';
          return selected[name] === opt || selected['option' + (i + 1)] === opt;
        });
      });
    }
    function updateVariantUI() {
      var variant = currentVariant();
      if (!variant) { return; }
      if (idInput) { idInput.value = variant.id; }
      if (priceEl) { priceEl.textContent = formatMoney(variant.price); }
      if (compareEl) {
        if (variant.compare_at_price && variant.compare_at_price > variant.price) {
          compareEl.textContent = formatMoney(variant.compare_at_price);
          compareEl.hidden = false;
        } else { compareEl.hidden = true; }
      }
      if (variant.featured_image && mainImg) { mainImg.src = variant.featured_image.src; }
      var submitBtn = $('[data-add-to-cart-submit]', productForm);
      var buyBtn = $('[data-buy-now]', productForm);
      [submitBtn, buyBtn].forEach(function (b) { if (b) { b.disabled = !variant.available; } });
      if (submitBtn) { submitBtn.textContent = variant.available ? 'Add to cart' : 'Sold out'; }
    }
    $$('[data-variant-pill]').forEach(function (pill) {
      pill.addEventListener('click', function () {
        var group = pill.getAttribute('data-option-index');
        selected['option' + group] = pill.getAttribute('data-value');
        $$('[data-variant-pill][data-option-index="' + group + '"]').forEach(function (p) { p.classList.remove('is-selected'); });
        pill.classList.add('is-selected');
        updateVariantUI();
      });
    });
    // Quantity stepper on the product form
    $$('[data-qty-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var input = $('[data-qty-input]', productForm);
        if (!input) { return; }
        var val = parseInt(input.value, 10) || 1;
        var delta = parseInt(btn.getAttribute('data-qty-btn'), 10);
        input.value = Math.max(1, val + delta);
      });
    });
    // Buy it now: add via AJAX then go straight to checkout
    var buyBtn = $('[data-buy-now]', productForm);
    if (buyBtn) {
      buyBtn.addEventListener('click', function (e) {
        e.preventDefault();
        if (!idInput) { return; }
        var qtyInput = $('[data-qty-input]', productForm);
        var qty = qtyInput ? parseInt(qtyInput.value, 10) || 1 : 1;
        buyBtn.disabled = true;
        buyBtn.textContent = 'Redirecting...';
        postJSON('/cart/add.js', { id: idInput.value, quantity: qty })
          .then(function () { window.location.href = '/checkout'; })
          .catch(function () { announce('Could not add to cart. Please try again.'); buyBtn.disabled = false; buyBtn.textContent = 'Buy it now'; });
      });
    }
  }

  // Wishlist heart: toggles + persists in localStorage (per product handle)
  var WISH_KEY = 'handessa_wishlist';
  function getWishlist() {
    try { return JSON.parse(window.localStorage.getItem(WISH_KEY)) || []; } catch (e) { return []; }
  }
  function saveWishlist(list) {
    try { window.localStorage.setItem(WISH_KEY, JSON.stringify(list)); } catch (e) {}
  }
  $$('[data-wishlist-toggle]').forEach(function (btn) {
    var handle = btn.getAttribute('data-wishlist-toggle');
    if (getWishlist().indexOf(handle) !== -1) { btn.classList.add('is-active'); btn.setAttribute('aria-pressed', 'true'); }
    btn.addEventListener('click', function () {
      var list = getWishlist();
      var i = list.indexOf(handle);
      if (i === -1) { list.push(handle); btn.classList.add('is-active'); btn.setAttribute('aria-pressed', 'true'); announce('Added to wishlist'); }
      else { list.splice(i, 1); btn.classList.remove('is-active'); btn.setAttribute('aria-pressed', 'false'); announce('Removed from wishlist'); }
      saveWishlist(list);
    });
  });

  /* ---------- 6. Testimonial slider ---------- */
  var slider = $('[data-testimonial-slider]');
  if (slider) {
    var slides = $$('[data-testimonial-slide]', slider);
    var dots = $$('[data-testimonial-dot]', slider);
    var current = 0;
    var timer = null;
    function show(i) {
      if (!slides.length) { return; }
      current = (i + slides.length) % slides.length;
      slides.forEach(function (s, idx) { s.classList.toggle('is-active', idx === current); });
      dots.forEach(function (d, idx) { d.classList.toggle('is-active', idx === current); d.setAttribute('aria-current', idx === current ? 'true' : 'false'); });
    }
    function startAuto() { stopAuto(); timer = window.setInterval(function () { show(current + 1); }, 6000); }
    function stopAuto() { if (timer) { window.clearInterval(timer); timer = null; } }
    $$('[data-testimonial-prev]', slider).forEach(function (b) { b.addEventListener('click', function () { show(current - 1); startAuto(); }); });
    $$('[data-testimonial-next]', slider).forEach(function (b) { b.addEventListener('click', function () { show(current + 1); startAuto(); }); });
    dots.forEach(function (d, idx) { d.addEventListener('click', function () { show(idx); startAuto(); }); });
    slider.addEventListener('mouseenter', stopAuto);
    slider.addEventListener('mouseleave', startAuto);
    show(0);
    startAuto();
  }

  /* ---------- 7. Newsletter: client-side email validation ---------- */
  $$('[data-newsletter-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      var email = $('input[type="email"]', form);
      var msg = $('[data-newsletter-message]', form);
      var value = email ? email.value.trim() : '';
      var valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      if (!valid) {
        e.preventDefault();
        if (msg) { msg.textContent = 'Please enter a valid email address.'; msg.className = 'newsletter__message form-error'; msg.hidden = false; }
        if (email) { email.focus(); }
        return;
      }
      // Valid: let the Shopify customer form submit normally; show inline success
      // when Shopify returns with ?customer_posted=true (handled below on load).
      if (msg) { msg.hidden = true; }
    });
  });
  // Shopify customer form posts back to the same page with ?customer_posted=true
  if (/[?&]customer_posted=true/.test(window.location.search)) {
    $$('[data-newsletter-message]').forEach(function (msg) {
      msg.textContent = 'Thank you for subscribing! Welcome to the Handessa family.';
      msg.className = 'newsletter__message form-success';
      msg.hidden = false;
    });
  }

  /* ---------- 8. Back to top ---------- */
  var backBtn = $('[data-back-to-top]');
  if (backBtn) {
    window.addEventListener('scroll', function () {
      backBtn.hidden = window.scrollY < 400;
    }, { passive: true });
    backBtn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }
})();
