# Handessa Theme v2

Premium Shopify theme (Online Store 2.0) for **Handessa** — handmade crochet,
boho wall hangings, artisanal home decor and handcrafted accessories.
Tagline: *"Where Every Loop Becomes Love."*

Palette: creamy ivory `#FFF9F3`, soft peach `#F6D9C4`, muted sage `#A8B5A0`,
blush pink `#F4C7C3`, warm terracotta `#C67B5C` (primary accent), gentle taupe
`#B8A99A`, charcoal text `#2B2B2B`, soft coral `#E07856`.
Fonts: Playfair Display (headings) + Inter (body), loaded from Google Fonts.

## What actually works (no dead buttons)

- Sticky header; mobile menu opens/closes, closes on link click, X, overlay and Esc.
- Search icon opens a search overlay; the form submits to `/search` with real results.
- Cart drawer: AJAX add-to-cart from product pages and quick-add buttons,
  quantity +/− and remove inside the drawer via the Cart API, live subtotal,
  free-shipping progress bar toward $75, checkout goes to `/checkout`.
- Product page: gallery thumbnails switch the main image; variant pills change
  price and featured image; quantity stepper; Buy it now goes to checkout;
  wishlist heart toggles and persists in `localStorage`.
- Collection page: sort dropdown really sorts (`?sort_by=`), tag filter pills
  really filter (filtered collection URLs), pagination works, product count updates.
- Testimonials: slider with prev/next arrows and dots, auto-advance every 6s,
  pauses on hover.
- Newsletter: client-side email validation + inline success message
  (Shopify customer form).
- Announcement bar: dismiss (X) button, remembered via `localStorage`.
- Back-to-top button appears on scroll and scrolls to top.
- Footer/header links all point to real routes; header nav uses the Main menu
  linklist with built-in fallback links.

## Images

All 17 images are real photos bundled in `assets/` (hero, 4 collection
covers, collection banner, 4 product images, Our Story, 6 Instagram tiles).
Hero, Our Story and Instagram tiles are wired as theme fallbacks and can be
replaced in the theme editor. Collection covers and product images are set in
Shopify admin (collection featured images / product images).

## Install

1. In Shopify admin go to **Online Store → Themes → Add theme → Upload zip file**.
2. Upload `handessa-theme-v2.zip`.
3. Click **Preview** to check it on the live store data, then **Publish**
   when happy.
4. Uploading does **not** replace the live theme until you click Publish.
   The current live theme stays untouched until then.
5. Or install straight from GitHub: **Online Store → Themes → Add theme →
   Connect from GitHub** → pick this repo. Shopify pulls the theme from here.

## Image slots (exact sizes)

| Slot | Size (px) | Where |
|---|---|---|
| Logo | 480 × 160 | Theme settings → Logo |
| Favicon | 32 × 32 | Theme settings → Favicon |
| Hero | 1920 × 1080 (16:9) | Hero section — real image bundled (`assets/hero-banner.jpg`) |
| Collection covers | 1200 × 900 (4:3) | Collection featured image / Featured collections — real images bundled (`assets/collection-*.jpg`) |
| Collection hero banner | 1800 × 771 (21:9) | Collection page header |
| Product images | 1200 × 1200 (square) | Product page gallery + product cards (800 × 800) |
| Story / About image | 1200 × 900 (4:3) | Our story section / About page |
| Instagram tiles | 600 × 600 (square) | Instagram preview (6 tiles) |
| Testimonial avatars | 96 × 96 | Testimonials section |
| Social share (OG) | 1200 × 628 | Automatic (logo fallback / placeholder) |

## Structure

- `layout/` — `theme.liquid`, `password.liquid`
- `config/` — `settings_schema.json` (top-level array), `settings_data.json`
- `locales/` — `en.default.json`
- `assets/` — `base.css`, `theme.js` (vanilla JS, commented)
- `sections/` — 21 sections, each with a `{% schema %}`
- `snippets/` — `product-card`, `pagination`, `price`, `meta-tags`
- `templates/` — `index`, `collection`, `product`, `cart`, `page`,
  `page.about`, `page.contact`, `search`, `404`,
  `customers/login`, `customers/register`, `customers/account`

## Notes

- Free-shipping threshold defaults to $75 (Theme settings → Free shipping).
- Store email: `info@handessa.shop` · Instagram: https://instagram.com/handessa
- Built as v2 from scratch in `~/workspace/handessa-theme-v2/`; v1 in
  `~/workspace/handessa-theme/` was not touched.
