# Open questions — v0.2.0-draft

Each item is marked DRAFT in the skill. Answer, then remove the DRAFT marker.

## Foundations
1. ~~**Extended dark greys.**~~ **Decided: keep the placeholders** until the official stops exist in the Jacobs Experience Library. v9 base `n200 #222222` (from Figma), with `n300 #1C1C1C` and `n400 #161616` as placeholders. When the stops are published, update the three values in `assets/tokens.css` and `references/tokens.md` §4.2. Everything that uses them follows automatically.
2. ~~**Moded ramps in code.**~~ **Decided: semantic-only in components** (like AquaDNA). Moded ramps are for data visualisation, code highlighting and documentation; a missing role becomes a new semantic token. Original question: The Component Library mirrors chromatic stops in dark (dark N = light 1300−N). OK to expose `--blue-800` etc. to components as a fallback layer, or semantic-only (like AquaDNA)?
3. ~~**IBM Plex Mono for data.**~~ **Decided: adopt.** v9 and every Flood app set IDs, values, coordinates, timestamps and units' numbers in IBM Plex Mono (the Mono rule in `SKILL.md` §2.3). v8 screens move over as they are touched.
4. ~~**Radius scale.**~~ **Decided: 2, then 4–32 in 4px steps** (`xxs 2 · xs 4 · s 8 · m 12 · l 16 · xl 20 · xxl 24 · xxxl 28 · 4xl 32 · round`). Working chrome stays at 2–8; 12–20 for large surfaces; 24–32 outside the working app. Confirm the token names match the Figma `radius/*` variables when they are added.
5. ~~**Default theme per product.**~~ **Decided: every product ships light and dark**, set by the user (System · Light · Dark, default System). Designs are made dark-first and checked in both.

## Semantics
6. ~~**Flood IQ colour.**~~ **Decided for now: keep the purple placeholder** (`--agent-accent`, cursor, AI-derived series). Revisit with AquaDNA (which uses purple for "modelled") before 1.0.
7. ~~**Severity scheme.**~~ **Decided: the UK three-tier scheme** shared by the Environment Agency, SEPA and Natural Resources Wales — Flood Alert (flooding possible), Flood Warning (flooding expected), Severe Flood Warning (danger to life) — plus a neutral "no longer in force" state. Other regions map their scheme onto the same three tokens (never more than three severity hues). Naming clash: always show the level's full official name with its icon, never "Alert" alone; the product name "Flood Alert" appears only in chrome (top nav, product mark), never in content. Detail in `references/tokens.md` §7.1.
8. ~~**Hazard rating bands.**~~ **Decided: Defra/EA FD2320 Table 13.1** — HR = d × (v + 0.5) + DF; < 0.75 Low (caution), 0.75–1.25 Moderate (danger for some), 1.25–2.0 Significant (danger for most), > 2.0 Extreme (danger for all); default DF 0.5 for d ≤ 0.25 m, 1.0 above. FD2321 land-use debris factors as a per-project option. Fixed colours: yellow → orange → red → deep red (purple no longer used, so Flood IQ keeps it). Owned by Flood Intelligence; colours chain to shared Experience Library ramps so AquaDNA can adopt them unchanged. Detail in `references/tokens.md` §7.2.
9. ~~**Collaborator cursors.**~~ **Decided: the coloured cursors are other users in collab mode.** Added `--collab-1…5` (orange, red, blue, green, yellow — purple left out so Flood IQ stays distinct), name tags, presence avatars, their-selection outlines and locks (`components.md` §4.4). The v9 concept shows a purple collaborator cursor; that clashes with the draft Flood IQ purple — settle together with question 6.

## Products
10. **Deferred — owner to supply.** Short brief or screens for **Flood Platform**, **Flood Alert**, **Flood Forecaster** (users, main job, desktop vs web) — current entries are assumptions.
11. ~~Is **Flood IQ standalone** a product?~~ **Decided: both.** Flood IQ is the intelligence/interpretation layer built into every product, and potentially a standalone AI chatbot. The standalone version uses the suite shell with the conversation in the canvas column; threads hand off between the two (`products.md`). Still open: whether standalone goes ahead, and its scope.
12. **Deferred — owner to supply.** **Production stacks** per product, for `platform-mapping.md`.

## Iconography
13. ~~Stroke and sizes.~~ **Decided: 16×16 is the default grid** for mono-line and colour icons. Mono 1.5px, round caps and joins; colour uses `--fi-*` tokens; other sizes (12/20/24/32) are exported from the Flood Icons tool. Follow-up in the icon repo, not this skill: its README and contributing guide still say 24×24.
14. ~~Is there one Flood IQ mark already?~~ **Decided.** Product symbols live in `assets/logos/` (Forecaster uses the Flood Cloud symbol — decided for the foreseeable future). Inside the app the agent marker is the Flood Icons `flood-ai-2` glyph, white on brand blue p2 (`--agent-mark-bg` / `--agent-mark-fg`), replacing the old ◆.

## Repo
15. ~~Repo and licence.~~ **Decided: owner Robert Donegan, MIT licence** (same as AquaDNA). `LICENSE` added.

## Contrast findings (WCAG 2 ratio, checked against the token values)
16. ~~**Light `--text-tertiary` #999999 = 2.73:1.**~~ **Done:** light tertiary text is now #666666 (light-neutral-1100). #999999 kept for icons and dividers only.
17. ~~**Light primary button 4.46:1.**~~ **Done:** light `--action-primary` is now `--blue-900` #2D52D2 (6.5:1), hover blue-1000, pressed blue-1100. Dark unchanged.
18. ~~**White on `--surface-brand`**~~ **Decided (designer decision): option B** — 12px white text is allowed on `--surface-brand` for short active-state labels, as an accepted exception below WCAG AA (3.39:1 dark / 3.90:1 light; APCA Lc 66 / 71). Scope and conformance note in `references/tokens.md` §4.5. The contrast audit keeps flagging it on purpose.
Passing: dark text primary/secondary/tertiary on #222 (15.2 / 7.9 / 6.5), dark primary button (6.6), dark danger button (4.8), white on selected #2D52D2 (6.5).
