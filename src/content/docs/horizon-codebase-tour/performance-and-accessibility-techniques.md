---
title: Performance & Accessibility Techniques in Horizon
description: Real, grep-confirmed techniques Horizon uses to load fast and work for every visitor — fetchpriority, section hydration, focus trapping, and more — read directly from source.
---

**TL;DR:** Real, grep-confirmed techniques Horizon uses to load fast and work for every visitor — `fetchpriority`, section hydration, focus trapping, and more — read directly from source.

Performance and accessibility aren't a bolt-on feature in a mature theme — they're a set of small, specific techniques applied consistently, file after file. Rather than describe these in the abstract, this page names every technique Horizon actually uses, with a real count of how often it appears and at least one real file to go read. Every number below comes from searching Horizon's current source directly, not from Shopify's general guidance about what a theme *should* do.

## Performance techniques

### Loading the first thing a visitor sees first: `fetchpriority`

`fetchpriority="high"` tells the browser "download this image before anything else, even things that appear earlier in the HTML" — the single most direct lever a theme has over Largest Contentful Paint. Horizon uses it in 20 real locations, and the pattern is always the same conditional check, not a hardcoded value:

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
```

`section.index == 1` means "this is the first section on the page" — almost always the hero, almost always what Largest Contentful Paint is measuring. Only that one section's media gets `fetchpriority: 'high'`; everything past the fourth section switches to `loading: 'lazy'` instead, so a visitor's bandwidth isn't spent downloading images far below the fold before they've even scrolled. This three-way split — high priority first, normal priority for the next few, lazy for everything after — is a general technique any theme can copy regardless of what templating language it's written in: rank your sections by how early they're likely to be seen, and set loading behavior from that rank, not a single blanket setting.

### Preloading the critical path: `preload_tag` and `stylesheet_tag`

```liquid
{% comment %} snippets/stylesheets.liquid, the entire file {% endcomment %}
{{ 'overflow-list.css' | asset_url | preload_tag: as: 'style' }}
{{ 'base.css' | asset_url | stylesheet_tag: preload: true }}
```

`base.css` — the stylesheet every single page needs — is preloaded explicitly rather than left to load at normal priority alongside everything else competing for bandwidth. [How Shopify's Horizon Theme Loads Typography](/all-about-typography/how-horizon-loads-typography/) covers the matching technique for font files (`snippets/fonts.liquid`, using the same `preload_tag` filter) in full — this is that same idea, applied to the one CSS file that's never optional.

### Loading JavaScript as real ES modules, with an import map

`snippets/scripts.liquid` declares a single `<script type="importmap">` mapping short names like `@theme/dialog` to their real asset URLs, so every other script on the page can write `import { Dialog } from '@theme/dialog'` instead of a long, repeated `asset_url` call. [Modern JavaScript Features](/javascript-in-shopify-themes/) (Part 1) and the modern-JS coverage elsewhere on this site already explain import maps generally — what's worth seeing here is the real scale: Horizon's import map lists over 25 real module names, meaning the whole theme's interactive behavior is organized as genuine ES modules, not a handful of large bundled files. `page-view-event.js` additionally loads with a plain `defer` attribute — a reminder that `type="module"` scripts are deferred by default, so an *extra* `defer` on a module script, seen here, is a defensive habit rather than a requirement.

### Not blocking on JavaScript that can wait: `requestIdleCallback`

Nine different asset files — including `section-hydration.js`, `predictive-search.js`, and `utilities.js` itself — use `requestIdleCallback` to schedule work for whenever the browser has genuine spare time, rather than competing with whatever the visitor is actually trying to do:

```javascript
// assets/section-hydration.js
export async function hydrate(sectionId, url) {
  onDocumentReady(() => {
    requestIdleCallback(() => hydrateSection(sectionId, url));
  });
}
```

This specific function is worth naming directly: it's Horizon's own **section hydration** step, built on top of the Section Rendering API (a chapter this site has scoped but not yet written — see [Cart Drawer](https://saabbir.github.io/shopify-theme-handbook/components/cart-drawer/) in the Shopify Theme Handbook for the general re-render-a-section-via-fetch mechanism in the meantime) — re-fetching one section's real, server-rendered HTML in the background, once the browser is idle, rather than the moment the page loads. A page can look fully rendered from its initial HTML while a handful of sections quietly upgrade themselves once there's room to do it without competing with anything the visitor is doing.

### Deferring work until an element is actually visible: `IntersectionObserver`

Twelve asset files use `IntersectionObserver` to detect when something has actually scrolled into view before doing anything expensive — `slideshow.js` (don't autoplay a slide nobody can see), `product-recommendations.js` (don't fetch recommendation data for a section that's still off-screen), `sticky-add-to-cart.js` (only show the sticky bar once the real add-to-cart button has scrolled out of view), and eight others. The shared idea across all twelve: let the browser tell you when something becomes relevant, instead of guessing from scroll position or a fixed timer.

### Holding first paint for a smoother page transition: the View Transitions API

```liquid
{% comment %} snippets/view-transition-opt-in.liquid {% endcomment %}
{% if settings.transition_to_main_product or settings.page_transition_enabled %}
  {% style %}
    @media (prefers-reduced-motion: no-preference) {
      @view-transition {
        navigation: auto;
      }
    }
  {% endstyle %}
  <link rel="expect" href="#MainContent" blocking="render" id="view-transition-render-blocker">
{% endif %}
```

Two things worth noticing: the whole feature is gated behind merchant settings (it's opt-in, not forced on every store), and the transition itself is wrapped in `@media (prefers-reduced-motion: no-preference)` — a visitor who's told their OS they don't want motion simply never gets the transition, full stop, rather than getting a "reduced" version of it. The accompanying `rel="expect"` link briefly holds the page's first paint until `#MainContent` has parsed, with `view-transitions.js` (one of the nine `requestIdleCallback` users above) dropping that hold itself — including a hard 1800ms timeout fallback — if no transition ends up running at all, so a visitor is never stuck looking at a blank page because a transition didn't fire.

### Measuring real user timing, not just guessing: the `Performance` API

```javascript
// assets/performance.js
export const cartPerformance = new ThemePerformance('cart-performance');
```

A small, dedicated wrapper around the browser's own `performance.mark`/`performance.measure` APIs, used specifically to time real cart interactions. This is worth knowing exists even if you never read the rest of the file: Horizon doesn't just apply performance techniques, it has a built-in mechanism for measuring whether they're actually working, scoped to the interaction that matters most commercially (adding to cart).

## Accessibility techniques

### A real, working skip-to-content link

```liquid
{% comment %} snippets/skip-to-content-link.liquid {% endcomment %}
<a class="skip-to-content-link button-secondary" href="{{ href }}">{{ text | t }}</a>

{% stylesheet %}
  .skip-to-content-link {
    position: absolute;
    inset-inline-start: -99999px;
  }

  .skip-to-content-link:focus {
    inset-inline-start: var(--margin-lg);
    /* ...becomes visible... */
  }
{% endstylesheet %}
```

Pushed off-screen by default, pulled back on-screen the moment it receives keyboard focus — a real, minimal implementation of the single most impactful accessibility feature a page can have for a keyboard or screen-reader user, letting them skip the header and jump straight to `#MainContent` without tabbing through every nav link first.

### A shared focus trap, used everywhere a dialog or drawer opens

```javascript
// assets/focus.js
export function trapFocus(container) {
  const focusable = getFocusableElements(container);
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  // Tab past the last focusable element -> wraps back to the first.
  // Shift+Tab past the first -> wraps back to the last.
}
```

One shared utility, imported wherever something opens that should trap keyboard focus inside itself (a drawer, a modal) until it closes — rather than every drawer and dialog component across the theme reimplementing the same Tab/Shift+Tab wraparound logic independently. `getFocusableElements` itself is worth reading too: it names every element type that can legitimately receive focus (`summary`, `a[href]`, `button:enabled`, `[tabindex]:not([tabindex^='-'])`, and several more) rather than a shorthand that would miss some of them.

### ARIA state kept genuinely in sync with the DOM, not just present once

Horizon's real source uses `aria-expanded` 28 times, `aria-controls` 11 times, and `aria-hidden`, `aria-label`, `aria-selected`, `aria-current`, and `aria-live` dozens more times between them — a real `<summary>` element toggling a drawer's submenu, for instance:

```liquid
{% comment %} snippets/header-drawer.liquid {% endcomment %}
<summary
  id="HeaderDrawer-localization"
  class="drawer-localization__button h3 focus-inset"
  aria-expanded="false"
  on:click="header-drawer/open/submenu"
>
```

`aria-expanded="false"` here isn't decorative — the accompanying JavaScript flips it to `"true"` the moment the submenu actually opens, so a screen reader announces the real, current state rather than a value frozen at page load. [27.6](/horizon-codebase-tour/sections-blocks-snippets-and-assets/#private-blocks-51-grouped-by-what-they-support)'s `_header-menu.liquid` and `_search-input.liquid` (both private blocks in the "Header internals" row) use the identical pattern for the main navigation and search respectively.

### Live regions for content that changes without a page reload

```liquid
{% comment %} snippets/quantity-selector.liquid {% endcomment %}
<span aria-live="polite">{{ ... }}</span>
```

Eight real locations use `aria-live` — the quantity selector, the cart's buy-buttons error message, the slideshow's current-slide announcement, and others — so a screen-reader user is told about a change that happens with no navigation and no focus change (a quantity updating, a form validation error appearing) instead of it passing silently. `aria-live="polite"` waits for a natural pause before announcing; `aria-live="assertive"` (used for the cart's error messaging) interrupts immediately, because a checkout error is exactly the kind of thing that shouldn't wait.

### Visible focus, restored as a real outline

```css
/* assets/base.css */
*:focus-visible {
  outline: var(--focus-outline-width) solid currentcolor;
  outline-offset: var(--focus-outline-offset);
}

@supports not selector(:focus-visible) {
  *:focus {
    outline: var(--focus-outline-width) solid currentcolor;
    outline-offset: var(--focus-outline-offset);
  }
}
```

A real, global `:focus-visible` rule — not the browser default removed with nothing to replace it, the single most common accessibility regression in custom-styled sites. `outline: currentcolor` means the outline always has enough contrast against whatever it's drawn on, since it inherits the element's own text color rather than a fixed color chosen once and forgotten. The `@supports not selector(:focus-visible)` fallback is worth noting too: it means Horizon tests for the *selector itself* being supported, not just the feature generally, and provides a plain `:focus` fallback for the rare browser that lacks it.

### Respecting `prefers-reduced-motion` in JavaScript, not just CSS

`@media (prefers-reduced-motion: reduce)` is the well-known CSS-only way to disable an animation — Horizon uses it 21 times in CSS. Four JavaScript files additionally check the same preference programmatically, via `matchMedia`, because some motion (an autoplaying slideshow advancing on a timer, a scroll-triggered reveal) isn't pure CSS and can't be switched off with a media query alone:

```javascript
// conceptually, as used in assets/scroll-container.js, theme-drawer.js, view-transitions.js, utilities.js
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!prefersReducedMotion) {
  // only run the animation/transition logic at all
}
```

The lesson worth taking: `prefers-reduced-motion` isn't a CSS-only concern. Any JavaScript that moves, scrolls, or transitions something needs its own `matchMedia` check, because a `@media` block in a stylesheet has no way to stop a `.scrollTo()` or `.animate()` call written in a script.

## Key takeaways

- `fetchpriority="high"` is reserved for the first section on the page (`section.index == 1`), with `loading="lazy"` kicking in past the fourth — a simple, copyable rule for prioritizing what a visitor actually sees first.
- `preload_tag`/`stylesheet_tag: preload: true` preload the one stylesheet every page needs (`base.css`), the same technique already used for font files elsewhere on this site.
- `requestIdleCallback` (9 files) defers non-urgent work like section hydration until the browser is genuinely idle; `IntersectionObserver` (12 files) defers work until an element is actually visible — neither blocks the main thread or the initial render.
- View transitions are opt-in per merchant and explicitly gated behind `prefers-reduced-motion: no-preference` — a visitor who's disabled motion gets no transition at all, not a toned-down one.
- A shared `trapFocus` utility (`assets/focus.js`) handles keyboard focus-wrapping for every drawer and dialog in the theme, instead of each one reimplementing it.
- `aria-expanded`, `aria-controls`, and `aria-live` are kept in sync with real state changes via JavaScript, not set once and left stale — a live region's `polite` vs. `assertive` value is chosen deliberately based on whether the content can wait.
- `prefers-reduced-motion` is checked in JavaScript via `matchMedia`, not just CSS, anywhere JavaScript itself drives motion that a stylesheet alone can't stop.

## Further reading

- [27.6. Sections, Blocks & Snippets: The Complete Catalog](/horizon-codebase-tour/sections-blocks-snippets-and-assets/)
- [27.8. How Horizon Loads Images, Video & Media](/horizon-codebase-tour/how-horizon-loads-images-video-and-media/)
- [How Shopify's Horizon Theme Loads Typography](/all-about-typography/how-horizon-loads-typography/) — the matching `preload_tag` technique for fonts
- [Accessibility (WCAG 2.1 AA)](https://saabbir.github.io/shopify-theme-handbook/theme-store-requirements/accessibility/) (Shopify Theme Handbook) — the checklist these techniques are tested against
- [Horizon theme source (GitHub)](https://github.com/Shopify/horizon)
