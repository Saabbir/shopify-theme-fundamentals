---
title: Every Color Filter in Depth
description: Every Liquid color filter, with before/after examples.
---

**TL;DR:** Every Liquid color filter, with before/after examples.

A `color` setting only ever gives you one color — the one the merchant picked. These filters are how you derive a related tone (a hover state, a muted variant), extract information from a color (how bright is it?), or check two colors against each other, all without asking the merchant to pick a second color themselves.

:::note[Check filter names and parameters against Shopify's current docs]
Liquid's color filters are the kind of detail Shopify adds to over time. Treat the filters below as the core, long-standing set — and check [Shopify's filter reference](https://shopify.dev/docs/api/liquid/filters#color) for anything newer before assuming this list is exhaustive.
:::

## Lightening and darkening

```liquid
{{ "#ff6600" | color_darken: 20 }}
{% # => a noticeably darker orange %}

{{ "#ff6600" | color_lighten: 20 }}
{% # => a noticeably lighter orange %}
```

The number is a percentage — how far to move toward black (`color_darken`) or white (`color_lighten`).

## Saturating and desaturating

```liquid
{{ "#ff6600" | color_saturate: 20 }}
{% # => a more vivid, intense orange %}

{{ "#ff6600" | color_desaturate: 20 }}
{% # => a duller, more muted orange %}
```

Useful for deriving a muted secondary tone from a bold brand color, without the merchant picking a second color themselves.

## Mixing two colors together

```liquid
{{ "#ff6600" | color_mix: "#0000ff", 50 }}
{% # => a blend roughly halfway between orange and blue %}
```

The third argument controls the blend ratio — 50 is an even split; a lower number weights the result closer to the first color.

## Extracting one channel

```liquid
{{ "#ff6600" | color_extract: "red" }}
{% # => 255 %}

{{ "#ff6600" | color_extract: "hue" }}
{% # => 24 %}
```

Pulls out a single numeric component (`red`, `green`, `blue`, `alpha`, `hue`, `saturation`, `lightness`) from a color, rather than the whole color itself — useful when you need to make a decision based on one channel, like checking how light or dark a color already is.

The same channels are also readable directly off a color object, with no filter at all — `settings.accent_color.red` instead of `settings.accent_color | color_extract: "red"`. [17.4. Color Formats & Conversions](/all-about-colors/color-formats-and-conversions/) covers that direct-property path, plus a few channels (`chroma`, `color_space`, `oklch`) `color_extract` doesn't reach.

## Adjusting a specific channel

```liquid
{{ "#ff6600" | color_modify: "alpha", 0.5 }}
{% # => rgba(255, 102, 0, 0.5) %}
```

Changes one named channel while leaving the others alone — this is how you'd add transparency to an otherwise-opaque merchant-picked color, since a standard `color` setting has no built-in way to pick alpha/transparency itself.

## Measuring brightness

Every color-coordination problem on this site eventually reduces to one question: is this specific color, overall, closer to light or closer to dark? You could try to answer that by eyeballing the red/green/blue numbers yourself, but a bright yellow (`255, 255, 0`) and a dark navy (`0, 0, 128`) don't compare cleanly channel by channel — you need one single number that sums up "how light is this, overall," and that's exactly what this filter gives you:

```liquid
{{ "#ff6600" | color_brightness }}
{% # => a number from 0 (black) to 255 (white) %}
```

Returns a single brightness value for a color — useful for deciding, programmatically, whether a color is "light" or "dark" overall, without checking individual channels yourself.

:::note[Brightness (0–255) is not the same number as HSL lightness (0–100)]
It's easy to assume `color_brightness` is just another way of asking for a color's HSL lightness, since both are trying to answer "how light is this color?" They're not the same calculation, and they don't even share a scale. HSL lightness runs `0`–`100` and is defined purely from the color's own hue/saturation math. `color_brightness` runs `0`–`255` — the same range as one raw RGB channel — and is a weighted blend of the red, green, and blue channels instead (roughly, red and green contribute more to how "bright" a color looks to a human eye than blue does, so they're weighted more heavily than a simple average of the three would give you). Two colors can report noticeably different brightness and lightness values for exactly this reason. The practical takeaway: when you see a brightness number being compared against `128`, `40`, or `190` elsewhere in this chapter (or in Horizon's real source on [27.2. How Horizon Sets Up Colors](/horizon-codebase-tour/how-horizon-sets-up-colors/)), that's always this 0–255 `color_brightness` scale — never the 0–100 HSL lightness scale from [17.4](/all-about-colors/color-formats-and-conversions/).
:::

[17.3. The Color Palette Setting](/all-about-colors/color-palette-setting/) and [27.2. How Horizon Sets Up Colors](/horizon-codebase-tour/how-horizon-sets-up-colors/) both use this to find the lightest and darkest color in a merchant's palette automatically.

## Checking contrast between two colors

```liquid
{{ "#ffffff" | color_contrast: "#121212" }}
{% # => a contrast ratio, e.g. 18.1 %}
```

Returns the WCAG contrast ratio between two colors — not a filter that changes a color, but the single most important one for accessibility. Covered in full on [17.8. A Real Contrast-Testing Workflow](/all-about-colors/a-real-contrast-testing-workflow/).

## Measuring perceived brightness difference

```liquid
{{ "#E800B0" | brightness_difference: "#FECEE9" }}
{% # => 134 %}
```

A second, different accessibility measurement from `color_contrast` above — this one scores the perceived brightness gap between two colors, rather than their WCAG contrast ratio. Accessibility guidance recommends a minimum brightness difference of 125 between a color and whatever sits behind it. It's a quicker, rougher check than `color_contrast`, worth running as a second signal, not a replacement for the WCAG ratio check covered in full on [17.8. A Real Contrast-Testing Workflow](/all-about-colors/a-real-contrast-testing-workflow/).

## Converting formats

```liquid
{{ "#ff6600" | color_to_hsl }}
{% # => hsl(24, 100%, 50%) %}
```

Covered in full on [17.4. Color Formats & Conversions](/all-about-colors/color-formats-and-conversions/): `color_to_rgb`, `color_to_hsl`, `color_to_hex`.

## Built-in reference

**Filters covered on this page**

| Filter | Arguments | Returns |
|---|---|---|
| `color_darken` | Percentage | Same color format, darker |
| `color_lighten` | Percentage | Same color format, lighter |
| `color_saturate` | Percentage | Same color format, more vivid |
| `color_desaturate` | Percentage | Same color format, more muted |
| `color_mix` | Second color, blend percentage | Blended color |
| `color_extract` | Channel name | Number |
| `color_modify` | Channel name, new value | Color with that one channel changed |
| `color_brightness` | None | Number, 0 (black) to 255 (white) |
| `color_contrast` | Second color | Contrast ratio number |
| `brightness_difference` | Second color | Brightness-difference number; a minimum of 125 is the recommended accessibility threshold |
| `color_to_rgb` / `color_to_hsl` / `color_to_hex` | None | Converted format string — full reference on [17.4. Color Formats & Conversions](/all-about-colors/color-formats-and-conversions/) |

**Fixed channel names** accepted by `color_extract` and `color_modify`

| Channel | Range |
|---|---|
| `red`, `green`, `blue` | 0–255 |
| `alpha` | 0–1 |
| `hue` | 0–360 |
| `saturation`, `lightness` | 0–100 (%) |

## Key takeaways

- `color_darken`/`color_lighten` and `color_saturate`/`color_desaturate` derive a related tone from one merchant-picked color, without a second setting.
- `color_mix` blends two colors; `color_extract` pulls out one channel (the same channels are also readable directly as color object properties, covered in [17.4](/all-about-colors/color-formats-and-conversions/)); `color_modify` changes one channel while leaving the rest alone (useful for adding alpha/transparency); `color_brightness` scores a color's overall lightness as one number.
- `color_contrast` is the one to reach for before shipping any new color pairing — see the dedicated contrast-workflow page for how to use it systematically, not just spot-check it. `brightness_difference` is a second, rougher accessibility signal, worth running alongside `color_contrast`, not instead of it.

## Further reading

- [Color filters](https://shopify.dev/docs/api/liquid/filters#color) (shopify.dev)
