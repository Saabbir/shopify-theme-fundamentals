---
title: How Horizon Sets Up Colors
description: color-palette.liquid, contrast-override.liquid, and the automatic hover/contrast system, read from source.
---

**TL;DR:** `color-palette.liquid`, `contrast-override.liquid`, and the automatic hover/contrast system, read from source.

Everything on this page is read directly from three real files in Horizon's `snippets/` folder. Worth knowing up front: Horizon doesn't use `color_scheme_group` at all — its current source has no `color_scheme_group`, `color_scheme`, `definition`, or `role` anywhere. [17.2. Color Schemes](/all-about-colors/color-schemes/) and [17.9. A Complete Color Scheme Example](/all-about-colors/a-complete-color-scheme-example/) cover that setting in full — Dawn's pattern, still fully supported. Horizon instead builds its automatic-correction system out of a different set of pieces entirely: many individual `color` settings, the `color_palette` setting, and automatic contrast correction — a simplified version of it is introduced at the end of [17.1. Color Fundamentals](/all-about-colors/color-fundamentals/); this page is the real, full version, read straight from Horizon's own source.

This is Horizon's own architectural choice, not Shopify deprecating `color_scheme_group`. Dawn, Shopify's other current reference theme, still ships `color_scheme_group` today, and Shopify's own changelog says color schemes "continue to work" and that themes don't need to change — `color_palette` is a recommendation for *new* themes, not a replacement requirement for existing ones. See [17.3. The Color Palette Setting](/all-about-colors/color-palette-setting/) for that distinction in full.

Dawn and Horizon solve the exact same "keep a merchant's colors coordinated" problem from opposite directions. Here's that comparison as a quick reference before this page goes deep on Horizon's real implementation:

| | Dawn's way (`color_scheme_group`) | Horizon's way (what this page covers) |
|---|---|---|
| What a merchant picks | One whole pre-coordinated scheme from a fixed list | Individual colors, one setting at a time |
| Who guarantees the colors work together | The theme author, by testing each shipped scheme ahead of time | Nobody has to — the theme checks and corrects live, at render time |
| Hover states | Author-defined per scheme, or left out entirely | Computed automatically from whatever base color the merchant picked |
| Contrast safety | Relies on the author having tested every shipped scheme | Enforced every time, via `color_contrast`, for any color a merchant enters |
| Where it's covered on this site | [17.2](/all-about-colors/color-schemes/), [17.9](/all-about-colors/a-complete-color-scheme-example/) | This page — the real, full Horizon source |

Neither approach is "more correct" — Dawn's trades flexibility for a guarantee made once, ahead of time; Horizon's trades that upfront guarantee for flexibility plus a live safety net. Worth having this table in mind as you read the rest of this page, since most of what follows is really just "how do you build that live safety net."

## The base layer: `color-palette.liquid`

This snippet runs once and writes the theme's foundational color custom properties to `:root`. Rather than one simple two-role palette, Horizon defines granular settings for specific UI roles — separate background/border/text settings for primary buttons, secondary buttons, form inputs, variant swatches, and selected variant swatches:

```liquid
--color-primary-button-text: rgb({{ settings.palette_primary_button_text.rgba }});
--color-primary-button-background: rgb({{ settings.palette_primary_button_background.rgba }});
--color-primary-button-border: rgb({{ settings.palette_primary_button_border.rgba }});

--color-input-background: rgb({{ settings.palette_input_background.rgba }});
--color-input-text: rgb({{ settings.palette_input_text.rgba }});
--color-input-border: rgb({{ settings.palette_input_border.rgba }});

--color-variant-background: rgb({{ settings.palette_variant_background.rgba }});
--color-variant-border: rgb({{ settings.palette_variant_border.rgba }});
--color-variant-text: rgb({{ settings.palette_variant_text.rgba }});
```

This is the same "name the role, not the appearance" instinct from [17.1. Color Fundamentals](/all-about-colors/color-fundamentals/), taken further: instead of one generic "accent" role, Horizon has a distinct role for every UI surface that genuinely needs independent control.

## Finding the lightest and darkest color automatically

Before writing any button colors, the snippet computes the lightest and darkest color in the merchant's overall palette, by looping over `settings.color_palette` — Horizon's real, officially-typed [17.3. `color_palette` setting](/all-about-colors/color-palette-setting/), with the id `color_palette` and exactly two entries, `background` and `foreground` — and comparing each color's brightness:

```liquid
{% liquid
  assign palette_lightest = '#ffffff'
  assign palette_lightest_brightness = -1
  assign palette_darkest = '#000000'
  assign palette_darkest_brightness = 256

  for palette_color in settings.color_palette
    if palette_color != blank and palette_color.alpha == 1
      assign b = palette_color | color_brightness
      if b > palette_lightest_brightness
        assign palette_lightest = palette_color
        assign palette_lightest_brightness = b
      endif
      if b < palette_darkest_brightness
        assign palette_darkest = palette_color
        assign palette_darkest_brightness = b
      endif
    endif
  endfor
%}
```

`color_brightness` — one of the color filters from [17.5. Every Color Filter in Depth](/all-about-colors/every-color-filter-in-depth/) — returns a numeric brightness value for a color. This loop uses it to find the two extremes of whatever palette a merchant has configured, storing them as `--palette-lightest` and `--palette-darkest`. Those two values become a fallback text color used anywhere a background is custom and nothing else has been specified — this is the same fallback `contrast-override.liquid` reaches for, covered further down this page.

:::note[Why `-1` and `256`, specifically]
Those two starting numbers look arbitrary until you remember [17.5](/all-about-colors/every-color-filter-in-depth/#measuring-brightness)'s rule: `color_brightness` always returns a number somewhere in the range `0` (black) to `255` (white) — there is no real color that scores below `0` or above `255`. `-1` and `256` are each one step outside that real range, on purpose, in opposite directions. `palette_lightest_brightness` starts at `-1` so that the very first real color the loop checks — whatever its brightness turns out to be, even if it's `0`, pure black — is guaranteed to score higher than `-1` and win the "lightest found so far" comparison immediately. `palette_darkest_brightness` starts at `256` for the same reason in reverse: guaranteed higher than any real brightness, so the first real color immediately wins "darkest found so far" too. Neither number is a color or a brightness value anyone will ever actually see — they're placeholder starting points, chosen specifically to sit one step past both ends of the real `0`–`255` scale, so the loop's first real comparison always succeeds instead of needing a separate "is this the first color?" check.
:::

## Deriving hover and focus colors automatically

Before it ever writes a CSS custom property, `color-palette.liquid` also computes a *hover* and *focus* version of several of its own colors — the primary button, the secondary button, each variant swatch — without a single merchant setting for "hover color" existing anywhere in the schema. For the primary button:

:::note[What "effective" means every time it shows up in this file]
Horizon's real source prefixes a lot of variable names with `effective_` — `effective_primary_button_hover_text`, `effective_border_color`, and plenty more further down this page. It's a plain naming convention, not a special keyword: "effective" means *the value that will actually end up on screen, after every fallback rule has already run* — as opposed to whatever a merchant literally typed into a setting, which might be blank, might not contrast well enough, or might not exist as a separate setting at all (there's no "hover color" setting anywhere, remember). Reading `effective_primary_button_hover_text` as "the real, final answer for what this hover text color is going to be, once all the if/else logic below has been resolved" is the right mental model everywhere else this prefix appears.
:::

```liquid
{% liquid
  if settings.palette_primary_button_background.alpha == 0
    assign effective_primary_button_focus_outline = settings.palette_primary_button_text
  else
    assign effective_primary_button_focus_outline = settings.palette_primary_button_background
  endif

  capture effective_primary_button_hover_background
    render 'util-palette-hover-shift', color: settings.palette_primary_button_background
  endcapture

  assign primary_hover_brightness = effective_primary_button_hover_background | color_brightness
  if primary_hover_brightness > 128
    assign primary_button_hover_contrast = palette_darkest
  else
    assign primary_button_hover_contrast = palette_lightest
  endif

  if settings.palette_primary_button_background.alpha == 1
    assign effective_primary_button_hover_text = primary_button_hover_contrast
  else
    assign effective_primary_button_hover_text = settings.palette_primary_button_text
  endif
%}
```

A few things worth noticing here, because none of them are obvious from the output alone:

- **The hover background** comes from `util-palette-hover-shift` (covered next) — not a second merchant setting, a computed derivation of the one color the merchant actually picked.
- **The hover text color isn't fixed.** Once the background shifts for hover, its brightness is re-measured, and the text color is chosen fresh against the *new* background — `palette_lightest` or `palette_darkest`, whichever actually contrasts — rather than assuming the original text color still works once the background has moved.
- **A fully transparent button background is a special case.** If `palette_primary_button_background` has no alpha at all (a "ghost" button style, text and border only, no fill), there's no background color to derive a focus outline from, so the focus outline falls back to the button's text color instead.

This exact pattern — capture a hover-shifted background, re-derive hover text from its new brightness, handle the border separately (reusing the same hover-shifted background if the border already matched the background, otherwise shifting the border independently) — repeats three more times in the same file, for the secondary button, the variant swatch, and the selected-variant swatch. It's the same technique applied four times, not four different techniques, which is why it's worth understanding once in full here rather than skimming past it as boilerplate.

The payoff is a set of CSS custom properties no merchant ever configured directly:

```css
--color-primary-button-hover-background: /* derived, not picked */;
--color-primary-button-hover-text: /* re-derived against the new background */;
--color-primary-button-hover-border: /* reuses or independently shifts, depending on the base colors */;
--color-primary-button-focus-outline: /* falls back to text color for a transparent button */;
```

`color-palette.liquid` also writes a number of custom properties outside color's scope entirely — drop-shadow colors, disabled-input states, muted/subdued text opacities — using the same `settings.palette_*` and `effective_*` values computed above. Those are outside what this page covers; the color-specific pattern above is the part worth carrying into your own theme.

:::note[Two different things, both called "palette"]
The `palette_primary_button_text`-style settings above and `settings.color_palette` here are not the same mechanism, despite sharing the word "palette." `palette_primary_button_text` is an ordinary, standalone `color` setting — its own default is just the Liquid string `"{{ settings.color_palette.foreground }}"`. `settings.color_palette` is the real `color_palette`-type setting itself, holding only the two raw colors (`background`, `foreground`) that feed those other settings' defaults. See [17.3. The Color Palette Setting](/all-about-colors/color-palette-setting/) for the full distinction.
:::

## Automatic hover colors: `util-palette-hover-shift.liquid`

A separate, small utility snippet computes a hover-state color from any given color, entirely automatically — no merchant setting for "hover color" exists at all:

```liquid
{%- liquid
  assign alpha = color.alpha | default: 1
  if alpha < 0.4
    assign new_alpha = alpha | plus: 0.15
    echo color | color_modify: 'alpha', new_alpha
  else
    assign source_brightness = color | color_brightness
    if source_brightness <= 40
      echo color | color_lighten: 15
    elsif source_brightness <= 128
      echo color | color_lighten: 5
    elsif source_brightness <= 190
      echo color | color_darken: 10
    else
      echo color | color_darken: 5
    endif
  endif
-%}
```

The logic: a very transparent color gets *more* opaque on hover (since lightening or darkening a barely-visible color wouldn't read as a visible change); an opaque color gets lightened or darkened depending on how dark or light it already is, using `color_lighten`/`color_darken` from the same filter set covered in [17.5. Every Color Filter in Depth](/all-about-colors/every-color-filter-in-depth/). A merchant picks one button color; this snippet derives its hover state with no second setting required.

Worked through with one real color, step by step — say a merchant picks a fully opaque forest green, `#2c6e5c`, as their primary button background:

1. `alpha = color.alpha | default: 1` → `1` (fully opaque), so the `alpha < 0.4` branch is skipped entirely — there's no transparency to compensate for here.
2. `source_brightness = color | color_brightness` → `#2c6e5c` comes out to roughly `103` on the 0–255 brightness scale (a medium-dark green — more green than red or blue, and brightness weights green heavily, but it's still a fairly dark color overall).
3. `103` falls into the `source_brightness <= 128` bucket (it's past the `<= 40` "very dark" bucket, but still at or under the medium-dark `128` line), so Horizon picks `color_lighten: 5` — lighten it by 5%, a small, subtle shift rather than the bigger `15`-point lighten reserved for genuinely very dark colors.
4. The result is a slightly lighter forest green — visibly different on hover, but not so different it looks like an unrelated color.

The same four brightness bands, in one place: `<= 40` lightens by `15` (a color this dark needs a bigger nudge to read as changed at all); `<= 128` lightens by `5`; `<= 190` darkens by `10`; anything brighter darkens by `5`. Light colors get darkened rather than lightened for the same reason dark colors get lightened rather than darkened — pushing a very light color *lighter* would run it straight into white and erase the hover effect visually, the same way pushing a very dark color *darker* would run it into black.

## Automatic contrast: `contrast-override.liquid`

This is the most elaborate of the three, and it's a real, shipping implementation of exactly the workflow described in [17.8. A Real Contrast-Testing Workflow](/all-about-colors/a-real-contrast-testing-workflow/). When a merchant sets a custom background color on some piece of content (a block, a popover, a badge), this snippet decides the right text and border colors automatically:

```liquid
{% liquid
  assign skip_contrast = skip_contrast | default: false, allow_false: true
  assign preset = preset | default: 'content'

  assign has_background = false
  if background_color != blank and background_color.alpha != 0
    assign has_background = true
  endif

  if has_background and skip_contrast == false
    assign bg_brightness = background_color | color_brightness
    if bg_brightness > 128
      assign contrast_var = 'var(--palette-darkest)'
    else
      assign contrast_var = 'var(--palette-lightest)'
    endif

    if text_color != blank
      assign effective_text_color = text_color
    else
      assign page_text_contrast = background_color | color_contrast: settings.page_text_color
      if page_text_contrast >= 4.5
        assign effective_text_color = settings.page_text_color
      else
        assign effective_text_color = contrast_var
      endif
    endif

    if border_color != blank
      assign effective_border_color = border_color
    elsif preset == 'ui'
      assign effective_border_color = effective_text_color
    else
      assign effective_border_color = contrast_var
    endif
  endif
%}
```

The core decision is the same one documented here before: if the merchant explicitly picked a text color, use it; otherwise check whether the theme's normal body text color (`settings.page_text_color`) still contrasts acceptably (`color_contrast` returning 4.5 or higher — the exact WCAG AA threshold from [17.8](/all-about-colors/a-real-contrast-testing-workflow/)) against this specific custom background, and only fall back to the computed `contrast_var` (whichever of `--palette-lightest`/`--palette-darkest` actually contrasts) if it doesn't.

What's grown since is everything around that decision:

- **A `preset` parameter** — `'content'` (the default) or `'ui'` — controls which category of tokens gets emitted. `'content'` is for text-heavy, section- and block-level surfaces; `'ui'` is a lighter set meant for chrome like a popover, drawer, or badge. The two presets also make a different choice for the border color when none is explicitly set: `'ui'` reuses whatever the effective text color ended up being (so a UI surface's border visually tracks its text), while every other preset falls back to the computed `contrast_var` instead.
- **A `skip_contrast` flag** lets a caller apply only the background color, with no contrast correction at all — an escape hatch for a case where the automatic logic isn't the right fit.
- **A text-color-only branch** (not shown above) handles a merchant setting a custom text color with *no* custom background — still worth emitting a scoped set of tokens for, just a smaller set than the full background-plus-text case.

The actual tokens this snippet writes go well beyond the single `effective_text_color` shown above — a representative slice:

```css
.color-custom-{{ section_id }},
.color-custom-{{ section_id }} .text-block {
  --color-background: /* the custom background color, verbatim */;
  --color: /* effective_text_color */;
  --color-foreground: /* same value, under the name other components read */;
  --color-foreground-muted: /* effective text color, reduced opacity */;
  --color-foreground-subdued: /* effective text color, further reduced opacity */;
  --color-border: /* effective_border_color */;
}
```

Plus, on `.color-custom-{{ section_id }}` itself (not the nested `.text-block`), a set of disabled-input and checkbox-border tokens derived the same way — form-specific chrome that only ever applies to a component that can actually hold a form input, which is why it's scoped more narrowly than the text tokens above.

:::note["Subdued" and "muted" are just two fixed opacity levels, not computed colors]
`--color-foreground-muted` and `--color-foreground-subdued` can read like they involve some clever color derivation, the same way the hover colors above do — they don't. Both are the exact same effective text color, at two fixed, hand-picked opacity levels defined once in Horizon's `theme-styles-variables.liquid`: `--opacity-subdued-text: 0.8` (80% opacity — only slightly faded, for text that should still read as normal body copy but a touch less prominent, like a product's SKU under its title) and `--opacity-muted-text: 0.6` (60% opacity — noticeably faded, for text that's meant to recede further, like a timestamp or a disabled-feeling label). Neither name describes math; they're just two different, deliberately chosen points on the same opacity dial, picked once and reused everywhere a "secondary" versus "tertiary" text emphasis is needed.
:::

:::note[This is "constrain the choices" and "check programmatically," combined]
[17.8. A Real Contrast-Testing Workflow](/all-about-colors/a-real-contrast-testing-workflow/) describes constraining choices (via `color_scheme_group`) and checking programmatically (via `color_contrast`) as two separate strategies. Horizon's real system does both at once: a merchant can still pick any custom background color they want (not constrained to a fixed scheme), but every one of those choices is checked and corrected automatically via `color_contrast`, rather than shipped as a potential broken pairing.
:::

## The reusable `.color-custom-{id}` pattern

`contrast-override.liquid` writes its output as CSS scoped to a class named from a `section_id` parameter — `.color-custom-popover`, `.color-custom-drawer`, and so on — applied to that specific component's outer element, plus a second, nested selector for `.text-block` elements inside it (prose containers like a text block, an announcement, or a collection link, which read their color from the parent's scoped tokens rather than getting their own). This is the same "settings become CSS custom properties on the outer element" convention from [7.4. Turning Settings into CSS Custom Properties](/design-tokens/turning-settings-into-css-variables/), with one addition worth noting: the scoping class itself (`color-custom-{{ section_id }}`) is generated dynamically per call, which is what lets one shared snippet serve many different components — a popover using the lighter `'ui'` preset, a content block using the richer default `'content'` preset — without them interfering with each other.

## A simpler alternative: explicit settings instead of derived math

Everything above is real, shipping, and works — but it's also a legitimate amount of Liquid for a newer theme developer to read through just to answer "why did this button's hover color turn out the way it did?" It's worth being explicit about a different, simpler option, the same way you might already be rethinking Horizon's fluid type-size algorithm on [27.3](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/): instead of deriving a hover color mathematically from one base color every time, give the merchant an *optional* hover-color setting directly, and only fall back to derived math when they haven't set one.

```json
// config/settings_schema.json
{
  "type": "color",
  "id": "button_background",
  "label": "t:labels.button_background"
},
{
  "type": "color",
  "id": "button_hover_background",
  "label": "t:labels.button_hover_background",
  "placeholder": "t:labels.auto"
}
```

```liquid
{% liquid
  if settings.button_hover_background != blank
    assign hover_background = settings.button_hover_background
  else
    assign hover_background = settings.button_background | color_darken: 10
  endif
%}
<button style="--button-bg: {{ settings.button_background }}; --button-hover-bg: {{ hover_background }};">
  {{ 'actions.add_to_cart' | t }}
</button>
```

This isn't strictly simpler in the sense of "less code exists somewhere" — the fallback still needs *some* derivation logic, just a one-line `color_darken: 10` instead of `util-palette-hover-shift.liquid`'s four-bucket brightness check. What it actually buys you is control: a merchant whose brand hover color doesn't look right under a flat 10% darken can now just pick the exact color they want, directly, the same way they'd pick the base color — no need to understand brightness buckets, sentinel values, or any of the rest of this page to fix it. The trade-off runs the other way too, and it's the same one [27.3](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/) raises for fluid type sizes: every optional setting you add is one more thing a merchant can set to something that looks wrong, and one more setting for *you* to maintain, test, and explain — where Horizon's fully-automatic version guarantees a reasonable-looking hover state on literally any button color a merchant could ever pick, with zero chance of the merchant breaking it by accident. Horizon's own answer, visible in its real source, is to automate and guarantee; a smaller or simpler theme is allowed to make the opposite trade and hand that control back to the merchant instead — neither choice is "the right one" independent of what the theme actually needs.

The same reasoning applies to `contrast-override.liquid`'s background-plus-text derivation: an explicit, optional `text_color` setting that a merchant can fill in themselves already exists in the real code above (`text_color != blank`) — Horizon only reaches for the computed `contrast_var` fallback once a merchant has left that setting blank. The automatic math isn't replacing merchant control here so much as backstopping it for the common case where a merchant sets a background color and never thinks about text contrast at all.

## Key takeaways

- Dawn and Horizon solve the same problem — keeping a merchant's colors coordinated and readable — from opposite directions: Dawn guarantees it ahead of time, through schemes an author already tested; Horizon guarantees it live, at render time, through automatic hover-shifting and contrast correction on whatever individual colors a merchant picks. Neither replaces the other; `color_scheme_group` is still fully current, and this page's approach is Horizon's own architectural choice for a new theme, not a sign of deprecation.
- `color-palette.liquid` doesn't just set base colors — it computes hover and focus variants for four different UI elements (primary button, secondary button, variant swatch, selected-variant swatch) by capturing the output of `util-palette-hover-shift` and re-deriving text color against the new, shifted background each time.
- `contrast-override.liquid` has grown into a `preset`-driven system (`'content'` for text-heavy surfaces, `'ui'` for chrome like popovers and drawers) with a `skip_contrast` escape hatch and a separate branch for a text-only override — not just the single explicit-color-or-computed-fallback decision it started as.
- `color_brightness`, `color_lighten`/`color_darken`, `color_modify`, and `color_contrast` — the full color filter set from [17.5. Every Color Filter in Depth](/all-about-colors/every-color-filter-in-depth/) — are all used together, for real, in this one system.
- Horizon defines a real `color_palette` setting (id `color_palette`, two entries: `background`/`foreground`) distinct from its many separate `palette_*`-prefixed `color` settings, which merely default from it. See [17.3. The Color Palette Setting](/all-about-colors/color-palette-setting/).
- The `contrast-override` snippet and its dynamic `.color-custom-{id}` scoping pattern are directly reusable ideas for any theme that lets a merchant set a custom background color anywhere.
- `-1` and `256` aren't colors — they're sentinel values one step outside `color_brightness`'s real `0`–`255` range, chosen so the very first real color checked always wins the "lightest/darkest so far" comparison. "Effective" (as in `effective_text_color`) is Horizon's own naming convention for "the final value, after every fallback rule has run" — not a special keyword. "Subdued" and "muted" are two fixed, hand-picked opacity levels (`0.8` and `0.6`) applied to the same effective text color, not two separately computed colors.
- Automatic derivation isn't the only option: an optional, explicit hover-color (or text-color) setting that falls back to computed math only when left blank trades Horizon's "guaranteed to look reasonable on any color" automation for direct merchant control — a smaller theme can reasonably make that trade, the same way fluid type-size generation can be traded for a simple mobile-size setting.

## Further reading

- [17.3. The Color Palette Setting](/all-about-colors/color-palette-setting/)
- [17.5. Every Color Filter in Depth](/all-about-colors/every-color-filter-in-depth/) — what `color_brightness`, `color_lighten`/`color_darken`, and `color_contrast` actually do and return
- [27.11. Dawn vs. Horizon: Colors, Hover States, and Typography Compared](/horizon-codebase-tour/dawn-vs-horizon-compared/) — the same problems, solved the simpler, older way
- [`color-palette.liquid` (GitHub)](https://github.com/Shopify/horizon/blob/main/snippets/color-palette.liquid)
- [`contrast-override.liquid` (GitHub)](https://github.com/Shopify/horizon/blob/main/snippets/contrast-override.liquid)
- [`util-palette-hover-shift.liquid` (GitHub)](https://github.com/Shopify/horizon/blob/main/snippets/util-palette-hover-shift.liquid)
