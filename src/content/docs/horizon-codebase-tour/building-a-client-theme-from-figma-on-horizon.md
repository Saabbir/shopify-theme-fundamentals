---
title: Building a Client Theme From a Figma Design, Starting From Horizon
description: The practical workflow for a real Horizon-based client build — auditing a Figma file against what Horizon already gives you, and building genuinely custom sections that fit its existing systems instead of fighting them.
---

**TL;DR:** The practical workflow for a real Horizon-based client build — auditing a Figma file against what Horizon already gives you, and building genuinely custom sections that fit its existing systems instead of fighting them.

[27.9](/horizon-codebase-tour/using-horizon-as-a-skeleton/) covers forking Horizon in the abstract — what to keep, strip, and rebuild, in general. This page picks up from there with the situation that actually triggers most real client work: you've forked Horizon, and now you have a specific Figma file from a specific client with some elements that look nothing like anything Horizon ships. The temptation at that point is to treat the new design as a blank slate and write every section from scratch. That throws away most of the reason you started from Horizon in the first place — its color system, its typography tokens, its spacing conventions, its naming patterns — and the result is a theme that's half genuinely-Horizon and half a different theme bolted on next to it, inconsistent in ways a merchant and a future developer will both notice.

:::note[The Theme Store caveat still applies]
Everything here assumes a custom theme for one specific merchant, exactly like [27.9](/horizon-codebase-tour/using-horizon-as-a-skeleton/). If a Theme Store listing is the actual goal, this entire workflow doesn't apply — see [Horizon's Folder Structure & the Theme Store Caveat](/horizon-codebase-tour/folder-structure-and-theme-store-caveat/).
:::

## Step 1: Walk every Figma frame against what Horizon already ships

Before writing a single new file, go through the design frame by frame and sort each one into exactly one of three buckets. [27.6. Sections, Blocks & Snippets: The Complete Catalog](/horizon-codebase-tour/sections-blocks-snippets-and-assets/) is the reference list for this step — with 42 sections and 44 public blocks already built, a surprising number of "new" designs turn out to be a close match for something that already exists:

| Bucket | What it means | What you do |
|---|---|---|
| **Reuse via settings** | The frame is a real, existing Horizon section or block, just configured differently — different colors, spacing, text, image choice | Change settings and presets only — see Step 2 |
| **Adapt** | The frame is clearly the same *kind* of thing as an existing section, with one or two genuinely new behaviors or layout options Horizon's current settings don't expose | Extend the existing section/block file — see Step 3 |
| **Build new** | The frame has no reasonable equivalent anywhere in Horizon's 42 sections or 95 blocks | Build a new section or block, following Step 4 closely | 

This sorting is the single highest-leverage step in the whole workflow, precisely because it's the easiest one to skip under deadline pressure. A hero banner with a video background, a headline, and a button is `sections/hero.liquid` with settings filled in — not a reason to write a new section. A product grid with a slightly different card layout is `blocks/product-card.liquid` adapted — not a reason to build a product grid from scratch. Reserve "build new" for frames that genuinely have nothing close, and be honest with yourself about which bucket a frame actually belongs in before moving on.

## Step 2: For a real match, resist touching the Liquid at all

If a frame sorted into "reuse via settings," the discipline is to prove to yourself it really is just settings before writing any code. Check the section's own `{% schema %}` for a setting that already covers what looks different — a `layout_type` option, a `content_width` choice, a color or spacing setting with a wider range than you assumed. [27.2](/horizon-codebase-tour/how-horizon-sets-up-colors/) and [27.3](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/) already covered why this works for colors and type specifically: a merchant's color and font choices flow through `color-palette.liquid`, `contrast-override.liquid`, and `theme-styles-variables.liquid` automatically, which means matching a new brand's exact palette and type scale is itself just a settings change, not new CSS. If the visual gap between the Figma frame and the existing section, once configured correctly, is still real after this check, the frame belongs in the "adapt" bucket instead — but confirm that before assuming it.

## Step 3: For an adaptation, extend settings and presets before markup

A frame that's close but not quite a settings-only match usually needs one of two things, in this order:

1. **A new setting on the existing section or block**, following the same conventions the rest of that file already uses — same naming prefix, same setting type choices, a sensible default that doesn't change the section's current look for merchants who never touch the new setting.
2. **A new preset**, if what the design actually wants is a different *default configuration* of settings that already exist, rather than a setting that doesn't exist yet. [14.1. Section Fundamentals](/all-about-sections/section-fundamentals/#presets-isnt-optional) already covers why a preset needs real, sensible defaults — the same rule applies to a new preset you add to an existing Horizon section.

Only reach for new markup once you've confirmed the design genuinely needs behavior the current settings and presets can't express — a new layout variant inside the same section, say, gated behind a new `select` setting, rather than a hardcoded change that only works for this one client.

## Step 4: For a genuinely new section, build it to look like it belongs

This is the real work, and the part most worth getting right: a new section that Horizon has no equivalent for still needs to *look* like Horizon wrote it, not like a different theme's section was pasted in. Four real conventions make the difference, all already covered elsewhere in this chapter — what's new here is applying all four together, deliberately, every time you build something from scratch.

**Reuse the color/contrast system instead of inventing new CSS variables.** Any custom background or text color setting on your new section should render `contrast-override.liquid`, exactly the way Horizon's own sections and blocks do:

```liquid
{% comment %} your new section, following the real pattern from 27.2 {% endcomment %}
{% liquid
  if section.settings.background_color != blank
    render 'contrast-override', background_color: section.settings.background_color, section_id: section.id
  endif
%}

<div class="my-new-section{% if section.settings.background_color != blank %} color-custom-{{ section.id }}{% endif %}">
```

This gets you the same automatic text/border contrast correction every other custom-background surface in the theme gets, instead of a new section that silently fails WCAG contrast the first time a merchant picks a dark background with light text turned off.

**Reuse the spacing and border snippets instead of hand-writing padding CSS.** `spacing-style.liquid` and `border-override.liquid` already exist precisely so every section doesn't reimplement the same responsive padding-scaling and border logic slightly differently:

```liquid
{% comment %} your new section's outer element {% endcomment %}
<div
  class="my-new-section"
  style="
    {% render 'spacing-style', settings: section.settings %}
    {% render 'border-override', settings: section.settings %}
  "
>
```

For this to work, your new section's `{% schema %}` needs settings with the exact IDs `spacing-style.liquid` already expects (`padding-block-start`, `padding-block-end`, `padding-inline-start`, `padding-inline-end`) — copy these IDs verbatim from an existing section rather than inventing your own names for the same concept.

**Reuse the typography tokens instead of hardcoding a font.** Any heading or body text in your new section should read from the same `--font-h2--family`/`--font-paragraph--family`-style custom properties [27.3](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/) covers in full, rather than a new section-specific font setting:

```css
.my-new-section__heading {
  font-family: var(--font-h2--family);
  font-size: var(--font-h2--size);
  font-weight: var(--font-h2--weight);
}
```

This is what actually makes a brand-new section feel native: it uses the exact same fonts and sizes, resolved the exact same way, as every other heading in the theme — because a merchant changing their H2 font setting correctly updates your new section too, with no extra wiring.

**Follow the real naming and file-splitting conventions.** [27.5. Naming & Code Conventions in Horizon](/horizon-codebase-tour/naming-and-code-conventions/) and [27.6](/horizon-codebase-tour/sections-blocks-snippets-and-assets/) covered the patterns; apply them to what you're building now:

- If your new section needs an internal piece that's never meant to be merchant-selectable on its own (a single testimonial card inside a testimonial carousel, say), give it a leading underscore — `_testimonial-card.liquid` — following the private-block convention 51 of Horizon's own 95 blocks already use.
- Split your new section's CSS into its own `*-styles.liquid` snippet, rendered only by the section that needs it, the same way 42 of Horizon's own snippets already do — so a page without your new section never ships its CSS.
- If the new section needs real interactive JavaScript, register it as a Web Component and add it to the import map in `snippets/scripts.liquid` the same way Horizon's own ~80 asset scripts are registered, rather than loading it as a separate, unmapped `<script>` tag.

## Step 5: Ship real, working defaults on day one

Whatever you build in Step 4 needs a `presets` entry with real, sensible default settings the moment it's added — the same rule [14.1](/all-about-sections/section-fundamentals/#presets-isnt-optional) states for every section, Horizon's own included. A brand-new section that looks broken or empty until a merchant configures ten settings correctly isn't finished, even if every setting technically works.

## Step 6: Validate before moving to the next frame

Run `theme check` against every file you touch or add, immediately — not at the end of the build. [27.9](/horizon-codebase-tour/using-horizon-as-a-skeleton/#step-7-run-theme-check-early-and-often) already makes this case for the fork-and-strip workflow; it matters at least as much here, since a new section wired into `contrast-override`, `spacing-style`, and the typography tokens has several real places a typo or a missing setting ID can silently break the exact reuse this page just walked through.

## Do / Don't

| ✅ Do | ❌ Don't |
|---|---|
| Walk every Figma frame against [27.6](/horizon-codebase-tour/sections-blocks-snippets-and-assets/)'s catalog before writing anything new. | **Assuming every frame needs a new section** because it looks different at a glance, without checking whether settings already cover the difference. |
| Render `contrast-override` for any custom background/text color setting on a new section. | **Writing a new, one-off `--my-section-color` CSS variable** that bypasses the theme's automatic contrast correction entirely. |
| Copy `spacing-style.liquid`'s exact expected setting IDs onto your new section's schema. | **Inventing your own padding setting names**, which silently breaks the shared snippet and forces you to hand-write the same responsive scaling logic again. |
| Read headings and body text from the existing `--font-*--family`/`--font-*--size` tokens. | **Adding a new font-family setting to your custom section**, disconnecting it from the merchant's real typography settings. |
| Give a new section real preset defaults the moment it's added. | **Shipping a new section with blank defaults**, leaving it looking broken until a merchant configures it correctly. |

## Key takeaways

- Sort every Figma frame into "reuse via settings," "adapt," or "build new" before writing any code — most real designs have more matches in Horizon's existing 42 sections and 44 public blocks than they first appear to.
- A real settings-only match proven correct is always better than a new section that happens to look the same today but drifts out of sync with the theme's design tokens tomorrow.
- A genuinely new section still needs to render `contrast-override`, use `spacing-style`/`border-override`, and read from the existing typography tokens — these four, applied together, are what makes a custom section feel native instead of bolted on.
- Private blocks (leading `_`), style-only snippets (`*-styles.liquid`), and import-map-registered JavaScript are Horizon's real conventions for organizing anything new you build, not just its existing files.
- A new section needs real preset defaults from the start, the same rule that applies to every section in the theme.

## Further reading

- [27.9. Using Horizon as a Skeleton for a New Theme](/horizon-codebase-tour/using-horizon-as-a-skeleton/)
- [27.6. Sections, Blocks & Snippets: The Complete Catalog](/horizon-codebase-tour/sections-blocks-snippets-and-assets/)
- [27.5. Naming & Code Conventions in Horizon](/horizon-codebase-tour/naming-and-code-conventions/)
- [27.2. How Horizon Sets Up Colors](/horizon-codebase-tour/how-horizon-sets-up-colors/)
- [27.3. How Horizon Sets Up Typography & Design Tokens](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/)
- [9. From Figma to Code: The Mental Model](/figma-to-code/) — the general, theme-agnostic version of reading a design and deciding section vs. block vs. snippet
- [14.1. Section Fundamentals](/all-about-sections/section-fundamentals/) — the general `presets` rule this page applies to Horizon specifically
