# Iconography

One icon family across every Flood app: the **Flood Products iconography** set (Figma `oVqHgKxrKOkeWdjFvHGJ0l`, page "Design (WiP)" `1:136`; v8 set published at `robertdonegan.github.io/Flood-Icons`). Never mix in Lucide, Material, Font Awesome or another library. If an icon is missing, request it through the tool's icon-request issue template, or draw it to these rules and open a PR.

## 1. The icon tool

The **Flood Icons** tool (`robertdonegan.github.io/Flood-Icons`, repo `robertdonegan/Flood-Icons`) is the source of truth and the way to get icons into a product. It previews every icon in light and dark, adjusts stroke, and exports at **12, 16, 20, 24 and 32px** as SVG or PNG. Do not redraw or resize icons by hand; export them from the tool.

Ways to consume, best first:

| Route | Use |
| --- | --- |
| npm `flood-icons-fi` | Apps. `import { FloodIcon } from 'flood-icons-fi/react'` → `<FloodIcon name="weir" size={16} />`, or tree-shakeable per-icon components from `flood-icons-fi/react-icons`. |
| Static API | `/api/icons.json` (manifest with inline SVG, tags, tokens used), `/api/tokens.json`, `/api/sprite.svg` (`<use href="…/sprite.svg#fi-weir">`), `/icons/{style}/{id}.svg` |
| jsDelivr / raw GitHub | Pinned-by-commit SVGs for prototypes and docs |

## 2. Construction

| Property | Rule |
| --- | --- |
| Master grid | **16×16** (`viewBox="0 0 16 16"`) — the default for both mono-line and colour icons, and the size the set is drawn at. Other sizes are exported from the tool, not redrawn. (The tool's README and contributing guide still say 24×24; treat 16×16 as correct.) |
| Styles | **Mono-line** — the default for all UI. **Full colour** — for hydraulic units and modes where the colour carries meaning (water, structure, ground). |
| Mono stroke | 1.5px at 16px, round caps and joins, `currentColor`. Use live strokes (`stroke="currentColor"`, `fill="none"`) for new icons so the tool's stroke control works; many existing icons are outlined paths filled with `currentColor`, which is also fine. |
| Colour fills | Token fills only: `fill="var(--fi-water)"`. No raw hex — CI lint (`scripts/lint-icons.mjs`) blocks it, with wrong grids and non-standard strokes. |
| Active state | Filled variant where one exists (bell, bookmark, home); otherwise colour via `--icon-active` on a `--surface-brand` square. |
| Colour in UI | Mono icons inherit `currentColor`: `--icon-primary`, `--icon-secondary`, `--icon-active`, or a status token. |

### Sizes in the UI

| Size | Use |
| --- | --- |
| 12 | Inside badges and dense table cells only |
| **16** | **Default** — rows, buttons, menus, tabs, toolbars, rail (in a 24px hit area) |
| 20 | Map controls, empty-state actions, touch layouts at 1024px |
| 24 | Start page, large buttons, Flood IQ composer actions |
| 32 | Mode tiles, onboarding, product marks in menus |

Map units (calculation points) are components, not icons — see `components.md` §4.1.

### Colour tokens (`--fi-*`)

Defined in the tool's `icons/tokens.json` with a light and a dark value each, and mirrored in `assets/tokens.css` so a page that loads only this skill's tokens still themes colour icons. Change them in the icon repo first.

| Token | Light | Dark | Meaning |
| --- | --- | --- | --- |
| `--fi-ink` / `--fi-ink-soft` | #333333 / #999999 | #F3F3F3 / #B1B1B1 | Outlines, secondary lines |
| `--fi-water`, `-deep`, `-light`, `-pale` | #0A7DFF … #DEF8FF | #4FA8FB … #10288C | Water, in four depths |
| `--fi-structure`, `--fi-surface-fill` | #666666, #E6E6E6 | #D7D7D7, #666666 | Built structures, ground and fills |
| `--fi-orange`, `-orange-deep`, `--fi-yellow` | #FF6100, #CE4C00, #FEB83C | #F8A62C, #F26A00, #FFDE94 | Highlights, gates, flow emphasis |
| `--fi-green`, `--fi-red` | #27B17B, #E1455B | #3CCA90, #E1455B | Positive / negative |

## 3. Categories

**Interface (mono):** General · Arrows · Charts · Users · Alerts & feedback · Layout · Files (incl. format badges: TXT, CSV, SHP, ASC, RAS, VEC, DAT) · Toolbar GUI (select, marquee, lasso, pin, zoom, pan, measure, vertex edit…) · Input · Editor · Media · Maps & travel · Infrastructure · "Doc" (Doctor Crowder).

**Mode monoline icons** — one row per mode, used in the side rail and mode toolbars: Home · FM 1D · 1D Urban (SWMM) · FM 2D · TUFLOW · Hydrology+ · Simulation · Results · Favourites.

**Ribbon / unit glyphs (mono and colour):** River, Conduit, Boundaries, Weirs/sluices/orifices, Bridges, Storage, Connectors, Advanced, SWMM nodes, FM 2D, TUFLOW, Hydrology+, GIS editing, Simulation, Results, Modules — plus hydraulic structures: open channel, special channels (gradient, matrix flow/syphon, depth-discharge, connector), bridges, culverts (circular, irregular, box), gates (radial, sluice), pumps, spillways, weirs (broad-crested, Crump, ogee, user-defined).

**DX Skin Editor glyphs** — page `1186:1007`, for the desktop control skin.

## 4. Naming

`jbs/<group>/<name>` in Figma (e.g. `jbs/gui/cursor-select`, `jbs/fm2d/boundary-cond`). In the tool, icons live in `icons/{mono|colour}/{category}/` and are addressed by **id** (`weir`); sprite symbols are `fi-{id}`. Categories in the tool: alerts, arrows, charts, doc, editor, files, fm1d, fm2d, general, gui, home, hydro, infra, inputs, layouts, media, module, results, sim, swmm, tuflow, users, world. Add tags and synonyms in `icons/tags.json` so search finds them.

## 5. Usage

- Icon + label by default. Icon-only only in rails and toolbars, always with a tooltip (name + shortcut).
- One icon = one meaning across the suite. Do not reuse the "run" icon for "play animation".
- Status icons pair with text: success ✓, warning ⚠ triangle, error ⊗, info ⓘ.
- Flood IQ has one in-app agent marker — its product symbol (`assets/logos/flood-iq.svg`), not a Flood Icon; no other feature uses a sparkle or star for AI. Product symbols (`assets/logos/`) are logos, not icons — never mix them into the Flood Icons set (`products.md`, Product marks).
- Do not rotate, recolour per instance, or add drop shadows.
