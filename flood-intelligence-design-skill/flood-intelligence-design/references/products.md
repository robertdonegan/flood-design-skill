# Products

Every product uses the suite shell (`layout.md`), the shared tokens, components, icons and the Flood IQ panel. This file records only what is **different**: who uses it, the one job it does, and what goes in each zone. If you find yourself writing a rule here that another product could use, move it into `SKILL.md` or `components.md` instead.

> **Status.** Flood Modeller is grounded in the v8 prototype and v9 Figma concepts. Entries marked **DRAFT** are placeholders until product references are shared — confirm before relying on them.

## Product marks

Each product has a Jacobs product symbol: a 36×36 square in brand blue (`--brand-blue-p2` #0A7DFF) with a white motif. Files are in `assets/logos/`. Use them as supplied, via `<img>` or inline SVG. Do not recolour, redraw, crop, add effects or swap them for Flood Icons.

| Product | File | Motif |
| --- | --- | --- |
| Flood Modeller | `flood-modeller.svg` | Wave band |
| Flood Platform | `flood-platform.svg` | Linked nodes |
| Flood Alert | `flood-alert.svg` | Rising surge |
| Flood Forecaster | `flood-forecaster.svg` | Cloud swirl — the *Flood Cloud* symbol, adopted as Forecaster's mark for the foreseeable future |
| Flood IQ | `flood-iq.svg` | Eye / droplet |

- **Where:** top-nav product mark (24px), app switcher and product menus (32px), splash / sign-in / start page (48px+), marketing.
- **Not:** inside the working UI as an icon, a button, a status or a map symbol. Inside the app, Flood IQ's *agent* marker is the agent mark (Flood Icons `flood-ai-2`, `--agent-mark-fg` on a `--agent-mark-bg` square), next to its messages, cursor and attributions. The product symbol identifies the product; the agent mark identifies the agent's actions.
- Minimum 16px. The symbol is its own square; it needs no extra container. Keep 25% of its size as clear space.
- The symbol is blue in both themes. Check its edges on `--surface-0` in dark and light.

---

## Flood Modeller

**Users:** flood modellers, hydraulic engineers, reviewers.
**Job:** build, run, interrogate and sign off 1D, 2D and 1D-2D hydraulic models.
**Form:** desktop workbench (v8 → v9). Designed dark-first from v9; ships light and dark like every product. Prototype: React + Vite.

| Zone | Contents |
| --- | --- |
| Top nav | Logo · org (`ENTERPRISE` pill) › project › **scenario** + review pill (`PEER REVIEW`). Or: one tab per open model, with unsaved dot. Global search "Search tools or locations". App/user avatar. |
| Side rail | Mode icons: Home, FM 1D, 1D Urban (SWMM), FM 2D, TUFLOW, Hydrology+, Simulation, Results, then Library, Charts, Settings. Bottom: help / changelog. |
| Left panel | Tabs **Model · Layers · …**. Search model. **Simulation** section: `.bat`/`.ief` files, one marked `Active` with a switch. **Components** tree: FM 1D model, FM 2D model, boundaries/events, initial conditions, shapefile groups, each with a visibility checkbox. |
| Canvas | GIS map with the network (units, reaches) or 2D mesh. Floating tool rail top-left. Context toolbar top-centre in edit modes. Map controls top-right. |
| Right panel | Tabs **Network · Inventory · Flood IQ**. Network: search, table grouped by reach (Label · Unit · Sub unit), then **Network initial conditions** (Label · Y · Flow). |
| Footer | Scale bar · `X: Y:` (Mono) · what3words · mouse hints (Select / Zoom / Options) · attribution. Results: global animator. |

Layout modes: **1D** (default), **1D Interactions**, **2D Flex** (diff tools, iMesh sculpting, interrogation, 2D results, animation player — panels rearrange to the workflow).

Product-only components: Calculation Point family, unit picker ("Search 1D units…"), long section, transect popup, weir/structure dialogs, global animator, ribbon (legacy, being replaced by rail + context toolbar).

**v8 → v9 deltas to respect:** dark shell; ribbon replaced by side rail + floating context toolbar; model tabs in the top nav; Flood IQ tab added to the right panel; v8 component names (`fm-v8.0-*`) kept and re-themed, not redrawn. IBM Plex Mono for data (v8 was Sans-only): unit labels, coordinates in the footer, table values, chainage.

---

## Flood IQ

**Users:** everyone in the suite.
**Job:** an interpretation layer — ask it to do something, watch it work, accept or reject what it proposes.
**Form:** two, sharing one set of components and rules (`components.md` §6):

1. **Embedded — the intelligence/interpretation layer (primary).** Built into every product as the last tab of the right panel, expandable to full screen. It works on what is open: the model, the forecast, the alert area. Its cursor, highlights and proposed changes appear on that product's canvas.
2. **Standalone — AI chatbot (potential).** Flood IQ as its own app, for questions that are not tied to one open model: across projects, data, guidance and past runs. It uses the suite shell, so it still feels like a Flood app:

| Zone | Standalone contents |
| --- | --- |
| Top nav | Product mark · current conversation title · presence · search · avatar (theme, credits, permissions) |
| Side rail | Same suite rail; Flood IQ mode active. Other icons open the products. |
| Left panel | Conversations (search, pinned, recent), each tagged with its scope (project, model, area) |
| Canvas | The conversation, centred, max 720px wide, composer docked at the bottom. Messages use the same bubbles, reasoning, cost and proposed-change cards as the embedded panel. |
| Right panel | Context and outputs: attached models/data, sources, generated charts and map previews, connected MCP tools and agents |
| Footer | Credits / usage and model status. No coordinates unless a map preview is open. |

A conversation can **hand off** both ways: "Open in Flood Modeller" opens the model with that conversation in the embedded panel; "Continue in Flood IQ" from a product opens the same thread standalone. The thread, its permissions and its history carry over.

Panel capabilities (from v9 concept): ask it to do something · observe the conversation · multiple conversations · credits and usage · reasoning / thinking · follow the agent on the canvas · add MCP tools and agents · full screen · settings · permissions. See `components.md` §6.

---

## Flood Platform — DRAFT

**Assumed users:** project teams, managers, clients.
**Assumed job:** the hub — projects, models, runs, data and sharing across the suite.
**Assumed form:** web app. Shell with top nav + side rail; left panel = project/data browser; canvas = map overview or list/table view; right panel = details + Flood IQ.

---

## Flood Alert — DRAFT

**Assumed users:** incident and duty officers, responders.
**Assumed job:** know where flooding is expected now, and issue or act on alerts.
**Assumed form:** web app, often on a wall display or tablet. Map-first. Left panel = active alerts by severity; right panel = selected area/gauge detail + Flood IQ; footer = live clock and data freshness.

Product rules: severity tokens (`--severity-*`) drive the map and list; live data shows a freshness indicator; issuing/withdrawing needs a confirm with consequence. Must also be legible at 1024px, and checked in light theme for bright control rooms.

---

## Flood Forecaster — DRAFT

**Assumed users:** forecasters, hydrologists.
**Assumed job:** run and review forecasts, compare to observed, decide whether thresholds will be crossed.
**Assumed form:** web or desktop. Map + gauge network on the canvas; hydrograph panel with observed / forecast / uncertainty band and a **now** line; forecast run selector (issue time) in the top nav.
**Mark:** `assets/logos/flood-forecaster.svg` is the Flood Cloud symbol, Forecaster's mark for the foreseeable future. If that changes, replace the file; every reference follows.
