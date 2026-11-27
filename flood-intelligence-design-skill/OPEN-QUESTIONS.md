# Open questions — v0.2.0-draft

Each item is marked DRAFT in the skill. Answer, then remove the DRAFT marker.

## Foundations
1. ~~**Extended dark greys.**~~ **Decided: keep the placeholders** until the official stops exist in the Jacobs Experience Library. v9 base `n200 #222222` (from Figma), with `n300 #1C1C1C` and `n400 #161616` as placeholders. When the stops are published, update the three values in `assets/tokens.css` and `references/tokens.md` §4.2. Everything that uses them follows automatically.
2. **Moded ramps in code.** The Component Library mirrors chromatic stops in dark (dark N = light 1300−N). OK to expose `--blue-800` etc. to components as a fallback layer, or semantic-only (like AquaDNA)?
3. ~~**IBM Plex Mono for data.**~~ **Decided: adopt.** v9 and every Flood app set IDs, values, coordinates, timestamps and units' numbers in IBM Plex Mono (the Mono rule in `SKILL.md` §2.3). v8 screens move over as they are touched.
4. ~~**Radius scale.**~~ **Decided: 2, then 4–32 in 4px steps** (`xxs 2 · xs 4 · s 8 · m 12 · l 16 · xl 20 · xxl 24 · xxxl 28 · 4xl 32 · round`). Working chrome stays at 2–8; 12–20 for large surfaces; 24–32 outside the working app. Confirm the token names match the Figma `radius/*` variables when they are added.
5. ~~**Default theme per product.**~~ **Decided: every product ships light and dark**, set by the user (System · Light · Dark, default System). Designs are made dark-first and checked in both.

## Semantics
6. **Flood IQ colour.** Purple is a placeholder. Does Flood IQ have a brand colour / mark? Is purple free (AquaDNA uses it for "modelled")?
7. **Severity scheme.** Which standard drives Flood Alert / Forecaster severity — EA's Flood Alert / Flood Warning / Severe Flood Warning, SEPA, a client-configurable scheme, or international? Note the clash: the product "Flood Alert" vs the severity level "Flood Alert".
8. **Hazard rating bands.** FD2320-style Low / Moderate / Significant / Extreme? Fixed colours?
9. ~~**Collaborator cursors.**~~ **Decided: the coloured cursors are other users in collab mode.** Added `--collab-1…5` (orange, red, blue, green, yellow — purple left out so Flood IQ stays distinct), name tags, presence avatars, their-selection outlines and locks (`components.md` §4.4). The v9 concept shows a purple collaborator cursor; that clashes with the draft Flood IQ purple — settle together with question 6.

## Products
10. Short brief or screens for **Flood Platform**, **Flood Alert**, **Flood Forecaster** (users, main job, desktop vs web) — current entries are assumptions.
11. ~~Is **Flood IQ standalone** a product?~~ **Decided: both.** Flood IQ is the intelligence/interpretation layer built into every product, and potentially a standalone AI chatbot. The standalone version uses the suite shell with the conversation in the canvas column; threads hand off between the two (`products.md`). Still open: whether standalone goes ahead, and its scope.
12. **Production stacks** per product, for `platform-mapping.md`.

## Iconography
13. ~~Stroke and sizes.~~ **Decided: 16×16 is the default grid** for mono-line and colour icons. Mono 1.5px, round caps and joins; colour uses `--fi-*` tokens; other sizes (12/20/24/32) are exported from the Flood Icons tool. Follow-up in the icon repo, not this skill: its README and contributing guide still say 24×24.
14. ~~Is there one Flood IQ mark already?~~ **Partly answered:** product symbols now exist for Modeller, Platform, Alert and Flood IQ (`assets/logos/`); Forecaster uses the Flood Cloud symbol for now. Still open: should the in-app agent marker (the inline ◆) be replaced by a small version of the Flood IQ symbol, or stay distinct? And does Forecaster get its own symbol?

## Repo
15. ~~Repo and licence.~~ **Decided: owner Robert Donegan, MIT licence** (same as AquaDNA). `LICENSE` added.

## Contrast findings (WCAG 2 ratio, checked against the token values)
16. ~~**Light `--text-tertiary` #999999 = 2.73:1.**~~ **Done:** light tertiary text is now #666666 (light-neutral-1100). #999999 kept for icons and dividers only.
17. ~~**Light primary button 4.46:1.**~~ **Done:** light `--action-primary` is now `--blue-900` #2D52D2 (6.5:1), hover blue-1000, pressed blue-1100. Dark unchanged.
18. **White on `--surface-brand` #468AF3 (dark) = 3.39:1, on #0A7DFF (light) = 3.90:1** — fine for icons (3:1), not for text. The skill restricts surface-brand to icon-only active states; confirm.
Passing: dark text primary/secondary/tertiary on #222 (15.2 / 7.9 / 6.5), dark primary button (6.6), dark danger button (4.8), white on selected #2D52D2 (6.5).
