---
name: flood-intelligence-design
description: This skill should be used when the user says "Flood Intelligence", "Flood Modeller", "Flood Platform", "Flood Alert", "Flood Forecaster", "Flood IQ", "FM v9", or "/flood-intelligence-design", or asks for UI work on flood models, networks, reaches, units, meshes, simulations, results, forecasts, gauges, alerts, the GIS canvas, the model tree, or the Flood IQ agent. Use it for React prototypes, plain HTML/CSS, and Figma work in the Flood files. Do NOT trigger for AquaDNA (use aquadna-design) or for generic UI with no Flood Intelligence context.
version: 0.2.0-draft
allowed-tools: Read, Write, Edit, Glob, Grep
---

# Flood Intelligence UI/UX Design System

A senior product designer's toolkit for the Flood Intelligence suite: **Flood Modeller**, **Flood Platform**, **Flood Alert**, **Flood Forecaster** and **Flood IQ**. The users are flood modellers, hydraulic engineers, forecasters and incident duty officers. They build models of rivers and catchments, run them, watch the water rise in real time, and make decisions that people's homes depend on. The interface is a workbench and an instrument: the map and the water are the work, and everything else steps back.

**Lineage.** This skill is a derivative, not a fork. Each layer inherits from the one above and may only narrow it:

```
Jacobs brand guidelines            brand colours, Chronos, logo, voice
 └─ Jacobs Experience Library      UI primitives: neutral + chromatic ramps, type scale, spacing, radius, elevation
     ├─ AquaDNA                    (sibling — regulated water utilities)
     └─ Flood Intelligence         THIS SKILL — patterns shared by every Flood app
         ├─ Flood Modeller         desktop workbench (v8 → v9)
         ├─ Flood Platform
         ├─ Flood Alert
         ├─ Flood Forecaster
         └─ Flood IQ               AI layer: embedded in every app, and standalone
```

If a rule here conflicts with the Jacobs brand or the Experience Library, the parent wins — flag it rather than diverge. If a product needs something this skill does not cover, design it as a **shared pattern first** and add it here, so the next app inherits it. Product-only exceptions live in `references/products.md`.

**Before you start any design work, declare four things:** the product, the target platform (`references/platform-mapping.md`), the theme you are designing in first (dark-first, but every product ships **light and dark**, chosen by the user or following the system), and the fonts (IBM Plex Sans for UI, IBM Plex Mono for data). Never assume tokens or fonts are loaded. Emit the token block or link `assets/tokens.css`.

---

## 1. DESIGN PHILOSOPHY

- **The water is the hero.** The map, the network, the hydrograph and the results carry the colour. The chrome is quiet, neutral and dark so the data reads. If chrome competes with the water, the chrome is wrong.
- **The art of water movement.** Beauty comes from real hydraulic data drawn well — a depth grid, a flow line, a long section, a forecast fan. Never from decoration. No gradients, glows or illustrations in the chrome.
- **One suite, one grammar.** A user who knows one Flood app can find their way in another. Same shell zones, same map controls, same footer, same Flood IQ panel, same icons, same states. Products differ in content, not in grammar.
- **State is always explicit.** At a glance: what is active, selected, being edited, unsaved, running, live, forecast, alerting, reviewed.
- **Every number has a unit, a time and a provenance.** Observed, modelled, forecast or AI-derived. These four never look the same.
- **Flood IQ proposes, the person disposes.** Every agent action is visible, attributed, previewable and reversible. The agent never silently changes a model, a forecast or an alert.
- **Expert density, calm hierarchy.** Long sessions, big networks, live incidents. Make density possible and keyboard paths fast, but keep the primary answer obvious.
- **Tokens are the only colour.** No hex in a component. No `--ui-*` or `--brand-*` primitive either. Use a semantic token. Moded ramps (`--blue-800` …) are only for data visualisation, code highlighting and documentation — never in a component; if no semantic token fits, add one to the semantic layer.

---

## 2. CRAFT RULES — HOW TO COMPOSE

### 2.1 The suite shell

Every Flood app uses the same zone grammar: **top navigation, side rail, left panel, canvas with floating tools, right panel, footer**. Products switch zones on or off and fill them differently; they never invent a new frame. Read `references/layout.md` before you place anything, and `references/products.md` for what each product puts in each zone.

A **layout mode** may rearrange panels to suit a workflow (for example Flood Modeller's 2D Flex). A mode changes which panels are open and what they hold. It never changes the grammar.

### 2.2 Three layers of importance

| Layer | What | How |
| --- | --- | --- |
| **Primary** | The water on the canvas, or the one answer a panel exists to give (a run status, a forecast peak, an active alert count). | Canvas: full colour. Panel: `--fs-s`, Medium, top of the panel. |
| **Secondary** | Structure and evidence: model tree, network table, gauge list, properties, chart. | `--fs-xs`, Regular. Grouped tight. |
| **Tertiary** | Provenance and system data: paths, coordinates, timestamps, IDs, data source, licence, credits. | `--fs-xxs`–`--fs-xs`, `--text-tertiary`. Edges and the footer. |

**The test:** blur the screenshot. The brightest, most saturated area must be the water. If a panel or a button is brighter, demote it.

### 2.3 Type discipline

- **2 families** — IBM Plex Sans for language, IBM Plex Mono for data. **Jacobs Chronos** (`--font-brand`, faces in `assets/chronos.css`) only on splash, sign-in, start pages and marketing — never in working UI, never for data. It is proprietary: never commit or publicly host the font files; layouts must also work with the IBM Plex Sans fallback. See `references/tokens.md` §2.
- **4 sizes per screen** from 10, 12, 14, 16 (20 only on a start page). **12px is the default UI size.**
- **3 weights** — Regular 400, Medium 500, SemiBold 600. Medium is the workhorse: labels, tabs, buttons, the current item. SemiBold for dialog titles and section headings. Never Bold.

**Mono rule:** if a user can compare, copy, sort or cite the value, set it in Mono — unit labels (`M016`), gauge IDs, chainage, levels, flows, coordinates, timestamps, lead times. Names and prose stay in Sans.

| Decision | Size | Weight | Colour |
| --- | --- | --- | --- |
| Panel title vs row | Yes | Yes | No |
| Label vs value | No | No | Yes |
| Active vs inactive tab | No | Yes | Yes + surface |
| Selected vs unselected row | No | No | Surface only |
| Normal vs alarm value | No | No | Yes + icon |

### 2.4 Spacing as meaning

```
Tight  (2-4px)    = "one fact"      icon + label, value + unit, badge padding
Medium (8-12px)   = "same group"    rows in a tree, fields in a form, tools in a rail
Wide   (16-24px)  = "new group"     panel sections, dialog blocks
Vast   (32px)     = "new context"   empty states, start pages
```

Rows are 28px. Inputs, small buttons and section headers are 24px. Regular buttons are 32px. A tool rail is 32px wide with 24px buttons.

### 2.5 Container strategy (prefer the top)

1. Space alone.
2. A 1px `--border-primary` divider — between docked panels and the canvas, between panel sections.
3. A surface step — `--surface-2` active tab, `--surface-3` input, each with a 1px `--border-secondary` edge. The canvas is the well (`--surface-canvas`), darker than the shell.
4. A floating surface over the map — `--surface-0` or `--surface-1`, `--shadow-float`, and a corner radius that grows with its size: `--radius-float-s` 2px (tooltips, tool rails, context toolbars, legends, menus, popovers), `--radius-float-m` 4px (dialogs, modals), `--radius-float-l` 8px (large floating objects). Inner corners never exceed the container's (`references/tokens.md` §5).
5. A scrim and an overlay — modal dialogs only.

Docked panels never get a shadow. Anything that floats over the map always does, because the map is a busy, unknown background.

### 2.6 Colour as meaning

**Colour space:** think, generate and mix in **OKLCH**; ship sRGB. Even lightness steps, `color-mix(in oklch, …)` for derived states, categorical sets separated by OKLab ΔE ≥ 0.15. See `references/tokens.md` §4.6.

```
Neutral ramp     -> shell, text hierarchy, borders, inputs, disabled
Blue             -> selection, focus, active tool, primary action, active simulation
Orange           -> editing: selected unit on the map, live edit, drawing, unsaved;
                    also the PEER REVIEW status
Red              -> error, failed run, instability, destructive action
Yellow           -> warning, check required
Green            -> success, run complete, approved, valid, data live
Purple (draft)   -> Flood IQ: the agent, its cursor, anything AI-derived
Warning levels   -> flood alert/warning severity (Flood Alert, Forecaster, Platform)
Collab hues      -> other users in collab mode: cursor, name tag, their selection
Reach hues       -> identity of reaches, gauges or catchments (categorical)
Data ramps       -> results and forecasts: depth, velocity, hazard, difference
```

- **Blue means "selected", orange means "being edited".** Never swap them.
- **Severity colours are reserved.** The flood-warning ramp means flood risk to people. Never use it for a software state (a failed upload is `--state-error`, not a severe warning).
- Colour the value, icon or ring — not the whole row, except the one selected row.
- Never use colour alone. Add an icon, a label, a dash pattern or a shape.
- One red on a screen means "act now".
- Data ramps are data. Do not reuse them for UI state.
- Check contrast in dark **and** light.

### 2.7 Time and provenance

Flood data is a time series with a source. Every app uses the same four treatments:

| Provenance | Line | Point | Label |
| --- | --- | --- | --- |
| **Observed** (gauge, telemetry) | Solid, neutral-high | Filled | Source + last reading time |
| **Modelled** (simulation result) | Solid, data colour | — | Simulation name |
| **Forecast** | Dashed after "now", with uncertainty band | — | Issue time + lead time |
| **AI-derived** (Flood IQ) | Dotted, `--agent-accent` | Hollow | Agent mark |

A vertical **now** line separates past from future on any time axis that crosses the present. Timestamps show the time zone once per view.

### 2.8 Typed absence

An empty value has a type. Never a blank.

| Type | Meaning | Map | Table / chart |
| --- | --- | --- | --- |
| **Dry / zero** | Computed or observed, value is zero. Valid. | No fill — basemap shows through. | `0.000`, Mono, `--text-tertiary` |
| **Inactive** | Not simulated / not monitored here. | `--absence-inactive` hatch | En dash; tooltip says why |
| **Missing** | Expected but not received (input gap, telemetry outage). | `--absence-missing` outline | `NO DATA` + last good value and time |
| **Unstable / failed** | Solver diverged, or a reading failed QA. | `--absence-unstable` outline + icon | Struck-through value + icon. Never plotted as real. |

"Why is this empty?" must be answerable in one hover. Never interpolate across a gap.

### 2.9 Defensible changes

Any change to a model, a simulation, a forecast configuration, an alert threshold or a review state shows: what changed (before → after, Mono); who — a person or **Flood IQ** — and when; and an undo from the same view. Live edit shows an orange `LIVE EDIT` state for as long as it lasts. Issuing or withdrawing an alert always needs a confirm step with the consequence written out.

### 2.10 Flood IQ — shared agent rules

Flood IQ appears in every app in the same place (the right panel, `Flood IQ` tab) and can expand to full screen. The rules do not change by product:

- One colour (`--agent-accent`), one marker, one cursor style. Nothing else uses them. The marker is the agent mark — the Flood IQ product symbol (`assets/logos/flood-iq.svg`), used as supplied — 12–16px beside agent messages, attributions, cursor tags and AI-derived values. The same symbol is Flood IQ's product mark (`references/products.md`).
- The agent's cursor and highlights appear on the canvas so the person can **follow** it.
- Every proposed change renders as a **preview** (dashed, `--agent-border`) with Accept / Reject. Accepted changes become ordinary state, with "by Flood IQ" in the history.
- Reasoning on demand, collapsed by default. Credit cost shown **before** an expensive action.
- Permissions visible in the panel header: what the agent may read, what it may change, which MCP tools and agents are connected.

### 2.11 Data visualisation

- Select a ramp by data type: `references/tokens.md`, Section 7.
- Axis values, tooltips, legends: Mono. Always the unit: m, mAOD, m³/s, m/s, mm/h.
- Thresholds (bank level, design level, alert/warning trigger levels) are labelled dashed reference lines.
- Map legends sit bottom-left above the scale bar, on a floating surface.

### 2.12 Icons

One icon family across the suite: **Flood Icons** (`robertdonegan.github.io/Flood-Icons`; npm `flood-icons-fi`). Drawn on a **16×16 grid** — mono-line 1.5px for UI, full colour with `--fi-*` token fills for hydraulic units and modes. 16px is the default; export other sizes (12, 20, 24, 32) from the tool, never by hand. Never mix in another icon library. Read `references/iconography.md`.

---

## 3. ANTI-PATTERNS — NEVER DO

- No hex, rgb or named colour in a component. No `--ui-*` or `--brand-*` in a component.
- No shadow on a docked panel, table or input.
- No radius above 8px on working chrome (rows, controls, toolbars, popovers, dialogs). Floating containers follow the float scale (2 → 4 → 8 by size); an inner element is never rounder than its container. 12–20px only for the larger surfaces listed in `references/tokens.md` §5; 24–32px only outside the working app. Pills/circles for status, toggles, map controls.
- No pure black surface and no pure white body text on dark.
- No orange for selection, no blue for editing, no severity colour for a software state.
- No colour as the only signal.
- No AI change applied without a preview, an attribution and an undo.
- No interpolation across a gap. No dry cell drawn as grey. No forecast drawn solid.
- No gradient, glow, glassmorphism, illustration or emoji in the chrome.
- No toast for an error, a failed run, an alert or a model change. A toast is fine for "Saved" or "Copied".
- No modal inside a modal.
- No spring, bounce or parallax. Ease-out 120–200 ms; 320 ms for a layout-mode change.
- No product-specific shell, icon set or component when a shared one exists.

---

## 4. WORKFLOW

1. **Declare product, platform and theme** — `references/products.md`, `references/platform-mapping.md`. Default: React prototype, designed dark-first, delivered in both themes.
2. **Declare fonts and tokens** — link or emit `assets/tokens.css`.
3. **Place it in the shell** — `references/layout.md`. Name the zone(s).
4. **Name the primary layer** — "This view lets the ___ ___".
5. **Name the states** — selected, editing, unsaved, running, live, error, empty, agent-proposed. Design each one.
6. **Compose** — Sections 2.1–2.12.
7. **Get exact values** — `references/tokens.md`.
8. **Build the parts** — `references/components.md`. Reuse a Flood Component Library component where one exists, by its Figma name.
9. **Check** — the checklist at the end of `references/components.md`, in both themes.

---

## 5. REFERENCE FILES

- **`references/products.md`** — each product: users, primary job, zone contents, product-only exceptions.
- **`references/layout.md`** — the suite shell: zones, sizes, floating tools, footer, layout modes, Figma node IDs.
- **`references/tokens.md`** — lineage of tokens, fonts, type scale, primitives, moded ramps, the neutral ramps, semantic roles, space, radius, elevation, motion, data ramps.
- **`references/components.md`** — Flood Component Library parts, map units and reaches, panels, tables, dialogs, results, time series, Flood IQ panel, absence states, checklist.
- **`references/iconography.md`** — the Flood Products icon set: grid, stroke, states, categories, naming.
- **`references/platform-mapping.md`** — React prototype, plain HTML/CSS, Figma, production handoff.
- **`assets/tokens.css`** — the complete token file.
- **`assets/logos/`** — Jacobs product symbols (Modeller, Platform, Alert, Forecaster — the Flood Cloud symbol — and Flood IQ). Usage in `references/products.md`.
- **`assets/chronos.css`** — `@font-face` for Jacobs Chronos (brand surfaces only). Font files go in `assets/fonts/` (git-ignored, proprietary).
