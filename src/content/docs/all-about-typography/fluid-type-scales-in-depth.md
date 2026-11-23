---
title: Fluid Type Scales in Depth
description: Building a full clamp()-based scale across every heading level, not just one example size.
---

**TL;DR:** Building a full `clamp()`-based scale across every heading level, not just one example size.

A **type scale** is a small, fixed list of font sizes (for a heading, a subheading, body text, a caption) that every section pulls from, instead of each one choosing its own arbitrary size. A **fluid** type scale goes one step further: rather than a fixed pixel size, each size scales smoothly between a minimum and maximum as the viewport width changes, using CSS's `clamp()` function. This page builds out a complete fluid scale and covers the reasoning behind the specific numbers you'd actually pick.

## A full scale, across every heading level

```css
:root {
  --font-size-h1: clamp(2rem, 1.5rem + 2vw, 3.5rem);
  --font-size-h2: clamp(1.5rem, 1.25rem + 1.25vw, 2.5rem);
  --font-size-h3: clamp(1.25rem, 1.15rem + 0.5vw, 1.75rem);
  --font-size-body: 1rem;
  --font-size-small: 0.875rem;
}
```

Notice the two smallest sizes, `--font-size-body` and `--font-size-small`, are plain fixed values, not `clamp()`. Body text and small text don't usually need to scale with the viewport the way a large heading does — a heading that's too small on mobile and too small again blown up on a wide desktop monitor is a real, visible problem; 16px of body text reads fine at nearly any viewport width. Reserve `clamp()` for sizes that actually benefit from scaling, rather than applying it to every single size out of habit.

## Reading a `clamp()` value correctly

`clamp(min, preferred, max)` takes three values: the smallest the size is ever allowed to go, a formula for how it scales in between, and the largest it's ever allowed to go. The middle value is the one worth understanding properly:

```css
--font-size-h1: clamp(2rem, 1.5rem + 2vw, 3.5rem);
```

`1.5rem + 2vw` isn't an arbitrary formula — it's a fixed base size (`1.5rem`) plus a viewport-relative amount (`2vw`, meaning 2% of the viewport's width) that grows as the window gets wider. The fixed part keeps the size from ever starting at zero on a tiny viewport; the viewport-relative part is what actually makes it "fluid." A larger `vw` coefficient makes the size grow faster as the viewport widens; a larger fixed base raises the size at every viewport width equally. That's *what* the formula does. The next section derives *where the specific numbers `1.5` and `2` actually came from* — the exact same `1.5rem + 2vw` from the example above, built from scratch.

## Deriving the preferred value, step by step

Treat this as the thing it actually is underneath: two known points, and a straight line drawn between them. Nothing here is clamp-specific or CSS-specific until the last step — it's the same "slope and intercept" algebra from a first algebra class, applied to font sizes instead of abstract `x`/`y` values.

### Step 1: write down the two points you actually know

A fluid heading starts from two real decisions a designer makes by eye: how big should this heading be on the narrowest phone you support, and how big should it be on the widest desktop. Say the answer is **32px at a 400px-wide viewport**, and **56px at a 1600px-wide viewport** — deliberately round numbers, to keep every step below easy to follow. (These are the same numbers, picked to land on round values, that produce the exact `1.5rem + 2vw` from the example at the top of this page — the rest of this section proves it.)

Plot that as two points, the same way you'd plot two points on a graph in school: viewport width on the x-axis, font size on the y-axis.

| Point | Viewport width (x) | Font size (y) |
|---|---|---|
| Smallest | 400px | 32px |
| Largest | 1600px | 56px |

### Step 2: find the slope — how fast the size grows per pixel of viewport

Any straight line through two points has the equation `y = mx + b`, where `m` is the slope and `b` is the y-intercept. Slope is "rise over run" — how much `y` changes for every one unit `x` changes:

```
m = (y2 - y1) / (x2 - x1)
m = (56 - 32) / (1600 - 400)
m = 24 / 1200
m = 0.02
```

Read literally, `m = 0.02` means: **for every one pixel the viewport gets wider, the font size should grow by 0.02 pixels.** That sounds like a strange, tiny number, but it adds up — over the full 1200px range between the two viewports, 1200 × 0.02 = 24px of growth, which is exactly the 56 − 32 = 24px difference between the two sizes you started with. The number is small because it's a *per-pixel* rate, not a per-viewport rate.

### Step 3: find the intercept — where the line crosses x = 0

With the slope known, plug either point back into `y = mx + b` and solve for `b`. Using the smaller point (400, 32):

```
y = mx + b
32 = 0.02 × 400 + b
32 = 8 + b
b = 24
```

`b = 24` is where this line would sit *if the viewport were 0px wide* — a viewport that never actually exists. This is the single most confusing part of this whole derivation for most people learning it, so it's worth sitting with: **`b` is not a font size anything ever renders at.** It's a mathematical anchor point the formula needs to work, nothing more. It's often smaller than your actual minimum size, and it's completely normal for it to come out negative for some pairs of points — that would just mean the line crosses below zero before it reaches your real minimum viewport. Nothing is wrong when that happens, because `clamp()`'s own `min` argument stops the real, rendered value from ever reaching that number anyway.

### Step 4: write the full line equation, and check it

Put the slope and intercept together:

```
size(viewport) = 0.02 × viewport + 24
```

Check both known points to make sure nothing was dropped along the way:

```
size(400)  = 0.02 × 400  + 24 = 8  + 24 = 32  ✓ matches the smaller point
size(1600) = 0.02 × 1600 + 24 = 32 + 24 = 56  ✓ matches the larger point
```

This equation is already complete and correct — it's just not written in CSS yet.

### Step 5: convert the viewport-relative part into `vw`

CSS has no variable called `viewport` you can plug a width into directly, but it does have a unit built for exactly this: `vw`, which always means "1% of the current viewport width, as a length." So `1vw` is the same thing as `viewport / 100`.

The line equation has a `0.02 × viewport` term. Rewrite it so it's expressed as a multiple of `vw` instead of a multiple of a raw viewport width:

```
0.02 × viewport
= (0.02 × 100) × (viewport / 100)
= 2 × 1vw
= 2vw
```

All that happened there is multiplying by 100 and dividing by 100 at the same time, which changes nothing about the value — it just regroups the same math into a shape CSS understands. **The coefficient written before `vw` in CSS is always the slope, multiplied by 100** — because `1vw` is only *one hundredth* of the viewport, not the whole thing.

### Step 6: convert the fixed part into `rem`

The `24` from Step 3 is in plain pixels, and this page's scale uses `rem` everywhere else, so it needs the same px-to-rem conversion [18.18 covers in full](/all-about-typography/a-complete-fluid-type-preset-example/#converting-a-px-setting-to-rem) — divide by the root font-size, 16px by default:

```
24px ÷ 16 = 1.5rem
```

### Step 7: assemble the final CSS value

```
size(viewport) = 1.5rem + 2vw
```

That's exactly the `1.5rem + 2vw` from the very first example on this page. It was never picked by eye — it's the direct result of two decisions (32px at 400px wide, 56px at 1600px wide) run through six small, mechanical steps.

:::caution[The easiest mistake to make: forgetting the root font-size when converting the slope]
It's tempting, in Step 5, to convert the sizes to `rem` *before* calculating the slope, then multiply that `rem`-based slope by 100 to get the `vw` coefficient. That produces a number that's wrong by a factor of 16 (or whatever the root font-size is) — too small, so the heading barely grows across the whole viewport range instead of visibly scaling. The reason: `1rem` isn't "1 unit," it's `16px`, but `1vw` is always relative to raw viewport pixels, never to the root font-size. The two units don't share the same scale, so a slope computed from `rem`-sized numbers can't be converted into a `vw` coefficient with a single ×100 — it needs an extra ×16 (or ×10, ×whatever the root is) to undo the `rem` scaling first. The cleanest way to sidestep this entirely, and the order this walkthrough follows: do Steps 1–5 (the slope and the `vw` coefficient) in **plain pixels**, and only convert to `rem` in Step 6, for the fixed part alone. [18.18's own worked example](/all-about-typography/a-complete-fluid-type-preset-example/#deriving-a-clamp-fluid-scale-from-two-settings-instead-of-picking-one-by-hand) runs the Liquid version of exactly this calculation, with this exact correction built in.
:::

### Step 8: verify the real clamp(), end to end

With the preferred value derived, the full declaration is:

```css
--font-size-h1: clamp(2rem, 1.5rem + 2vw, 3.5rem);
```

`2rem` (32px) and `3.5rem` (56px) are just the two known sizes from Step 1, converted to `rem` the same way as Step 6. Plugging the two known viewport widths back into the whole thing confirms it lands exactly on both:

- At a 400px viewport: `1.5rem + 2vw` = `1.5rem + 2% of 400px` = 24px + 8px = 32px = `2rem` — matches `min` exactly.
- At a 1600px viewport: `1.5rem + 2vw` = `1.5rem + 2% of 1600px` = 24px + 32px = 56px = `3.5rem` — matches `max` exactly.
- At any viewport narrower than 400px or wider than 1600px, `clamp()`'s own `min`/`max` arguments take over and hold the size steady — which is the entire reason the formula only needs to be *correct* between those two points, not beyond them.

## A reusable formula, so you don't have to redo this algebra every time

```
slope          = (maxSize_px − minSize_px) ÷ (maxViewport_px − minViewport_px)
vwCoefficient  = slope × 100
interceptPx    = minSize_px − (slope × minViewport_px)
interceptRem   = interceptPx ÷ rootFontSize   (16, by default)

clamp( (minSize_px ÷ rootFontSize)rem, interceptRem rem + vwCoefficient vw, (maxSize_px ÷ rootFontSize)rem )
```

Every step above, in order, with no unit conversion until the very last line — which is exactly what sidesteps the mistake in the caution above.

## Choosing sensible min/max values

The `min` and `max` in a `clamp()` aren't arbitrary either — they should correspond to sizes that already look right at the smallest and largest realistic viewport widths a theme supports. A reasonable way to arrive at them: pick the size that looks right on a 375px-wide phone (that's your `min`), pick the size that looks right on a 1920px-wide desktop (that's your `max`), then use an online `clamp()` calculator (searching "css clamp calculator" turns up several) to derive a `preferred` value that interpolates smoothly between the two across that range.

## Why one scale, applied everywhere, matters more than any single value

The real payoff of a type scale isn't any individual `clamp()` formula — it's that every heading level in the theme pulls from the same small, fixed set of variables, rather than each section inventing its own size. A merchant (or another developer) changing `--font-size-h1` once, in one place, should be enough to resize every H1 across the entire theme consistently.

## Key takeaways

- Reserve `clamp()` for sizes that genuinely need to scale with viewport width (large headings); fixed values are usually fine for body and small text.
- The middle value in `clamp()` combines a fixed base size with a viewport-relative amount — the `vw` coefficient controls how fast it grows.
- The preferred value is just a straight line through two known points (a size at a min viewport, a size at a max viewport), worked out the same way as any slope-intercept line from algebra class: find the slope, find the intercept, then translate each into a CSS unit.
- The intercept is a mathematical anchor point, not a real rendered size — it's often smaller than the minimum, sometimes negative, and that's expected; `clamp()`'s own `min` argument is what actually stops the rendered value from ever reaching it.
- The `vw` coefficient is the slope (computed in plain pixels) times 100 — never a `rem`-based slope times 100, which is short by a factor of the root font-size and produces a size that barely scales at all.
- Derive `min`/`max` from how a size actually looks at your smallest and largest supported viewport widths, not arbitrary round numbers.

## Further reading

- [29.2. Modern CSS Units: rem, em, px & Viewport Units](/all-about-css/modern-css-units/) — when to reach for `clamp()` at all, versus a fixed `rem` value
- [18.18. A Complete Fluid Type Preset Example](/all-about-typography/a-complete-fluid-type-preset-example/) — deriving a `clamp()`'s min/max/preferred values from settings, with the actual math, instead of picking them by eye
- [`clamp()` (MDN)](https://developer.mozilla.org/en-US/docs/Web/CSS/clamp)
- [7.2. Typography & font_picker](/design-tokens/typography-and-font-picker/)
