---
title: "Horizon's Cross-File Systems: What to Touch for Each Feature"
description: Every other page in this chapter groups Horizon's files by type. This one groups them by feature — the real set of files you'd open together to change colors, hover states, cart behavior, and more.
---

**TL;DR:** [27.6](/horizon-codebase-tour/sections-blocks-snippets-and-assets/) groups Horizon's files by *type* — sections, blocks, snippets. This page groups them the other way: by *feature*. If you need to touch "colors," that's not one file, it's a specific, countable set of files across every type, and this page lists exactly which ones for every major system in the theme — verified by grepping the real source for who actually renders what.

Knowing a theme's file *types* doesn't tell you which files move together when you change one thing. Change how hover states work and you're not touching "a snippet" — you're touching a specific chain of three or four files that call each other in a fixed order. This page is that map, one system at a time, built by grepping Horizon's real source (version `4.4.0`) for every `{% render %}` call, so each file list below is something you can re-verify yourself with the same grep.

## How to read each table

Every system below follows the same shape: a short description of what the system does, a table of the files involved with their type and role, and — where it adds real clarity — the actual render chain showing which file calls which. "Type" is one of `section`, `block`, `snippet`, or `asset` (JS/SVG). A file appearing in more than one system's table is normal and expected — `contrast-override.liquid` alone is called from 60 different files, because color contrast is a cross-cutting concern, not a single feature.

## System 1: Colors & contrast correction

Touch this system when a merchant's palette choice needs to flow through to text, backgrounds, and borders with automatic contrast correction. [27.2](/horizon-codebase-tour/how-horizon-sets-up-colors/) covers the math in full; this is just the file list.

| File | Type | Role |
|---|---|---|
| `config/settings_schema.json` | config | Defines the `color_palette` setting merchants actually edit |
| `snippets/color-palette.liquid` | snippet | Reads the palette setting, writes `--color-*` custom properties |
| `snippets/contrast-override.liquid` | snippet | The sentinel-loop contrast correction itself — rendered by 60 other files |
| `snippets/brightness-opacities.liquid` | snippet | Shared brightness/opacity math `contrast-override` and `color-palette` both call |
| `layout/theme.liquid` | layout | Renders `color-palette` once, near the top, before anything needs the variables |

`contrast-override` is rendered from 60 files across every section and block category — every section file, `blocks/accordion.liquid`, `blocks/filters.liquid`, `snippets/product-card.liquid`, and more. That number alone is why Horizon treats this as infrastructure rather than a per-section concern: any new section with a custom background color setting needs to render it too (see [27.10](/horizon-codebase-tour/building-a-client-theme-from-figma-on-horizon/#step-4-for-a-genuinely-new-section-build-it-to-look-like-it-belongs)).

## System 2: Hover states derived from color

A separate, smaller system layered on top of System 1 — Horizon doesn't store a merchant-chosen hover color, it derives one from the base color at render time.

| File | Type | Role |
|---|---|---|
| `snippets/util-palette-hover-shift.liquid` | snippet | The brightness-bucket lighten/darken math itself |
| `snippets/resolve-custom-hover.liquid` | snippet | Decides between a merchant's explicit hover color and the derived fallback |
| `snippets/button-custom-styles.liquid` | snippet | Calls `resolve-custom-hover` for the button component |
| `snippets/variant-button-custom-styles.liquid` | snippet | Same resolution, for variant-picker buttons |
| `snippets/gift-card-recipient-button-custom-styles.liquid` | snippet | Same resolution, for the gift-card recipient form's button |
| `snippets/card-hover-effect-styles.liquid` | snippet | A separate, self-contained hover effect for product/collection cards (no color derivation) |

The render chain here is strict: `button-custom-styles.liquid` → `resolve-custom-hover.liquid` → `util-palette-hover-shift.liquid`. If you're adding a fourth component with a custom hover-capable button, follow that exact three-file chain rather than reimplementing the brightness math inline.

## System 3: Typography & design tokens

Touch this system for anything about fonts, type scale, or the `--font-*` custom properties every heading and paragraph in the theme reads from. [27.3](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/) covers the fluid-clamp math in full.

| File | Type | Role |
|---|---|---|
| `config/settings_schema.json` | config | Font-picker and type-scale settings |
| `snippets/theme-styles-variables.liquid` | snippet | The entire token system — reads settings, writes every `--font-*` custom property |
| `layout/theme.liquid` | layout | Renders `theme-styles-variables` once, theme-wide |
| `snippets/menu-font-styles.liquid` | snippet | Menu-specific type overrides layered on top of the base tokens |
| `snippets/submenu-font-styles.liquid` | snippet | Submenu-specific type overrides |
| `snippets/cart-typography-styles.liquid` | snippet | Cart-specific type overrides |

Any new section's headings should read `var(--font-h2--family)` etc. directly rather than adding a new font setting — that's what keeps a custom section's type in sync when a merchant changes their theme-wide font ([27.10](/horizon-codebase-tour/building-a-client-theme-from-figma-on-horizon/#step-4-for-a-genuinely-new-section-build-it-to-look-like-it-belongs) walks through this for new work).

## System 4: Layout primitives — spacing, borders, size, gap

The shared snippets almost every section and block renders for its own outer-element styling, so padding/border/sizing logic isn't reimplemented per component.

| File | Type | Role | Callers (real count) |
|---|---|---|---|
| `snippets/spacing-style.liquid` | snippet | Padding/margin custom properties, desktop + mobile | 66 |
| `snippets/border-override.liquid` | snippet | Border color/width/radius, contrast-aware | 18 |
| `snippets/layout-panel-style.liquid` | snippet | Panel-level layout (used by card-style components) | — |
| `snippets/gap-style.liquid` | snippet | Grid/flex gap as a reusable custom property | — |
| `snippets/size-style.liquid` | snippet | Width/height custom properties | — |

`snippets/product-card.liquid` alone renders four of these five in sequence (`border-override`, `layout-panel-style`, `spacing-style`, `gap-style`) — a useful single file to read if you want to see all four primitives used together in one real component.

## System 5: Images, video & media loading

The chain that turns a merchant's media setting into a correctly-sized, correctly-prioritized `<img>` or `<video>`. [27.8](/horizon-codebase-tour/how-horizon-loads-images-video-and-media/) covers the `srcset`/`sizes` math in full.

| File | Type | Role |
|---|---|---|
| `snippets/image.liquid` | snippet | The base responsive-image wrapper — `srcset`, `alt` fallback |
| `snippets/resource-image.liquid` | snippet | Image wrapper specialized for a Shopify resource object (collection, blog post) |
| `snippets/media.liquid` | snippet | Dispatches to `image.liquid` or `video.liquid` depending on media type |
| `snippets/video.liquid` | snippet | Native/external video rendering |
| `snippets/background-media.liquid` | snippet | Full-bleed background image/video, with its own fetchpriority strategy |
| `snippets/product-media.liquid` | snippet | Product-specific media dispatch (image, video, or 3D model) |
| `snippets/product-media-gallery-content.liquid` | snippet | The product gallery that renders a list of `product-media` |
| `snippets/util-product-media-sizes-attr.liquid` | snippet | Computes `sizes=""` specifically for the product gallery |
| `snippets/util-product-grid-card-size.liquid` | snippet | Computes the card width that feeds the grid's `sizes=""` math |
| `snippets/util-autofill-img-size-attr.liquid` | snippet | Shared `sizes=""` computation used by `card-gallery.liquid` |
| `snippets/util-mega-menu-img-sizes-attr.liquid` | snippet | Same pattern, scoped to the mega menu's thumbnail images |

The real call chain for a product page's gallery is five files deep: `product-media-gallery-content.liquid` → `product-media.liquid` → `media.liquid` → `image.liquid`/`video.liquid`, with `util-product-media-sizes-attr.liquid` feeding the `sizes` attribute in alongside it. Any new media-heavy section should plug into `media.liquid` rather than writing a new `<img>`/`<video>` dispatch.

## System 6: Product cards & the variant system

| File | Type | Role |
|---|---|---|
| `snippets/product-card.liquid` | snippet | The card itself — renders the four layout primitives from System 4 plus `contrast-override` |
| `snippets/product-card-styles.liquid` | snippet | The card's `*-styles.liquid` CSS split |
| `snippets/product-grid.liquid` | snippet | Lays out a list of cards, computing grid-aware image sizes |
| `snippets/card-gallery.liquid` | snippet | The hover-to-swap image gallery inside a card |
| `blocks/_product-card.liquid`, `_product-card-gallery.liquid`, `_product-card-group.liquid` | block (private) | Internal pieces a card is built from — never merchant-selectable on their own |
| `blocks/variant-picker.liquid` | block | Entry point; renders `variant-main-picker` |
| `snippets/variant-main-picker.liquid` | snippet | Dispatches to dropdown or swatch presentation |
| `snippets/variant-swatches.liquid`, `swatch.liquid`, `swatch-styles.liquid` | snippet | Swatch rendering and its CSS |
| `snippets/price.liquid`, `format-price.liquid`, `unit-price.liquid`, `strikethrough-variant.liquid` | snippet | Price display, including sale/compare-at formatting |
| `assets/variant-picker.js`, `variant-resolution.js` | asset | Client-side variant selection and URL/availability resolution |
| `assets/component-quantity-selector.js` | asset | The quantity stepper shared across product and cart contexts |

This is the system [27.10](/horizon-codebase-tour/building-a-client-theme-from-figma-on-horizon/) is really about when a Figma design shows "a product grid with a slightly different card layout" — check this table against the design before deciding a new card needs to be built from scratch.

## System 7: Cart

| File | Type | Role |
|---|---|---|
| `sections/main-cart.liquid`, `cart-drawer-section.liquid` | section | The full cart page and the drawer entry points |
| `blocks/_cart-products.liquid`, `_cart-summary.liquid`, `_cart-title.liquid` | block (private) | Internal cart-page pieces |
| `snippets/cart-products.liquid`, `cart-summary.liquid`, `cart-items-component.liquid` | snippet | The product list, the totals summary, and the shared items component both the page and drawer use |
| `snippets/cart-drawer.liquid`, `cart-bubble.liquid`, `cart-disclosure-tooltip.liquid` | snippet | The drawer shell, the header cart-count bubble, and its tooltip |
| `blocks/add-to-cart.liquid` | block | The add-to-cart control on a product page |
| `snippets/add-to-cart-button.liquid`, `add-to-cart-button-styles.liquid` | snippet | The button itself and its CSS |
| `assets/cart-drawer.js`, `cart-icon.js`, `cart-note.js`, `cart-discount.js` | asset | Drawer open/close, icon-bubble updates, the order note field, discount-code handling |
| `assets/component-cart-items.js`, `component-cart-quantity-selector.js` | asset | Line-item updates and the cart's quantity stepper |
| `assets/fly-to-cart.js`, `sticky-add-to-cart.js` | asset | The fly-to-cart animation and the sticky add-to-cart bar |

Both the full cart page and the cart drawer render the same `cart-items-component.liquid` — that's the one file to check first if a line-item change needs to show up in both places.

## System 8: Search & filtering

| File | Type | Role |
|---|---|---|
| `sections/search-header.liquid`, `search-results.liquid` | section | The header search trigger and the results page |
| `snippets/search.liquid`, `search-modal.liquid`, `_search-input.liquid` | snippet | The search form, its modal shell, and the shared input |
| `snippets/predictive-search.liquid`, `predictive-search-empty.liquid`, `predictive-search-empty-state.liquid` | snippet | Live-typing results and the no-results state |
| `snippets/predictive-search-products-list.liquid`, `predictive-search-resource-carousel.liquid` | snippet | The two predictive-search result layouts |
| `blocks/filters.liquid` | block | The facet/filter panel entry point |
| `snippets/list-filter.liquid`, `price-filter.liquid`, `filter-remove-buttons.liquid` | snippet | Each filter type's UI and the "remove applied filter" controls |
| `assets/facets.js`, `predictive-search.js`, `search-page-input.js` | asset | Filter-apply behavior (no full page reload) and predictive-search's debounced input |

## System 9: Header, navigation & menus

| File | Type | Role |
|---|---|---|
| `sections/header.liquid`, `header-announcements.liquid` | section | The header itself and the announcement bar above it |
| `blocks/_header-logo.liquid`, `_header-menu.liquid` | block (private) | Internal header pieces |
| `blocks/menu.liquid` | block | A top-level menu item, merchant-configurable |
| `snippets/header-drawer.liquid`, `header-actions.liquid`, `header-row.liquid` | snippet | The mobile drawer trigger, the icon-action cluster, and header layout rows |
| `snippets/mega-menu-list.liquid`, `util-mega-menu-img-sizes-attr.liquid` | snippet | The mega menu's dropdown content and its image-sizing math |
| `snippets/measure-header-heights.liquid` | snippet | JS-free height measurement used for sticky-header offset math |
| `snippets/theme-drawer.liquid`, `theme-drawer-header.liquid`, `theme-drawer-styles.liquid` | snippet | The generic drawer shell every specific drawer (cart, menu) is built from |
| `snippets/cart-drawer.liquid`, `chat-drawer.liquid` | snippet | Specific drawers built on the generic shell |
| `assets/header.js`, `header-drawer.js`, `header-actions.js`, `header-menu.js` | asset | Header behavior, drawer open/close, icon actions, menu interaction |
| `assets/theme-drawer.js` | asset | The shared drawer behavior (including focus trapping — see System 11) every specific drawer's JS extends |

`theme-drawer.liquid`/`theme-drawer.js` is the one pattern worth copying even outside Horizon: one generic, accessible drawer implementation, with the cart drawer, menu drawer, and chat drawer all building on it instead of each reimplementing open/close/focus-trap/`aria-expanded` from scratch.

## System 10: Slideshow & carousel

| File | Type | Role |
|---|---|---|
| `sections/carousel.liquid`, `layered-slideshow.liquid`, `slideshow.liquid` | section | Three different slideshow-family sections |
| `blocks/_carousel-content.liquid`, `_layered-slide.liquid`, `_slide.liquid` | block (private) | Internal slide content for each of the three section types |
| `blocks/comparison-slider.liquid` | block | The separate before/after comparison slider |
| `snippets/slideshow-arrow.liquid`, `slideshow-arrows.liquid`, `slideshow-controls.liquid`, `slideshow-slide.liquid`, `slideshow-styles.liquid` | snippet | Shared slideshow chrome — arrows, dot controls, individual slide markup, CSS |
| `snippets/resource-list-carousel.liquid`, `predictive-search-resource-carousel.liquid` | snippet | Carousel layouts reused for recommendation lists and predictive-search results |
| `assets/slideshow.js`, `layered-slideshow.js`, `comparison-slider.js` | asset | Autoplay/swipe behavior for each variant |

Three separate sections (`carousel`, `layered-slideshow`, `slideshow`) share the same five `slideshow-*` snippets for arrows and controls — if a slide-control bug shows up in one, check whether it's actually in the shared snippet before fixing it three times.

## System 11: Accessibility infrastructure

The small set of files that aren't a visible feature on their own, but that every interactive component in the theme depends on. [27.7](/horizon-codebase-tour/performance-and-accessibility-techniques/) covers the techniques in full.

| File | Type | Role |
|---|---|---|
| `snippets/skip-to-content-link.liquid` | snippet | The skip-navigation link, rendered once from `layout/theme.liquid` plus from `main-collection.liquid`, `search-results.liquid`, and `product-information-content.liquid` for in-page skip targets |
| `assets/focus.js` | asset | Shared `trapFocus`-style utilities |
| `assets/header-drawer.js`, `theme-drawer.js` | asset | Both import `focus.js`'s trap utilities rather than each implementing their own |

If a new custom drawer or modal needs focus trapping, the correct move is importing from `focus.js`, not writing a new trap implementation — that's the whole reason this is a three-file system instead of one utility duplicated per component.

## System 12: Performance infrastructure

| File | Type | Role |
|---|---|---|
| `snippets/scripts.liquid` | snippet | The theme's import map — every ES module gets registered here |
| `snippets/stylesheets.liquid` | snippet | The equivalent registration point for preloaded stylesheets |
| `assets/performance.js` | asset | Performance-API instrumentation, registered through `scripts.liquid` |
| `assets/section-hydration.js` | asset | Lazy section hydration, also registered through `scripts.liquid` |

Both `performance.js` and `section-hydration.js` are only reachable because `scripts.liquid` registers them in the import map — a new theme-wide script needs an entry here too, or it loads as an unmapped, unoptimized `<script>` tag instead (see [27.10](/horizon-codebase-tour/building-a-client-theme-from-figma-on-horizon/#step-4-for-a-genuinely-new-section-build-it-to-look-like-it-belongs)'s note on this).

## System 13: Forms & customer engagement

| File | Type | Role |
|---|---|---|
| `blocks/contact-form.liquid`, `contact-form-submit-button.liquid` | block | The generic contact form and its submit control |
| `snippets/blog-comment-form.liquid` | snippet | The blog comment form |
| `snippets/localization-form.liquid` | snippet | Country/language selector form |
| `blocks/email-signup.liquid` | block | Newsletter signup |
| `snippets/gift-card-recipient-form.liquid`, `gift-card-recipient-form-styles.liquid`, `gift-card-recipient-button-custom-styles.liquid` | snippet | The "send as a gift" recipient form and its styling (including the hover-color resolution from System 2) |
| `assets/gift-card-recipient-form.js` | asset | The recipient form's client-side behavior |

## Key takeaways

- A "feature" in Horizon is almost never one file — it's a verifiable chain of sections, blocks, snippets, and assets that call each other in a fixed order, and every chain above was confirmed by grepping the real source for the actual `{% render %}` calls, not assumed from file names.
- Some files are infrastructure shared across many systems (`contrast-override.liquid` alone has 60 callers, `spacing-style.liquid` has 66) — changing one of these is a theme-wide change, not a per-component one.
- Some systems are a strict, short call chain worth memorizing: hover color resolution is exactly `*-custom-styles.liquid` → `resolve-custom-hover.liquid` → `util-palette-hover-shift.liquid`; product gallery media is exactly `product-media-gallery-content.liquid` → `product-media.liquid` → `media.liquid` → `image.liquid`/`video.liquid`.
- When building something new on top of Horizon, finding which system your change belongs to — and plugging into its existing chain — is what [27.10](/horizon-codebase-tour/building-a-client-theme-from-figma-on-horizon/) means by making a new section "look like it belongs."
- This page's groupings are stable but not exhaustive down to every single file — [27.6](/horizon-codebase-tour/sections-blocks-snippets-and-assets/) remains the complete, counted catalog by file type; use that page to confirm a count, and this one to find the system a change belongs to.

## Further reading

- [27.6. Sections, Blocks & Snippets: The Complete Catalog](/horizon-codebase-tour/sections-blocks-snippets-and-assets/) — the same files, grouped by type instead of by feature
- [27.2. How Horizon Sets Up Colors](/horizon-codebase-tour/how-horizon-sets-up-colors/)
- [27.3. How Horizon Sets Up Typography & Design Tokens](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/)
- [27.5. Naming & Code Conventions in Horizon](/horizon-codebase-tour/naming-and-code-conventions/)
- [27.7. Performance & Accessibility Techniques in Horizon](/horizon-codebase-tour/performance-and-accessibility-techniques/)
- [27.8. How Horizon Loads Images, Video & Media](/horizon-codebase-tour/how-horizon-loads-images-video-and-media/)
- [27.10. Building a Client Theme From a Figma Design, Starting From Horizon](/horizon-codebase-tour/building-a-client-theme-from-figma-on-horizon/)
