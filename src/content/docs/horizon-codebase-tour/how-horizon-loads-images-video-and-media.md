---
title: How Horizon Loads Images, Video & Media
description: "snippets/image.liquid, media.liquid, video.liquid, and background-media.liquid, read in full — the real srcset/sizes math and the <template>-based deferred-video pattern worth copying."
---

**TL;DR:** `snippets/image.liquid`, `media.liquid`, `video.liquid`, and `background-media.liquid`, read in full — the real `srcset`/`sizes` math and the `<template>`-based deferred-video pattern worth copying.

Media — images and video specifically — is where a theme's performance and its visual quality are most directly in tension: a bigger, sharper image looks better and loads slower. This page reads the four real snippets Horizon uses to resolve that tension, plus the five small `util-` snippets (already counted on [27.6](/horizon-codebase-tour/sections-blocks-snippets-and-assets/)) that do the actual `sizes`-attribute math behind them.

## The base case: `snippets/image.liquid`

Every plain image in Horizon that isn't a background or a gallery item goes through one shared snippet:

```liquid
{% comment %} snippets/image.liquid (trimmed) {% endcomment %}
{% assign image_height = height | default: image.height %}
{% assign image_height_2x = height | default: image_height | times: 2 %}
{% assign image_height_3x = height | default: image_height | times: 3 %}

{% capture image_srcset -%}
  {{ image | image_url: height: image_height }} 1x, {{ image | image_url: height: image_height_2x }} 2x, {{ image | image_url: height: image_height_3x }} 3x
{%- endcapture %}

{{
  image
  | image_url: height: image_height
  | image_tag: class: class, srcset: image_srcset, style: style_value, alt: image_alt_text
}}
```

This `srcset` is built from pixel-density multipliers (`1x`, `2x`, `3x`), not viewport breakpoints — the right choice when a component's *display* size is already fixed (a small thumbnail, say) and the only remaining variable is how sharp it needs to be on a high-density screen. `alt_text_fallback` cascades through `image.alt | default: alt_text_fallback | default: ''` — a real, deliberate three-step fallback rather than ever leaving `alt` unset, and `text_fallback` renders plain text instead of an `<img>` at all when there's no image to show, so a missing image never becomes a broken, empty tag.

## The grid case: computing `sizes` from real layout math

A `1x`/`2x`/`3x` `srcset` only works when an image's *size on screen* doesn't change across breakpoints. The moment an image is one tile in a responsive grid — where its rendered width genuinely changes at different viewport widths — `sizes` needs to describe that layout directly, in CSS media-query syntax, not density multipliers. Horizon computes this for real rather than guessing a round number:

```liquid
{% comment %} snippets/util-autofill-img-size-attr.liquid (the core loop) {% endcomment %}
{% liquid
  assign card_size_with_gap = card_size | plus: card_gap
  assign max_cols = max_breakpoint | divided_by: card_size_with_gap | floor

  for i in (1..max_cols)
    assign current_cols = max_cols | minus: i | plus: 1
    if current_cols < 2
      break
    endif
    assign min_width_needed = current_cols | times: card_size_with_gap
    if min_width_needed < min_breakpoint
      break
    endif
    assign percentage = 100 | divided_by: current_cols
    assign sizes_attr = sizes_attr | append: '(min-width: ' | append: min_width_needed | append: 'px) ' | append: percentage | append: 'vw, '
  endfor
%}
```

Read in plain English: given one card's minimum pixel width and the gap between cards, work out — for every possible column count from the maximum down to 2 — the exact viewport width at which the grid would have to drop to that many columns, and emit one `(min-width: Npx) Xvw` clause per column count. The result is a `sizes` attribute that exactly matches the grid's own real breakpoints, generated from the same numbers the CSS grid itself uses, rather than a hand-picked guess that drifts out of sync with the layout the moment someone changes the gap or the minimum card width in a settings panel.

Two companion `util-` snippets feed real numbers into this one:

```liquid
{% comment %} How the three util- snippets actually chain together for a product grid {% endcomment %}
{% capture product_card_size %}
  {% render 'util-product-grid-card-size', section: section %}
{% endcapture %}

{% capture size_attribute %}
  {% render 'util-autofill-img-size-attr', card_size: product_card_size, card_gap: section.settings.gap %}
{% endcapture %}

{{ product.featured_image | image_url: width: 800 | image_tag: sizes: size_attribute | strip }}
```

`util-product-grid-card-size.liquid` turns a merchant's plain-English size setting (`small`/`medium`/`large`/`extra-large`) into the real pixel minimum that size actually renders at; `util-autofill-img-size-attr.liquid` turns that pixel minimum into a full `sizes` attribute. Neither snippet knows about the other directly — they're composed by whatever calls them, the same snippet-composition principle from [16. All About Snippets](/all-about-snippets/) applied to a genuinely non-trivial math problem. A fourth snippet, `util-product-media-sizes-attr.liquid`, does the equivalent calculation specifically for a product's media gallery (which has its own column/gap settings, separate from the main collection grid), and a fifth, `util-mega-menu-img-sizes-attr.liquid`, does it again for mega-menu thumbnail grids — three different contexts, three dedicated `sizes` calculators, rather than one generic function trying to cover every layout at once.

## Prioritizing the images that matter most: `background-media.liquid`

[27.7](/horizon-codebase-tour/performance-and-accessibility-techniques/) already covered this snippet's `fetchpriority`/`loading` logic in full — worth repeating here specifically as a *media-loading* decision, not just a performance one:

```liquid
{% comment %} snippets/background-media.liquid {% endcomment %}
{% liquid
  assign fetch_priority = 'auto'
  assign loading = 'eager'
  if section and section.index == 1
    assign fetch_priority = 'high'
  endif
  if section and section.index > 3
    assign loading = 'lazy'
  endif
%}
{{
  background_image
  | image_url: width: 3840
  | image_tag: sizes: sizes, widths: widths, loading: loading, fetchpriority: fetch_priority
}}
```

Notice `width: 3840` as the source image's requested width — Horizon always requests a large master image from Shopify's CDN and lets `widths`/`sizes` (computed a few lines above this, from a `case settings.page_width` check against the theme's narrow/normal/wide page-width setting) narrow down which actual rendered size the browser picks. The theme never tries to predict the exact pixel width a background image will render at across every possible page-width setting and viewport — it hands the browser a wide menu of real options (`832, 1200, 1600, 1920, 2560, 3840`) and a `sizes` hint, and lets the browser's own `srcset` selection algorithm make the final call.

## Video: a `<deferred-media>` pattern that never downloads video a visitor hasn't asked for

`snippets/video.liquid` is the most elaborate of the four — it renders a poster image plus a play button immediately, and defers the actual `<video>` or `<iframe>` markup inside an inert `<template>` tag until that button is clicked:

```liquid
{% comment %} snippets/video.liquid (trimmed) {% endcomment %}
<deferred-media class="{{ video_class }}">
  <button class="deferred-media__poster-button" ref="deferredMediaPlayButton" aria-label="{{ alt }}" on:click="/showDeferredMedia">
    {{ video_preview_image | image_url: width: 3840 | image_tag: widths: widths, sizes: sizes, loading: loading }}
    <span class="deferred-media__poster-icon icon-play">
      <span class="visually-hidden">{{ 'accessibility.play_video' | t }}</span>
      {{- 'icon-play.svg' | inline_asset_content -}}
    </span>
  </button>

  <template>
    {{ video | video_tag: image_size: '2500x', autoplay: true, loop: video_loop, muted: true, controls: controls }}
  </template>
</deferred-media>
```

Content inside a `<template>` element is never rendered or fetched by the browser on its own — no video bytes are requested just because this markup exists on the page. `assets/media.js`'s `DeferredMedia` component only clones that template's content into the real DOM the moment `showDeferredMedia()` actually runs:

```javascript
// assets/media.js
loadContent(focus = true) {
  if (this.getAttribute('data-media-loaded')) return;
  const content = this.querySelector('template')?.content.firstElementChild?.cloneNode(true);
  // ...insert content into the real DOM here, for the first time...
}
```

The accessibility work is inline with the performance work, not separate from it: the play button carries a real `aria-label`, and the play/pause icon itself is wrapped in a `.visually-hidden` span with translated text (`'accessibility.play_video' | t`) specifically so a screen-reader user hears "Play video," not a silent icon. A visitor who never clicks play never downloads the video at all; a visitor who does gets a properly labeled, keyboard-operable control either way.

`background-media.liquid`'s background-video branch (covered in the previous section for images) uses a related but distinct pattern for an *autoplaying, always-on* background video: a custom `<video-background-component>` element whose `<video>` tag starts with no `<source>` URLs in its real `src`-bearing attributes at all — only `data-video-source` — so the browser can't begin fetching until that component's own JavaScript decides it's time to swap `data-video-source` into a real, fetchable source.

## Key takeaways

- `snippets/image.liquid` is the shared base case: a `1x`/`2x`/`3x` density `srcset`, a three-step `alt` fallback (`image.alt` → `alt_text_fallback` → empty string), and a text fallback for a genuinely missing image, all in one place instead of repeated per component.
- A responsive grid needs a `sizes` attribute computed from the grid's own real column/gap math, not a guessed round number — `util-autofill-img-size-attr.liquid`'s loop derives the exact breakpoint at which the grid would drop a column, for every possible column count.
- Three separate `util-` snippets compute `sizes` for three separate contexts (the main product grid, a product's media gallery, a mega menu) — each small and focused, composed by whatever calls them, rather than one do-everything function.
- A background image or video always requests a large master size from the CDN (`width: 3840`) and leaves the actual rendered size to the browser's own `srcset` selection, driven by a computed `sizes` hint — the theme doesn't try to predict the exact pixel width itself.
- `fetchpriority`/`loading` on background media follow the same "first section gets priority, past the fourth gets lazy" rule covered in full on [27.7](/horizon-codebase-tour/performance-and-accessibility-techniques/).
- `<deferred-media>`'s `<template>`-wrapped video markup is never fetched until a visitor actually clicks play — cloned into the real DOM only at that point — with a properly labeled, keyboard-operable play button the whole time, not a bare icon.

## Further reading

- [27.6. Sections, Blocks & Snippets: The Complete Catalog](/horizon-codebase-tour/sections-blocks-snippets-and-assets/)
- [27.7. Performance & Accessibility Techniques in Horizon](/horizon-codebase-tour/performance-and-accessibility-techniques/)
- [19. Media Deep Dive](/media-deep-dive/) — the general, theme-agnostic mechanism behind `image_url`, `image_tag`, `srcset`, and `sizes`
- [Horizon theme source (GitHub)](https://github.com/Shopify/horizon)
