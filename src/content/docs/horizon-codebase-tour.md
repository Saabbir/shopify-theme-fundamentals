---
title: Horizon Theme Codebase Tour
description: A practical walkthrough of Shopify's real Horizon theme — what's there, why, and what you can reuse.
---

**TL;DR:** A practical walkthrough of Shopify's real Horizon theme — what's there, why, and what you can reuse.

Every other chapter on this site teaches the general mechanism — how a section works, how a color setting works, in the abstract. This chapter is different: it's a tour of one real, specific, currently-shipping theme — **Horizon**, Shopify's own first-party reference theme — read directly from its source code, to answer a very practical question: *if I'm about to build a new theme, what does Shopify's own flagship theme already give me, and what's actually worth reusing?*

:::note[What's directly verified vs. general knowledge]
Every page in this chapter quotes real code and real counts fetched directly from Horizon's public repository (version `4.4.0`) — every variable name, setting name, file count, and code snippet shown is real, not reconstructed from memory or approximated from Shopify's general documentation. [27.6](/horizon-codebase-tour/sections-blocks-snippets-and-assets/) in particular used to carry a caveat that a complete file-by-file inventory "wasn't reliably fetchable" — that's no longer true, and that page now counts and categorizes every section, block, and snippet Horizon actually ships.
:::

## What's in this chapter

| Page | Answers |
|---|---|
| [Horizon's Folder Structure & the Theme Store Caveat](/horizon-codebase-tour/folder-structure-and-theme-store-caveat/) | The top-level map of the repo, and a rule Shopify states explicitly that changes how you should use this theme |
| [27.2. How Horizon Sets Up Colors](/horizon-codebase-tour/how-horizon-sets-up-colors/) | `color-palette.liquid`, `contrast-override.liquid`, and the automatic hover/contrast system, read from source |
| [27.3. How Horizon Sets Up Typography & Design Tokens](/horizon-codebase-tour/how-horizon-sets-up-typography-and-design-tokens/) | `theme-styles-variables.liquid` in full — font loading, fluid type presets, and the entire token system |
| [27.4. Horizon's Typography System by the Numbers](/horizon-codebase-tour/horizons-typography-system-by-the-numbers/) | The real settings count, variant count, token count, and preset count — verified against current source |
| [27.5. Naming & Code Conventions in Horizon](/horizon-codebase-tour/naming-and-code-conventions/) | The patterns that repeat throughout the real code — worth copying even if nothing else is |
| [27.6. Sections, Blocks & Snippets: The Complete Catalog](/horizon-codebase-tour/sections-blocks-snippets-and-assets/) | Every one of the 42 sections, 95 blocks, and 144 snippets, counted and grouped by purpose — including which ones are worth copying into a non-Shopify theme |
| [27.7. Performance & Accessibility Techniques in Horizon](/horizon-codebase-tour/performance-and-accessibility-techniques/) | `fetchpriority`, section hydration, focus trapping, live regions, and every other real technique, with file counts |
| [27.8. How Horizon Loads Images, Video & Media](/horizon-codebase-tour/how-horizon-loads-images-video-and-media/) | The real `srcset`/`sizes` math and the `<template>`-based deferred-video pattern |
| [27.9. Using Horizon as a Skeleton for a New Theme](/horizon-codebase-tour/using-horizon-as-a-skeleton/) | A practical, step-by-step plan for what to keep, strip, and rebuild |
| [27.10. Building a Client Theme From a Figma Design, Starting From Horizon](/horizon-codebase-tour/building-a-client-theme-from-figma-on-horizon/) | Auditing a Figma file against what Horizon already ships, and building genuinely custom sections that fit its existing systems instead of fighting them |
| [27.11. Dawn vs. Horizon Compared](/horizon-codebase-tour/dawn-vs-horizon-compared/) | The same colors, hover-state, and typography problems, solved two different ways — read side by side from both themes' real source |
| [27.12. Cross-File Systems: What to Touch for Each Feature](/horizon-codebase-tour/cross-file-systems-map/) | 13 real systems — colors, hover states, media loading, cart, search, and more — each with the exact files you'd touch, verified by grepping every real `render` call |

## Further reading

- [Horizon theme source (GitHub)](https://github.com/Shopify/horizon)
- [Horizon README](https://github.com/Shopify/horizon/blob/main/README.md)
