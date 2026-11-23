---
title: "Dawn vs. Horizon: Colors, Hover States, and Typography Compared"
description: The same three problems — coordinated colors, hover states, and responsive type — solved two different ways, read side by side from both themes' real source.
---

**TL;DR:** The same three problems — coordinated colors, hover states, and responsive type — solved two different ways, read side by side from both themes' real source.

[27.2](/horizon-codebase-tour/how-horizon-sets-up-colors/) and [27.3](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/) walk through Horizon's real code for colors and typography in full. This page exists for a narrower, specific reason: to put Dawn's own real code for the exact same three problems — coordinated colors, a button's hover state, and responsive heading sizes — right next to Horizon's, so the difference is something you can read for yourself instead of take on faith. Every snippet on this page is quoted directly from each theme's actual, current public source, not reconstructed or paraphrased.

Worth saying up front: this page isn't arguing Dawn's way is better, or that Horizon's is over-engineered. It's demonstrating a real, measurable fact — Dawn solves all three problems with noticeably less code and no derived math at all — so you can decide for yourself, with real evidence in front of you, which trade-off fits a theme you're building. [27.2's own closing section](/horizon-codebase-tour/how-horizon-sets-up-colors/#a-simpler-alternative-explicit-settings-instead-of-derived-math) already makes the case that you don't have to pick one extreme or the other wholesale — this page is what makes that case concrete.

## Colors: a fixed three-bucket check vs. a sentinel-based loop

Dawn's entire "keep colors coordinated" system is a `color_scheme_group` setting (covered in full on [17.2. Color Schemes](/all-about-colors/color-schemes/)) plus one loop in `layout/theme.liquid` that writes every scheme's colors as CSS custom properties. The one piece of real derived math in that loop computes a single fallback "contrast" color, using a fixed three-bucket brightness check:

```liquid
{% comment %} Dawn, layout/theme.liquid {% endcomment %}
{% liquid
  assign background_color = scheme.settings.background
  assign background_color_brightness = background_color | color_brightness
  if background_color_brightness <= 26
    assign background_color_contrast = background_color | color_lighten: 50
  elsif background_color_brightness <= 65
    assign background_color_contrast = background_color | color_lighten: 5
  else
    assign background_color_contrast = background_color | color_darken: 25
  endif
%}
```

That's the whole thing — three buckets, two filters, no loop over a palette, no sentinel values, no separate "effective" variables, no `preset` parameter. Every other color on the scheme (`--color-button`, `--color-badge-background`, and the rest) is just the merchant's own setting value, written straight through with no correction logic at all:

```liquid
{% comment %} Dawn, layout/theme.liquid — same loop, a few lines up {% endcomment %}
--color-button: {{ scheme.settings.button.red }},{{ scheme.settings.button.green }},{{ scheme.settings.button.blue }};
--color-button-text: {{ scheme.settings.button_label.red }},{{ scheme.settings.button_label.green }},{{ scheme.settings.button_label.blue }};
```

Horizon's equivalent — the `-1`/`256` sentinel loop over an entire palette, finding the real lightest and darkest color automatically, plus `contrast-override.liquid`'s full `preset`-driven system — is covered start to finish on [27.2](/horizon-codebase-tour/how-horizon-sets-up-colors/#finding-the-lightest-and-darkest-color-automatically). The practical difference: Dawn's three-bucket check only ever has to get *one* color (the scheme's background) right against *one* fallback; Horizon's system has to get *any* custom background a merchant sets, anywhere in the theme, right against the theme's actual color palette — a harder, more general problem, solved with correspondingly more code.

## Hover states: no derived color at all

This is the starkest difference on this page, and it's worth sitting with: **Dawn's buttons never compute a hover color.** There's no `color_darken`, no `color_lighten`, no brightness check, nothing resembling [27.2](/horizon-codebase-tour/how-horizon-sets-up-colors/#automatic-hover-colors-util-palette-hover-shiftliquid)'s `util-palette-hover-shift.liquid` anywhere in Dawn's real source. Instead, Dawn's hover "state" is a glow — a `box-shadow` outline drawn in the button's own existing colors, at a fixed opacity, with no color math involved at all:

```css
/* Dawn, assets/base.css */
.button:not([disabled]):hover::after,
.shopify-challenge__button:hover::after,
.customer button:hover::after,
.shopify-payment-button__button--unbranded:hover::after {
  --border-offset: 1.3px;
  box-shadow: 0 0 0 calc(var(--buttons-border-width) + var(--border-offset))
      rgba(var(--color-button-text), var(--border-opacity)),
    0 0 0 calc(var(--buttons-border-width) + 1px) rgba(var(--color-button), var(--alpha-button-background));
}
```

`rgba(var(--color-button), var(--alpha-button-background))` is the same button-background color the merchant already picked, just drawn again at a partial, fixed opacity as an outer glow — not a lightened or darkened variant of it. Dawn's optional hover *animations* (a small lift, a 3D tilt) work the same way: they move or tilt the button with a CSS `transform`, they never touch its color. A merchant picks one button color; Dawn's hover effect is a geometry and opacity trick layered on top of that exact color, not a second, derived color.

Horizon, by contrast, computes an actual new color for hover — `util-palette-hover-shift.liquid`'s four-brightness-bucket lighten/darken logic, re-deriving the hover text color against the newly-shifted background each time, exactly as walked through step by step on [27.2](/horizon-codebase-tour/how-horizon-sets-up-colors/#automatic-hover-colors-util-palette-hover-shiftliquid). Neither approach is wrong: a glow effect can't misfire into a bad color (there's no new color to get wrong), but it also can't give a shopper the "this is a visibly different, slightly darker/lighter button" feedback some merchants specifically want from a hover state. That's a real design decision, not just an implementation detail — worth making deliberately in your own theme, rather than by accident.

## Typography: a flat scale percentage vs. a sorted, neighbor-aware fluid algorithm

Dawn's font-size system is two settings — `heading_scale` and `body_scale`, both a `range` from 100–150% — multiplied directly into fixed, breakpoint-specific `rem` values:

```json
// Dawn, config/settings_schema.json
{ "type": "range", "id": "heading_scale", "min": 100, "max": 150, "step": 5, "unit": "%", "default": 100 },
{ "type": "range", "id": "body_scale", "min": 100, "max": 130, "step": 5, "unit": "%", "default": 100 }
```

```css
/* Dawn, assets/base.css */
h1, .h1 {
  font-size: calc(var(--font-heading-scale) * 3rem);
}

@media only screen and (min-width: 750px) {
  h1, .h1 {
    font-size: calc(var(--font-heading-scale) * 4rem);
  }
}
```

A fixed mobile size, a fixed desktop size at one `min-width` breakpoint, both just the scale setting multiplying a literal `rem` number written directly into the stylesheet — no `clamp()`, no viewport-width unit, no loop over every heading level, for every heading level except the very largest (`.hxxl`, which gets exactly one `clamp()` with a `14vw` middle term, the sole fluid value in the entire file). This is close to the exact shape of the "dedicated mobile font-size setting instead of generated `clamp()`" approach you've already built yourself — real, current confirmation that a production Shopify theme can and does ship responsive type this way.

Horizon's system — one pixel setting per heading level, a sorted-and-deduplicated scale, each level's fluid minimum borrowed from its neighbor one position down, a `clamp()` generated fresh for every level above a 48px cutoff — is the full algorithm quoted and walked through on [27.3](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/#a-real-fluid-type-preset-algorithm-quoted-in-full). It buys genuinely smoother in-between sizes at every viewport width, for every heading level independently, not just the largest one — at the cost of the sort/`find_index`/neighbor-lookup machinery needed to make that automatic.

## The pattern across all three

| | Dawn's way | Horizon's way |
|---|---|---|
| Colors | One scheme's background checked against three fixed brightness buckets | A merchant's entire palette scanned with a sentinel-seeded loop to find the real lightest/darkest color |
| Hover state | A fixed-opacity glow drawn in the button's own existing color — no new color computed | A new color computed per element, via a four-bucket brightness-based lighten/darken shift |
| Responsive type | One scale percentage (100–150%) multiplied into fixed sizes at one breakpoint, `clamp()` used once | A pixel setting per heading level, fluidly scaled via `clamp()` for every level, derived from neighboring sizes in a sorted scale |

The shape repeats: Dawn picks one or two merchant-facing numbers and does the smallest amount of math needed to make them look reasonable everywhere; Horizon does more work, automatically, to make a much wider range of merchant choices look correct and polished with zero chance of the merchant breaking it. Both are real, shipping, Shopify-maintained reference themes today — this isn't a case of one approach being outdated and the other current. It's two different, equally valid answers to "how much should the theme automate versus how much should it just trust the merchant's number," and which one fits your own theme depends entirely on how much that theme needs to guarantee automatically versus how much control you'd rather hand back to whoever's using it.

## Key takeaways

- Dawn never computes a hover color at all — its hover "state" is a fixed-opacity glow and/or a transform-based lift, drawn in the button's own existing color, not a derived lighter/darker variant.
- Dawn's color-contrast fallback is a flat three-bucket brightness check against one color; Horizon's is a sentinel-seeded loop over an entire merchant palette, because it's solving a more general problem (any custom background, anywhere) rather than one scheme's background specifically.
- Dawn's responsive type is a scale percentage multiplied into fixed sizes at a single breakpoint, with exactly one `clamp()` in the whole file; Horizon generates a `clamp()` for every heading level above a cutoff, derived from a sorted, neighbor-aware scale.
- Neither theme's approach is more "correct" — they're different, deliberate trade-offs between automation and direct merchant control, and a new theme is free to land anywhere between them rather than copying either one wholesale.

## Further reading

- [27.2. How Horizon Sets Up Colors](/horizon-codebase-tour/how-horizon-sets-up-colors/)
- [27.3. How Horizon Sets Up Typography & Design Tokens](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/)
- [17.2. Color Schemes](/all-about-colors/color-schemes/) — Dawn's `color_scheme_group` setting, covered in full
- [Dawn theme source (GitHub)](https://github.com/Shopify/dawn)
- [Horizon theme source (GitHub)](https://github.com/Shopify/horizon)
