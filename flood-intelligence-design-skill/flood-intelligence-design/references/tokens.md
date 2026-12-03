# Tokens

Exact values for Flood Intelligence. Read this before you write any CSS. Copy `assets/tokens.css` into any prototype; this file lists only what you decide with.

## 0. Where tokens come from

| Source | Owns | Figma |
| --- | --- | --- |
| Jacobs brand guidelines | `--brand-*` colours, Chronos, logo | — |
| Jacobs Experience Library | `--ui-*` 12-stop ramps, alpha ramps, type scale, spacing, radius, elevation | `a3NzpsehBOsz1AK3m28Emp` (Foundation `18:197`) |
| Flood Component Library | Moded ramps (`--blue-800`), component tokens | `YsHyI56NPyZt6pEo3YR0Y1` |
| This skill | Semantic roles, the two neutral ramps, domain tokens | — |

Except for the two neutral ramps (§4.2), the `--ui-*` and `--brand-*` primitives are **identical** to AquaDNA's. Never edit them here — change them in the Experience Library and re-export.

## 1. Architecture — four layers

| Layer | Example | A component may use it? |
| --- | --- | --- |
| 1a. Primitive | `--ui-blue-500: #55C7FF` | **Never** |
| 1b. Non-colour primitive | `--spacing-s: 8px`, `--radius-xs: 4px`, `--fs-xs: 12px` | Yes |
| 1c. Moded ramp | `--blue-800` → `#3B6DE6` light / `#55C7FF` dark | **No** — data visualisation, code highlighting and docs only. Missing a role? Add a semantic token |
| 2. Semantic | `--action-primary: var(--blue-800)` | **Yes — first choice** |

`--ui-red-700` in a badge tells the next person nothing. `--state-error` tells them it is an error; `--severity-severe` tells them it is danger to life. Those are different decisions, so they are different tokens.

## 2. Fonts

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
```

Self-host for desktop builds (the v8 prototype ships woff2 with `local()` first). Never rely on an OS install: a machine with only Medium installed renders all 400 text at 500.

| Token | Value |
| --- | --- |
| `--font-system` | IBM Plex Sans |
| `--font-data` | IBM Plex Mono |
| `--font-brand` | Jacobs Chronos → IBM Plex Sans — splash, sign-in, start page, marketing only. Headlines in Bold 700 |

### Jacobs Chronos (brand typeface)

Dalton Maag for Jacobs, v1.500. Link `assets/chronos.css` after `tokens.css`; it declares every face with `local()` first, then `assets/fonts/*.woff2|woff`.

| Family | Weights | Use |
| --- | --- | --- |
| `Jacobs Chronos` | 300 Light · 400 Regular · 700 Bold · 800 Heavy, each with italic | Start-page and sign-in headings, marketing copy |
| `Jacobs Chronos Condensed` | 400 · 700, each with italic | Tight marketing headlines, posters |
| `Jacobs Chronos Display` | 400 | **Brand artwork only.** Not declared in `chronos.css`; never used in product UI, start pages or this site. Large headlines use Jacobs Chronos Bold |

- **Licence: proprietary** (© Jacobs, all rights reserved; Dalton Maag EULA). Never commit the font files to a public repository or serve them from a public CDN. The repo git-ignores `assets/fonts/`; get the files from Jacobs brand resources and keep them local or on an internal host. Without them, `--font-brand` falls back to IBM Plex Sans, so layouts must work in both.
- Brand surfaces follow the Jacobs brand guidelines, so Bold and Heavy are allowed there. The working-UI weight rule (400/500/600, never Bold) does not change.
- Numerals: text styles default to **tabular** figures (`font-variant-numeric: proportional-nums` for running text). OpenType `ss01` alternate closed 4, `ss02` square bullets, `zero` slashed zero.
- Never use Chronos for data. Values, IDs and units stay in IBM Plex Mono even on a start page.

## 3. Type scale

| Role | Size | Line height | Weight | Family | Figma style |
| --- | --- | --- | --- | --- | --- |
| Start-page heading | 20 | 1.2 | 600 (Sans) / 700 (Chronos) | Sans or `--font-brand` | — |
| Dialog title | 16 | 1.2 | 600 | Sans | — |
| Panel title / breadcrumb current | 14 | 1 | 500 | Sans | `medium/system-14` |
| UI default — rows, tabs, buttons | 12 | 1 | 400 / 500 | Sans | `regular/system-12`, `medium/system-12` |
| Data | 12 | 1 | 400 | Mono | — |
| Caption, badge, axis tick | 10 | 1 | 400 / 500 | Sans or Mono | `regular/system-10`, `medium/system-10` |
| Wrapping text (help, Flood IQ messages) | 12–14 | 1.45 | 400 | Sans | — |

Single-line controls use line-height 1 (Figma 100%) and get their height from padding. Never go below 10px.

## 4. Colour

### 4.1 Primitive ramps (shared)

`--ui-light-neutral-100…1200`, `--ui-dark-neutral-100…1200`, `--ui-{blue,green,yellow,orange,red,purple}-100…1200`, white and black alpha ramps. Low stop = light, except dark neutral, where low stop = dark. See `assets/tokens.css`.

**Alpha naming:** `--ui-light-neutral-alpha-*` is *white* alpha for a *dark* surface; `--ui-dark-neutral-alpha-*` is *black* alpha for a *light* surface.

### 4.2 Neutral ramps and the well

Two ramps of twelve, official for Flood since 3 December 2026 (Pluto concept, Figma `1:3`). They do not overlap, and each brand neutral sits in exactly one: N1 and N2 in dark, N3 to N6 in light.

| | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 1000 | 1100 | 1200 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Dark | `161616` | `1C1C1C` | `222222` | `2D2D2D` | `333333` | `3B3B3B` | `434343` | `4B4B4B` | `545454` | `666666` | `7F7F7F` | `999999` |
| Light | `FDFDFD` | `FAFAFA` | `F7F7F7` | `F3F3F3` | `ECECEC` | `E5E5E5` | `DEDEDE` | `D7D7D7` | `CFCFCF` | `C8C8C8` | `BCBCBC` | `B1B1B1` |

- **Dark** starts at the well, `dark-neutral-100` #161616 (canvas and sunken areas, the darkest part of the UI). The shell is `dark-neutral-300` #222222. N1 #333333 is 500.
- **Light** is for surfaces, lines and disabled text. Light-theme text borrows from the dark ramp: `--text-primary` is `dark-neutral-500`.
- Stops go in 100s, twelve at most. No half stops and no `n` stops.
- **These names differ from AquaDNA and the Jacobs Experience Library**, where `dark-neutral-100` is still #333333 and the ramps have other values. Do not copy a neutral primitive between the systems by name. The Experience Library and the Figma variables still need this change.

### 4.3 Moded ramps

The Flood Component Library's interface collection has Light and Dark modes. **In dark, chromatic stops mirror: dark stop N = light stop (1300 − N).** So `--blue-800` keeps "strong fill that carries dark-on-light or light-on-dark text" in both themes.

| Token | Light | Dark |
| --- | --- | --- |
| `--blue-400` | `#8BDBFE` | `#2D52D2` |
| `--blue-600` | `#4FA8FB` | `#468AF3` |
| `--blue-800` | `#3B6DE6` | `#55C7FF` |
| `--red-800` | `#CC334F` | `#FD747B` |
| `--green-400` | `#87ECC0` | `#0A8058` |
| `--orange-100` | `#FFECD8` | `#922700` |
| `--neutral-100` | `#FDFDFD` | `#161616` |
| `--neutral-600` | `#E5E5E5` | `#3B3B3B` |

Neutrals do not mirror; they follow the light or dark neutral ramp.

### 4.4 Semantic roles

Every ramp, with contrast and colour-vision checks, is in the Flood colour generator (https://robertdonegan.github.io/chroma-colour-generator/#view=flood). Full list in `assets/tokens.css`. Surface numbering is by **elevation** (1 = most raised), matching the Figma `surface/*` variables in both themes.

| Group | Tokens | Dark | Light |
| --- | --- | --- | --- |
| Surface | `--surface-0` shell, panels, floating tools | `#222222` | `#FAFAFA` |
| | `--surface-canvas` the well: map with basemap off | `#161616` | `#F7F7F7` |
| | `--surface-sunken` the well: sunken areas | `#161616` | `#F3F3F3` |
| | `--surface-1` popover, menu, floating | `#2D2D2D` | `#FFFFFF` |
| | `--surface-2` active tab, hover row | `#333333` | `#F3F3F3` |
| | `--surface-3` input, search | `#333333` | `#F3F3F3` |
| | `--surface-4` pressed | `#4B4B4B` | `#E5E5E5` |
| | `--surface-brand` active tool / rail mode / active label (white text: accepted exception, §4.5) | `#468AF3` | `#0A7DFF` |
| | `--surface-selected` selected row, active simulation | `#2D52D2` | `#3B6DE6` |
| Text | `--text-primary / -secondary / -tertiary / -disabled / -invert` | `#FAFAFA / #E5E5E5 / #D7D7D7 / #7F7F7F / #333333` | `#333333 / #4B4B4B / #666666* / #B1B1B1 / #FAFAFA` |
| Border | `--border-primary / -secondary / -focus / -selected` | `#333333 / #434343 / #FFFFFF / #468AF3` | `#E5E5E5 / #C8C8C8 / #0A7DFF / #0A7DFF` |
| Action | `--action-primary(-hover/-pressed/-text)`, `--action-danger(...)`, `--action-disabled` | `#55C7FF` + dark text (`--blue-800`) | `#2D52D2` + light text (`--blue-900`) |
| State | `--state-success / -warning / -error / -info` + `-bg` | software states | |
| Editing | `--edit-active / -fill / -pending / -unsaved` | orange family | |
| Governance | `--status-review / -approved / -draft` | | |
| Severity | `--severity-none / -alert / -warning / -severe` + `-bg` | **flood risk only** — UK three-tier (§7.1) | |
| Agent | `--agent-accent / -accent-bg / -border / -cursor` (purple, placeholder); agent mark = Flood IQ symbol (`assets/logos/flood-iq.svg`), no token | | |
| Collaboration | `--collab-1…5`, `--collab-label-text` | other users in collab mode | |
| Map | `--map-link / -label / -label-halo / -vertex / -hover`, `--reach-1…6`; units `--map-unit-fill / -stroke / -fill-inverse / -selected-fill / -selected-stroke / -dot / -dot-selected / -tuflow` + `-border` 2px / `-border-hover` 3px / `-border-mini` 1.5px / `-radius` 1px | units: same in both themes (`components.md` §4.1) | |
| Series | `--series-observed / -modelled / -forecast / -forecast-band / -now` | | |
| Results | `--results-depth-1…5`, `-velocity-1…5`, `-hazard-*`, `-diff-1…9` | | |
| Absence | `--absence-dry / -inactive / -missing / -unstable` | | |

\* Light tertiary #666666 passes AA everywhere but drops under APCA Lc 75 on the well and on inputs; use secondary text there. #999999 is for dividers only: as an icon it was 2.73:1, so `--icon-secondary` is now #7F7F7F.

`--border-primary` is for dividers; `--border-secondary` is the edge of controls (inputs, active tab, buttons). Figma's `border/border-primary` is still #434343, so inputs and tabs bound to it must move to `border/border-secondary`.

Dark secondary and tertiary text reach APCA Lc 75 on the well, shell, inputs and `--surface-1`. They sit close to primary, so keep the hierarchy with size and placement.

Light `--surface-selected` is #3B6DE6 (blue-800), the brightest Flood blue on which white text passes WCAG AA (4.65:1) and APCA Lc 75.

The light primary button uses `--blue-900`, one stop darker than dark mode's `--blue-800`, because #3B6DE6 with light text was 4.46:1.

Theme switch: every product ships light and dark. The user chooses **System · Light · Dark** (default **System**). Set `<html data-theme="system">`, `"light"` or `"dark"`. `system` follows `prefers-color-scheme`; dark is the fallback when nothing is set. A component written with semantic names needs no theme code.

### 4.5 Accepted contrast exception — text on `--surface-brand` (Q18)

**Designer decision:** 12px Medium white text (`--text-on-brand`) is allowed on `--surface-brand` for the **active state of a small control** (active tool or mode label, active segmented option, selected chip). Measured: dark 3.39:1 / APCA Lc 66, light 3.90:1 / Lc 71 — **below WCAG 2.x AA (4.5:1) and the APCA Lc 75 target.**

- Scope: short active-state labels only (one to three words). Never body text, values, data, links or form text.
- Keep the second signal: the active item must also differ by weight (Medium) or an icon, so the state reads even if the text is hard to read.
- The contrast audit keeps reporting this pair as a fail; that is intentional, so the exception stays visible.
- Conformance note: a product that must claim WCAG 2.x AA cannot use this exception; use `--surface-selected` + `--text-on-selected` there (6.46:1 dark, 4.65:1 light).

### 4.6 Colour space — OKLCH first

Specify, generate and reason about colour in **OKLCH** (perceptual lightness L, chroma C, hue H). Ship sRGB.

- **Primitives** stay owned by the Jacobs Experience Library. Express them as `oklch()` at enough precision to round-trip to the identical hex; never retune them here — propose ramp fixes upstream.
- **Brand-set colours are not retuned here.** Current palette values (including reach, collaborator, severity and data-viz hues) are set by brand; OKLCH is used to *measure and report* them. Revised light-neutral and dark-neutral ramps will be supplied by the design owner — until then the audit findings are reported, not acted on.
- **New Flood-owned colour** (future data-viz ramps, roles that don't exist yet) is generated in OKLCH: even L steps within a ramp, controlled C, fixed H per family. The moded-ramp mirror (dark N = light 1300 − N) is a lightness rule.
- **Derived states** (tints, hover/pressed washes, selection fills) use `color-mix(in oklch, …)`, never `in srgb`, so tints stay even and don't grey out.
- **Gamut:** UI colour stays inside sRGB. Wide-gamut (Display P3) is allowed only for optional data-viz extras, always with an sRGB fallback.
- **Fallbacks:** a custom property holding an unsupported value does not fall back to an earlier declaration, so hex fallbacks go in `@supports not (color: oklch(0 0 0)) { … }`, not as a second line.
- **Checks:** contrast is still APCA (lead) + WCAG 2 (subset), computed from final sRGB. Categorical sets must also be separable: OKLab ΔE ≥ 0.15 between any two members (0.08–0.15 needs a second cue; < 0.08 fails). The design system site shows L/C/H for every token, an L sparkline and evenness score per ramp, and a ΔE table per categorical set.
- **Delivery:** Figma variables and desktop themes receive sRGB hex generated from the same values.

## 5. Space, radius, size

```css
--spacing-xxs: 2px;  --spacing-xs: 4px;  --spacing-s: 8px;   --spacing-m: 12px;
--spacing-l: 16px;   --spacing-xl: 24px; --spacing-xxl: 32px;

--radius-xxs: 2px;   /* rows, checkboxes, selection outlines, map units; small floating */
--radius-xs:  4px;   /* buttons, inputs, tabs; dialogs and modals */
--radius-s:   8px;   /* large floating objects */
--radius-m:   12px;  /* Flood IQ message bubbles */
--radius-l:   16px;  /* start-page cards */
--radius-xl:  20px;  /* large media and preview tiles */
--radius-xxl: 24px;  /* splash / sign-in panels */
--radius-xxxl: 28px; /* reserved */
--radius-4xl: 32px;  /* hero / marketing surfaces only */
--radius-round: 999px; /* pills, map controls, switches, avatars, circular buttons */
```

The scale runs 2, then 4 to 32 in 4px steps. **Radius grows with the size of the surface.** Working chrome (rows, controls, toolbars, popovers, dialogs) stays at 2–8. Larger surfaces (start-page cards, media tiles) use 12–20. 24–32 is for splash, sign-in and marketing surfaces, never inside the working app.

### Floating containers

Anything that is not docked to the shell (it floats over the canvas or the page) rounds its **outside corners** by size, using a component token:

| Token | Value | Size | Examples |
| --- | --- | --- | --- |
| `--radius-float-s` | 2px | Small | Tooltip, toast, GIS tool rail, context toolbar, legend, scale bar, menu, picker, popover |
| `--radius-float-m` | 4px | Medium | Dialog, modal, floating form, confirm box |
| `--radius-float-l` | 8px | Large | Full-screen Flood IQ, side sheet, detached panel, large map overlay |

- **Concentric rule:** an element inside a floating container never has a larger radius than the container. Tool buttons in a 2px toolbar are 2px; a button in a 4px dialog keeps 4px. If padding is wide (≥ 12px), the inner radius may stay at its own default.
- Map controls and pills stay `--radius-round`; they are shapes, not containers.
- Docked zones (panels, rails, top nav, footer) have square outer corners.

Shell sizes: top nav 48, rail 48, panels 240 (180–520), footer 32, row 28, dense row/input 24, button 24 (small) / 32 (regular) / 40 (large).

## 6. Elevation and motion

| Token | Use |
| --- | --- |
| `--shadow-float` | Anything floating over the map: tool rail, context toolbar, map controls, legend, popover. |
| `--shadow-overlay` | Modal dialogs, full-screen Flood IQ. |

Docked panels, tables, inputs, cards: no shadow.

```css
--motion-fast: 120ms;  /* hover, press, tooltip */
--motion-base: 200ms;  /* popover, panel section expand */
--motion-slow: 320ms;  /* panel open/close, layout-mode change */
--motion-ease: cubic-bezier(0.2, 0, 0, 1);
```

Respect `prefers-reduced-motion`: drop to opacity changes only. The results animator is data, not UI motion — it ignores this rule but must have a pause control.

## 7. Data visualisation

Select a ramp by data type, never by preference. All chain to Experience Library ramps.

| Data | Token family | Note |
| --- | --- | --- |
| Depth | `--results-depth-1…5` (seqBlue5) | 9-step `--dataviz-seqBlue9-*` only if a value must be read from colour |
| Velocity | `--results-velocity-1…5` (seqPurple5) | Pair with flow arrows |
| Hazard rating | `--results-hazard-low / -moderate / -significant / -extreme` | FD2320 Table 13.1 bands (§7.2) |
| Difference (B − A) | `--results-diff-1…9` (divBlueRed) | Blue = drier, red = wetter, midpoint transparent |
| Reaches, gauges, catchments | `--reach-1…6` | Max 6; beyond 6, repeat hues with a dash pattern |
| Flood severity | `--severity-*` | Reserved; never decorative |
| Pass / fail bands | `--dataviz-rag3/5/7/9-*` | Ramp size = number of bands |

Rules: never mix families in one chart; midpoint of a diverging ramp stays on the baseline; colour is never the only signal; check adjacent categorical pairs for contrast on both themes.

### 7.1 Flood warning severity (Flood Alert, Forecaster, Platform)

UK three-tier scheme — the same names are used by the Environment Agency (England), SEPA (Scotland) and Natural Resources Wales.

| Token | Level | Meaning | Icon |
| --- | --- | --- | --- |
| `--severity-alert` | **Flood Alert** | Flooding is possible — be prepared | bell |
| `--severity-warning` | **Flood Warning** | Flooding is expected — immediate action required | warning |
| `--severity-severe` | **Severe Flood Warning** | Severe flooding — danger to life | warning, filled |
| `--severity-none` | No longer in force / none | Neutral, never green | check |

- Always the full official name with its icon; never "Alert" or "Warning" alone (the product is also called Flood Alert).
- Other regions or clients map their own levels onto these three tokens in configuration; never add a fourth severity hue.
- Lead times differ by agency (e.g. SEPA aims for 3–6 h ahead for Flood Alerts). Show the issuing body and issue time, never a generic one.

### 7.2 Hazard to people (results)

Defra/Environment Agency **FD2320 Table 13.1** (the version the EA/HR Wallingford 2008 supplementary note recommends for development planning and control). Formula from FD2321 and FD2320:

```
HR = d × (v + 0.5) + DF     d = depth (m), v = velocity (m/s), DF = debris factor
```

| Token | Class | HR | Hazard to people |
| --- | --- | --- | --- |
| `--results-hazard-low` | Low | < 0.75 | Caution — shallow flowing or deep standing water |
| `--results-hazard-moderate` | Moderate | 0.75 – 1.25 | Danger for some — includes children, the elderly and the infirm |
| `--results-hazard-significant` | Significant | 1.25 – 2.0 | Danger for most — includes the general public |
| `--results-hazard-extreme` | Extreme | > 2.0 | Danger for all — includes the emergency services |

- **Debris factor (default, FD2320):** 0.5 for d ≤ 0.25 m, 1.0 for d > 0.25 m.
- **Debris factor (project option, FD2321 Table 3.1):** by depth and land use — 0–0.25 m: 0 / 0 / 0; 0.25–0.75 m: 0 / 0.5 / 1; d > 0.75 m or v > 2 m/s: 0.5 / 1 / 1 (pasture-arable / woodland / urban). FD2321 sets "danger for all" at > 2.5; if a project uses FD2321, say so in the legend.
- The legend always names the method (`FD2320 · DF default`) and shows HR bands in Mono.
- Hazard is results data: never use these tokens for warnings (`--severity-*`) or UI state.
- Shared with AquaDNA by lineage: the tokens chain to Experience Library primitives, so AquaDNA can use the same four tokens if it ever shows flood hazard.

