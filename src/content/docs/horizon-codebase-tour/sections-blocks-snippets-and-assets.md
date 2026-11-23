---
title: "Sections, Blocks & Snippets: The Complete Catalog"
description: Every section, block, and snippet in Horizon's real source, counted and grouped by purpose — including which ones are worth learning from even if you're not building a Shopify theme at all.
---

**TL;DR:** Every section, block, and snippet in Horizon's real source, counted and grouped by purpose — including which ones are worth learning from even if you're not building a Shopify theme at all.

This page replaces an earlier, hedged version of itself that described these folders only in general terms and pointed you to browse GitHub for the real list. That caveat no longer applies: every file named below was counted and categorized directly against Horizon's current source (version `4.4.0`), not reconstructed from memory or Shopify's general documentation. If a later Horizon release adds or removes a file, the categories here will still make sense — you're learning the shape of a real, mature theme, not memorizing a snapshot.

## The real numbers

| Folder | Total | Breakdown |
|---|---|---|
| `sections/` | 42 | — |
| `blocks/` | 95 | 44 public (selectable in the editor), 51 private (internal-only, see below) |
| `snippets/` | 144 | 97 logic snippets, 42 style-only snippets, 5 `util-` prefixed helper snippets |

That's 281 Liquid files total across the three folders a theme developer actually spends most of their time in — genuinely a lot to navigate without some kind of map, which is exactly what the rest of this page is.

## Sections: all 42, grouped by purpose

| Category | Count | Files |
|---|---|---|
| Required page sections (one per JSON template) | 7 | `main-404`, `main-blog-post`, `main-blog`, `main-cart`, `main-collection-list`, `main-collection`, `main-page` |
| Header & footer | 8 | `header`, `header-group.json`, `header-announcements`, `footer`, `footer-group.json`, `footer-utilities`, `password`, `password-footer` |
| Product, collection & cart | 10 | `featured-product`, `featured-product-information`, `product-hotspots`, `product-information`, `product-list`, `product-recommendations`, `quick-order-list`, `cart-drawer-section`, `collection-links`, `collection-list` |
| Search | 4 | `predictive-search`, `predictive-search-empty`, `search-header`, `search-results` |
| Content & marketing (portable to any theme) | 9 | `carousel`, `divider`, `hero`, `layered-slideshow`, `marquee`, `media-with-content`, `slideshow`, `featured-blog-posts`, `logo` |
| Utility / developer-reference | 4 | `custom-liquid`, `section` (a generic block-only wrapper), `_blocks` (a private partial — see the note below), `section-rendering-product-card` (a worked example of the Section Rendering API, not a merchant-facing section) |

The "required page sections" row is the direct, real confirmation of the rule from [2.5. Templates: JSON vs. Liquid](/theme-architecture/templates-json-vs-liquid/): every standard page type needs at least one `main-*` section, and Horizon has exactly one per type, no more. The "Content & marketing" row is the one worth opening first if your interest is in patterns rather than Shopify specifically — `hero`, `marquee`, and `slideshow` are exactly the kind of section a non-Shopify site builds from scratch just as often, and Horizon's versions are real, battle-tested implementations of each.

:::note[`_blocks.liquid` is a private section, not a typo]
The leading-underscore convention covered below for blocks also appears once in `sections/`. `_blocks.liquid` exists purely to be rendered by other sections that need to loop over and output their own blocks in a shared way — it's never selectable from the theme editor itself, the same role a private block plays, just one folder over.
:::

## Blocks: 44 public, 51 private — and why the split exists

Every block file in Horizon falls into one of two groups, and the difference is a single character: a leading underscore.

**Public blocks (44)** have no leading underscore and appear in a section's block picker in the theme editor — a merchant can add, remove, and reorder them. **Private blocks (51)** start with `_` and exist purely as internal implementation pieces, rendered directly by a specific section or another block's own Liquid, never offered to a merchant as something to add themselves. [27.5. Naming & Code Conventions in Horizon](/horizon-codebase-tour/naming-and-code-conventions/) covers this prefix in full — what's worth internalizing here is the scale of it: Horizon has *more* private blocks than public ones, which tells you something real about how a mature theme is actually built. A merchant-facing "Featured Product" section doesn't hand-roll its gallery and price display inline — it composes `_featured-product-gallery`, `_featured-product-price`, and several other private pieces, each small enough to reason about on its own.

### Public blocks (44), grouped by purpose

| Category | Count | Files |
|---|---|---|
| Generic layout & content primitives (most portable pattern value) | 11 | `group`, `spacer`, `text`, `image`, `video`, `jumbo-text`, `icon`, `button`, `custom-liquid`, `popup-link`, `comparison-slider` |
| Product & commerce | 15 | `add-to-cart`, `buy-buttons`, `accelerated-checkout`, `price`, `product-card`, `product-description`, `product-custom-property`, `product-inventory`, `product-title`, `quantity`, `review`, `sku`, `swatches`, `variant-picker`, `product-recommendations` |
| Collection | 4 | `collection-card`, `collection-title`, `featured-collection`, `filters` |
| Forms & engagement | 6 | `contact-form`, `contact-form-submit-button`, `email-signup`, `follow-on-shop`, `disclosures`, `accordion` |
| Footer, navigation & identity | 8 | `footer-copyright`, `footer-policy-list`, `logo`, `menu`, `social-links`, `payment-icons`, `page`, `page-content` |

The "generic layout & content primitives" row is the one to study if you're building a theme (Shopify or not) and want to see a mature, general-purpose block set: `group` is a plain layout container (see [15.6](/all-about-blocks/) for the general pattern it follows), `spacer` and `divider` solve the single most common "I just need some visual breathing room" request with a dedicated, settings-driven block instead of a merchant hacking it with empty text blocks, and `comparison-slider` is a genuinely reusable before/after image-reveal interaction with nothing Shopify-specific in its actual behavior.

### Private blocks (51), grouped by what they support

| Category | Count | Files |
|---|---|---|
| Blog post card/content internals | 10 | `_blog-post-card`, `_blog-post-content`, `_blog-post-description`, `_blog-post-featured-image`, `_blog-post-image`, `_blog-post-info-text`, `_blog-post-title`, `_featured-blog-posts-card`, `_featured-blog-posts-image`, `_featured-blog-posts-title` |
| Product card/gallery/details internals | 14 | `_card`, `_product-card`, `_product-card-gallery`, `_product-card-group`, `_product-details`, `_product-list-button`, `_product-list-content`, `_product-list-text`, `_product-media-gallery`, `_featured-product`, `_featured-product-gallery`, `_featured-product-information-carousel`, `_featured-product-price`, `_hotspot-product` |
| Collection card internals | 6 | `_collection-card`, `_collection-card-image`, `_collection-image`, `_collection-info`, `_collection-link`, `_inline-collection-title` |
| Cart internals | 3 | `_cart-products`, `_cart-summary`, `_cart-title` |
| Carousel/slideshow internals | 4 | `_carousel-content`, `_layered-slide`, `_slide`, `_marquee` |
| Header internals | 4 | `_header-logo`, `_header-menu`, `_footer-social-icons`, `_search-input` |
| Generic content-block internals | 10 | `_accordion-row`, `_announcement`, `_content`, `_content-without-appearance`, `_divider`, `_heading`, `_image`, `_inline-text`, `_media-without-appearance`, `_social-link` |

Notice the pattern repeating across almost every row: a public-facing concept (a product card, a collection card, a blog post card) is built from several private pieces, each one named after the specific *part* it renders (`-image`, `-title`, `-content`), not the whole. That's a direct, real example of the "keep each piece focused" principle from [16.3. Organizing a Large Snippet Library](/all-about-snippets/organizing-a-large-snippet-library/) — applied here to blocks instead of snippets, at real production scale.

## Snippets: 144, split into three distinct kinds

Unlike sections and blocks, `snippets/` isn't one flat pile — Horizon's own naming makes three genuinely different kinds of file visually distinguishable at a glance.

### Style-only snippets (42): a real, working CSS-splitting technique

42 of the 144 snippets — over a quarter — exist purely to hold a `{% stylesheet %}` block, with no markup of their own, and end in `-styles.liquid` (`accordion-styles.liquid`, `product-card-styles.liquid`, `cart-typography-styles.liquid`, and so on). This isn't incidental naming — it's a deliberate technique worth copying directly:

```liquid
{% comment %} blocks/accordion.liquid, the last line {% endcomment %}
{% render 'accordion-styles' %}
```

Because a `{% render %}` call only runs when that specific block or section is actually placed on a page, a style-only snippet's CSS only ships to the browser on a page that actually uses that component. A page with no accordion anywhere on it never downloads `accordion-styles.liquid`'s rules at all. This is a real, concrete answer to a question every CSS architecture eventually runs into — "how do I stop every page from downloading every component's styles?" — solved here with nothing more exotic than Shopify's own existing snippet-rendering mechanism, no separate build step or CSS-in-JS tooling required. Any theme, Shopify or not, that assembles its CSS by including per-component files only where that component is used gets the same benefit.

### `util-` prefixed helper snippets (5): logic with no markup at all

Five snippets go a step further than style-only — they produce no HTML and no CSS, only a computed string, meant to be captured into a variable: `util-autofill-img-size-attr`, `util-mega-menu-img-sizes-attr`, `util-palette-hover-shift` (already covered in full on [27.2](/horizon-codebase-tour/how-horizon-sets-up-colors/)), `util-product-grid-card-size`, and `util-product-media-sizes-attr`. [27.5. Naming & Code Conventions in Horizon](/horizon-codebase-tour/naming-and-code-conventions/) covers the `util-` prefix itself; what's worth seeing here is what these five actually compute — mostly real, non-trivial `sizes` attribute math for responsive images, covered in full on [27.8. How Horizon Loads Images, Video & Media](/horizon-codebase-tour/how-horizon-loads-images-video-and-media/).

### Core logic snippets (97), grouped by purpose

| Category | Count | Files |
|---|---|---|
| Cart & checkout | 10 | `cart-bubble`, `cart-disclosure-tooltip`, `cart-drawer`, `cart-items-component`, `cart-products`, `cart-summary`, `add-to-cart-button`, `tax-info`, `format-price`, `gift-card-recipient-form` |
| Product display & variants | 15 | `product-card`, `product-grid`, `product-information-content`, `product-media`, `product-media-gallery-content`, `quantity-selector`, `resolve-custom-hover`, `strikethrough-variant`, `swatch`, `variant-main-picker`, `variant-swatches`, `sku`, `price`, `volume-pricing-info`, `unit-price` |
| Collection & merchandising grids | 11 | `collection-card`, `editorial-blog-grid`, `editorial-collection-grid`, `editorial-product-grid`, `bento-grid`, `card-gallery`, `resource-card`, `resource-image`, `resource-list`, `resource-list-carousel`, `link-featured-image` |
| Search & filtering | 10 | `search`, `search-modal`, `predictive-search-empty-state`, `predictive-search-products-list`, `predictive-search-resource-carousel`, `list-filter`, `price-filter`, `filter-remove-buttons`, `sorting`, `pagination-controls` |
| Header, menu & drawers | 12 | `header-actions`, `header-drawer`, `header-row`, `measure-header-heights`, `mega-menu-list`, `theme-drawer`, `theme-drawer-header`, `chat-drawer`, `overflow-list`, `overlay`, `quick-add`, `quick-add-modal` |
| Media & icons | 6 | `background-media`, `media`, `image`, `icon`, `icon-or-image`, `video` |
| Slideshow & carousel | 5 | `slideshow`, `slideshow-arrow`, `slideshow-arrows`, `slideshow-controls`, `slideshow-slide` |
| Colors & design tokens (covered on [27.2](/horizon-codebase-tour/how-horizon-sets-up-colors/)–[27.3](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/)) | 11 | `color-palette`, `contrast-override`, `brightness-opacities`, `theme-styles-variables`, `typography-style`, `size-style`, `spacing-style`, `spacing-padding`, `gap-style`, `border-override`, `layout-panel-style` |
| Generic content building blocks | 7 | `text`, `button`, `group`, `divider`, `jumbo-text`, `checkbox`, `accordion-custom-component` |
| Site-wide infrastructure & SEO | 10 | `meta-tags`, `scripts`, `stylesheets`, `section`, `theme-editor`, `skip-to-content-link`, `localization-form`, `view-transition-opt-in`, `blog-comment-form`, `grid-density-controls` |

`bento-grid`, `editorial-blog-grid`, `editorial-collection-grid`, and `editorial-product-grid` are worth a special mention for a non-Shopify audience specifically: they're real, named layout patterns (an asymmetric "bento box" grid, a magazine-style editorial grid) applied to Shopify data, but the grid logic itself — the CSS grid template, the way items of different sizes are assigned a position — carries over directly to any content grid on any site, Shopify or not.

## Which patterns are worth copying into a non-Shopify theme

Pulling together the standout examples flagged across every table above, into one shortlist, for anyone reading this chapter specifically to mine Horizon for portable patterns rather than to learn Shopify theme development as such:

- **The style-only snippet split** (`*-styles.liquid`, rendered only by the component that needs it) — a real, simple answer to "ship only the CSS a given page actually uses," reusable in any templating language that supports an include/partial mechanism.
- **`group`, `spacer`, `text`, `image`, `button`** (public blocks) — a minimal, composable set of layout primitives. Study these first if you're designing your own component system from scratch.
- **The private-block convention itself** (leading `_`, never user-facing) — splitting a complex public component into several small, individually-named internal pieces, rather than one large file, is a general component-architecture lesson independent of Shopify.
- **`comparison-slider`, `bento-grid`, `editorial-*-grid`** — specific, fully-built UI patterns (before/after reveal, asymmetric grid, magazine grid) with no Shopify-specific behavior at their core.
- **`skip-to-content-link`, `overflow-list`, `mega-menu-list`** — accessibility- and interaction-pattern snippets covered in depth on [27.7. Performance & Accessibility Techniques in Horizon](/horizon-codebase-tour/performance-and-accessibility-techniques/).
- **`background-media`, `media`, `video`** — the responsive image/video loading approach covered in full on [27.8. How Horizon Loads Images, Video & Media](/horizon-codebase-tour/how-horizon-loads-images-video-and-media/).

## Key takeaways

- The real numbers, verified against Horizon `4.4.0`: 42 sections, 95 blocks (44 public, 51 private), and 144 snippets (97 logic, 42 style-only, 5 `util-` helpers) — 281 Liquid files total across the three folders.
- A private block or section (leading `_`) is never user-facing — Horizon has more private blocks (51) than public ones (44), which is itself the real lesson: a mature theme composes public components from many small, focused internal pieces rather than a handful of large files.
- The `*-styles.liquid` pattern (42 snippets) is a genuine, working technique for shipping only the CSS a page actually needs, using nothing more than conditional `{% render %}` — worth copying into any theme.
- The `util-` prefix (5 snippets) marks a snippet that returns a computed value with no markup — mostly real responsive-image `sizes` math, covered in full on [27.8](/horizon-codebase-tour/how-horizon-loads-images-video-and-media/).
- If you're reading this chapter for portable patterns rather than Shopify specifically, the generic layout blocks, the private-block convention, and the editorial/bento grid snippets are the highest-value starting points.

## Further reading

- [27.5. Naming & Code Conventions in Horizon](/horizon-codebase-tour/naming-and-code-conventions/)
- [27.7. Performance & Accessibility Techniques in Horizon](/horizon-codebase-tour/performance-and-accessibility-techniques/)
- [27.8. How Horizon Loads Images, Video & Media](/horizon-codebase-tour/how-horizon-loads-images-video-and-media/)
- [27.12. Cross-File Systems: What to Touch for Each Feature](/horizon-codebase-tour/cross-file-systems-map/) — the same files, grouped by feature instead of by type
- [Horizon theme source (GitHub)](https://github.com/Shopify/horizon)
