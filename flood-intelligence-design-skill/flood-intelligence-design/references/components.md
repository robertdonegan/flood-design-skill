# Components

Shared parts for every Flood app. The source of truth is the **Flood Component Library** (Figma `YsHyI56NPyZt6pEo3YR0Y1`). Use a library component by its Figma name before you build anything new. Code examples are React with inline semantic tokens (the v8/v9 prototype style); see `platform-mapping.md` for other targets.

Contents: 1. Library index · 2. Controls · 3. Panels and data display · 4. Map · 5. Time series and results · 6. Flood IQ · 7. Feedback, absence, empty, error · 8. Checklist

---

## 1. Flood Component Library — index

| Atom | Page node | Notes |
| --- | --- | --- |
| Avatar | `4420:13899` | 24px round; agent avatar uses `--agent-accent` |
| Badge | `2076:8078` | Pill, `--fs-xxs` Medium uppercase for status (`ACTIVE`, `PEER REVIEW`, `ENTERPRISE`) |
| Breadcrumb | `4418:124334` | Top nav context |
| Button | `340:66412` | `Flood{Primary,Secondary,Ghost,Danger}Button` + `12px` variants, `FloodUnstyledLink` |
| Calculation Point | `4471:9022` | Map units — see §4 |
| Checkbox | `4418:128159` | 12px box, `--radius-xxs` |
| Cursor | `4471:10116` | Pointer, crosshair, agent and collaborator cursors |
| Input Field | `2059:11` | 24px |
| Map Scale | `4420:6954` | Metric over imperial |
| Notification | `3821:1448` | Inline banner + toast (toast for confirmations only) |
| Progress Indicator | `2209:7310` | Run progress, loading |
| Radio | `4420:477` | |
| Scrollbar | `4420:10992` | 8px, thumb hidden until the region is hovered |
| Separator | `2077:8179` | 1px `--border-primary` |
| Switch | `4418:119907` | Used for "Active" simulation |
| Tabs | `429:62605` | Segmented (panel) and document (top nav) |
| Tooltip | `4418:123757` | `--surface-1-invert` bg, `--text-invert`, `--radius-float-s` (2px), 10–12px, shortcut in Mono |

Legacy names (`fm-v8.0-primary-button`, `fm-v8.0-panel-search`, `fm-v8.0-project-section`) map to the `Flood*` components; keep the old name in code comments when re-theming v8 parts.

---

## 2. Controls

### 2.1 Buttons

| Variant | Use | Default | Text |
| --- | --- | --- | --- |
| **Primary** | The one main action in a view or dialog | `--action-primary` fill | `--action-primary-text` |
| **Secondary** | Alternatives, Cancel | Transparent, 1px `--border-secondary` | `--text-primary` |
| **Ghost** | Tertiary actions in dense rows and toolbars | Transparent, no border | `--text-primary` |
| **Danger** | Delete, discard results, revert, withdraw alert | `--action-danger` fill | `--action-danger-text` |
| **Utility** (v8) | Small toolbar toggles | Ghost with an icon | |
| **Link** | Inline navigation | Underlined | `--text-link` |

States: Default · Hover (`-hover` fill, or `--surface-hover` for secondary/ghost) · **Focused** (2px `--border-focus` ring, 2px offset) · Pressed (`-pressed`, or `--surface-pressed`) · Disabled (`--action-disabled`, `--text-disabled`, no pointer).

Sizes: **Small 24px** (`*12px` variants, `--fs-xs`, 8px side padding) · **Regular 32px** (`--fs-xs` Medium, 12px padding) · **Large 40px** (dialogs, start page). Icon 16px, 4px gap. Icon-only buttons are square; circular buttons use `--radius-round`. Also: split button (action + chevron), button group (shared 1px border, no gaps), full width (dialogs on narrow screens). Radius `--radius-xs`.

One primary per view. In a dialog footer: secondary left, primary right.

### 2.2 Inputs

- 24px high, `--surface-3`, 1px `--border-secondary` at rest, 1px `--border-focus` on focus, `--radius-xs`.
- Visible label above or left. No placeholder-only fields (search is the exception, with a search icon).
- Units in a suffix inside the field (`m³/s`), not in the placeholder. Measured values and IDs in Mono, right-aligned.
- Validate on blur. Error message below in `--state-error` with an icon; stays until fixed.

### 2.3 Tabs

**Panel tabs:** segmented, 24px, active `--surface-2` + 1px `--border-secondary` + Medium. **Document tabs** (top nav): label + `×`, active tab on `--surface-0` joined to the canvas, unsaved dot `--edit-unsaved`.

### 2.4 Switch, checkbox, radio

Switch 24×12 for on/off state that takes effect immediately (Active simulation, layer visibility in compact lists). Checkbox for selection and visibility in trees. Never use a switch inside a form that has a Save button.

### 2.5 Menus and pickers

`--surface-1`, `--radius-float-s` (2px), `--shadow-float`, 4px padding, 28px rows, 16px icon + label + optional shortcut (Mono, `--text-tertiary`). A picker adds a search field at the top and a type caption under each name (e.g. **River Section** / *River*). Escape closes and returns focus.

### 2.6 Dialogs

One bounded task. `--surface-1`, `--radius-float-m` (4px), `--shadow-overlay`, scrim `--surface-scrim`. 24px padding, 16px title SemiBold, 16px between blocks. Footer right-aligned. Destructive confirm (v8 `ConfirmModal`): title states the action, body states the consequence, danger button labelled with the verb ("Revert to start"), not "OK". Never a modal inside a modal.

---

## 3. Panels and data display

### 3.1 Section

Header 24px: title `--fs-xs` Medium `--text-secondary`, actions right (`+`, sort, filter, ⋯). Content follows with 4px gap. Collapsible sections show a chevron left of the title.

### 3.2 Tree

28px rows, 16px indent, optional guide lines (1px `--border-primary`). Row = chevron · type icon (16px) · label · right control. Hover `--surface-hover`. Selected `--surface-selected` + `--text-on-selected`. Active item (e.g. the active simulation) adds an `ACTIVE` badge and a switch. File items use the file-type icon from the Files category.

### 3.3 Table

- Header 28px: label + sort + filter icons, `--fs-xs` Medium `--text-secondary`. Sticky.
- Rows 28px, one 1px `--border-primary` line between groups only — no zebra, no vertical rules.
- **Grouped tables** (e.g. network by reach): group row with chevron, reach colour dot (`--reach-n`), name Medium, count right, edit icon.
- Numbers Mono, right-aligned, same decimals in a column; unit in the header.
- Text truncates with an ellipsis and shows the full value in a tooltip.
- Selected row: `--surface-selected`, plus a 1px `--border-selected` outline when it is also selected on the map.
- Unit type cells: coloured dot (reach colour) + type name.

### 3.4 Properties

Label-value pairs in a `<dl>`: label `--text-secondary` left, value Mono right, 24px rows. Editable values become inputs on click. Group with section headers.

---

## 4. Map

### 4.1 Calculation Point family (units)

Figma `FloodCalculationPoint` (component set `4471:9154`; in-situ reference `4471:9264`). Units are **map symbols that sit on the basemap**, so they look the same in dark and light (`--map-unit-*` tokens never change with the theme).

**Anatomy (1D units).** From the inside out: a **16×16 Flood Icons colour glyph** for the unit type (the swappable `instance` slot, e.g. `cross-section-node`, `flow-head`, `spill`), a **white gap** of `--map-unit-pad` (2px) — the white tile — and a **grey ring** of `--map-unit-border` (2px) `--map-unit-stroke` *outside* the tile. Overall 16 + 2×2 + 2×2 = **24px**; corners `--map-unit-radius`. The glyph identifies the unit; only the ring carries state.

| Variant | Size | Tile | Content | Represents |
| --- | --- | --- | --- | --- |
| Node | 20×20 tile (24×24 with ring) | `--map-unit-fill` (white) | 16px unit glyph | River section and general 1D units (boundaries, structures, bridges, weirs…) |
| Spill | 20×14 tile (24×18 with ring) | white | 16×10 `spill` glyph (Flood Icons colour) | Spill unit |
| Urban 1D | 20×20 | `--map-unit-fill-inverse` (#333) | 16px glyph | SWMM / urban drainage node |
| Link | 12×12 | `--map-unit-fill-inverse` | 12px glyph | Link or junction point |
| Rhombus | 12×12 tile rotated 45° (16×16 with ring), tight to the glyph | white | 18px glyph (16px artwork scaled +2px, aspect kept), counter-rotated upright — its diamond fits the rotated tile | Interpolate / replicate |
| FM mini | 8×8 | white, `--map-unit-border-mini` (1.5px) | 5px `--map-unit-dot` square | FM unit at low zoom |
| TUFLOW mini | 8×8 circle | white, 1.5px **dashed** border | 5px `--map-unit-tuflow` dot | TUFLOW unit at low zoom (no hover / selected) |
| Gauge | 12×12 circle | white, 1.5px padding | 8px `--map-unit-dot` | Gauge location |
| Gauge number | 24×15, 8px radius | white | `--map-unit-dot` pill (20px radius), white 12px SemiBold number | Gauge with ID / reading |
| Reservoir | 26×25 | `FloodReservoirUnit` | — | Reservoir (Default · Hover · Pressed) |

**States** (every variant except TUFLOW mini):

| State | Fill | Border | Notes |
| --- | --- | --- | --- |
| Default | `--map-unit-fill` white (Urban 1D, Link: `-fill-inverse`) | 2px grey ring `--map-unit-stroke`, outside the tile | |
| Hover | unchanged | ring thickens to `--map-unit-border-hover` (3px) | No halo, no colour change, the glyph never moves. |
| Selected | **unchanged — stays white** | ring turns `--map-unit-selected-stroke` (bright orange p1), 2px | Only the ring changes. Gauge dots and number pills darken to `--map-unit-dot-selected` (blue p1). |

- The unit glyph is unchanged in all states; only the tile changes.
- **Highlight the unit only, never its label.** Hover, selection and focus act on the tile's ring alone. The label keeps its normal colour and halo and never gets a box, outline or colour change. Suppress the browser's default focus outline on the unit's group (it would wrap the label too) and show keyboard focus as a `--border-focus` ring on the tile.
- Glyphs always use the **light** values of the `--fi-*` icon tokens (they sit on a white tile in both themes). In code, render the tile in a light-token scope (e.g. `data-theme="light"` on the unit) or use a light-only glyph export.
- Network links between units are 1–1.5px `--map-unit-stroke` lines; interpolate chains are dashed. Reach colour comes from `--reach-n` on the reach line, not on the units.
- **Results variants:** `FloodCalcPointFlow`, `FloodInterpolateFlow`, `FloodSpillFlow` — same tile with a transparent border and a flow-magnitude glyph (Flow1–4), plus `FM-Flow-Direction-Line` between units. Animate between Flow1–4 in the animator only.
- **Zoom:** full tiles ≥ 1:10 000; below that, FM mini / TUFLOW mini. Labels only when they do not collide.
- Units are buttons: keyboard focusable, with an accessible name (`Weir W01`), Enter or Space toggles selection, `aria-pressed` reflects it.

**Interaction** (Figma prototype `4471:9264` and the 1D-network prototype):
- **Hover** switches to the Hover variant instantly (no transition) and reverts when the pointer leaves. A selected unit does not change on hover.
- **Selection (desktop GIS model, as built in the 1D-network prototype):** click selects that unit and clears the rest; **Shift- or Ctrl/Cmd-click** adds or removes it; **Alt-click** deselects it; clicking empty canvas or pressing **Escape** clears the selection. The Figma prototype's simpler "click toggles" is a prototyping shortcut for the same states.
- **Double-click** opens the unit's editor where one exists (for example the weir form).
- **Snap:** while a link is being drawn or a unit dragged, the target unit shows a 3px `--map-unit-snap` ring (outside the tile). Release connects or merges.
- **Ports:** in link-drawing mode each unit shows four 5px connection ports (N, E, S, W) just outside its edges.
- **Cursor:** `grab` over a movable unit in Live Edit, `grabbing` while dragging; the default select cursor otherwise.
- **Hit area:** every unit has at least a `--map-unit-hit` (28px) pointer target, centred on the tile, so 8–20px tiles stay easy to hit.
- **Link segments** between units (`Component 1`, Default / Selected) are clickable and toggle the same way. `FloodReservoirUnit` goes Default → Hover → Pressed and toggles back.
- **Results animation:** `FloodCalcPointFlow`, `FloodInterpolateFlow` and `FloodSpillFlow` loop Flow1 → Flow2 → Flow3 → Flow4 → Flow1, one step per second (Smart Animate). `FM-Flow-Direction-Line` animates Default → Flow2 over 4 s. Data motion, so it ignores the UI motion durations, but it always has a pause control and stops under `prefers-reduced-motion`.

**Implementation reference — 1D-network prototype** (`github.com/robertdonegan/1D-network`, `GisCanvas.jsx` → `NodeBox`):
- One `NodeBox` renders every square, diamond and rect unit: a border-box `div` (white or `--map-unit-selected-fill`; 2px, 3px on hover; `--map-unit-stroke` or `--map-unit-selected-stroke`) containing an `<img>` of the unit's colour SVG. Diamonds rotate the box 45° and counter-rotate the image; rect units (Spill) recentre a wider box in the same logical footprint so lines and hit-tests still use one size.
- Icons are **static SVG files imported by the bundler** (no CDN, no expiry), keyed by unit type (`icon: "crossSection"`). Because the tile is always white, the SVGs use their light colours in both themes. New work should import the same glyphs from `flood-icons-fi` (colour style, light values) instead of local copies with hard-coded hex.
- Sizes differ from the library: the prototype uses a **28px tile with a 20px glyph and 4px corners** (diamond 16px / 14px glyph, spill 32×18); the library uses 20px / 16px / 1px. Treat the library as the visual spec and the prototype's 28px as the desktop hit area (see `--map-unit-hit`) until the two are aligned.

### 4.2 Reaches and links

Reach line 2px in `--reach-n`; reach identity also shown in the network table dot. While drawing, the pending link is a dashed `--edit-pending` line with a handle at the pointer. `FloodFlowDirectionLine` shows direction with a moving dash; `FloodPulseLine` marks a live or selected path.

### 4.3 Vertices and polygons (2D)

Vertex: 8px square, `--map-vertex`, white 1px stroke. Selected vertex: `--edit-active`. Polygons: 1px `--map-vertex` outline, fill `--surface-hover`. Brush tool: circular outline with a centre crosshair.

### 4.4 Cursors and collaboration

Figma `Cursor` (`4471:10116`). Three kinds, never confused:

| Cursor | When | Look |
| --- | --- | --- |
| **Local** | Always | Tool cursor from the GUI icon set. Never coloured. |
| **Collaborator** | Collab mode only — other users in the same model or view | Filled arrow in that user's `--collab-n` hue, with a name tag (initials or first name, `--fs-xxs` Medium, `--collab-label-text` on the hue, `--radius-round`). One hue per user for the whole session. More than 5 users: repeat hues, tags keep them apart. |
| **Flood IQ agent** | When the agent is working on the canvas | `--agent-cursor` arrow **plus the agent mark** (Flood IQ symbol, 12px) on its tag. Never shares a hue with a collaborator. |

Collab mode also shows:

- **Presence** — avatar stack in the top nav, right of search, each avatar ringed in that user's hue; click an avatar to jump to their view.
- **Their selection** — a 1px outline in their hue around what they have selected, with their tag. It never uses the orange edit ring, which stays the local user's own editing state.
- **Locks** — a unit another user is editing shows their hue outline and a lock icon; trying to edit it explains who has it.
- Changes from other users land in the history with their name, like Flood IQ changes.

### 4.5 Labels

`--fs-xxs`/`--fs-xs` Mono for unit IDs, `--map-label` with a 2px `--map-label-halo`. Never a filled label box on the map, and labels never change for hover, selection or focus — state shows on the unit tile only (§4.1).

---

## 5. Time series and results

### 5.1 Hydrograph / time series

In a panel or a dialog with: title, location ID (Mono), time range, unit. Observed solid `--series-observed` with filled points; modelled solid `--series-modelled`; forecast dashed `--series-forecast` with `--series-forecast-band`; AI-derived dotted `--agent-accent`. Vertical **now** line `--series-now` labelled `NOW` + time. Thresholds dashed with a label at the right end (`Bank 12.40 mAOD`). Tooltip: value + unit, time, source. Axes Mono.

### 5.2 Long section

Chainage on x (Mono, m), level on y (mAOD). Bed solid `--text-secondary`, banks dashed, water surface `--results-depth-3` fill to bed. Units as ticks along the bed with IDs. Linked to the map: hovering a chainage highlights the unit.

### 5.3 Results layers

Depth, velocity, hazard, difference per `tokens.md` §7. Legend always on. Dry cells transparent. Inactive hatched. Unstable outlined in `--absence-unstable`.

### 5.4 Global animator

Expands from the footer: play/pause, step back/forward, speed, time slider with event markers, current time (Mono). The slider is the time cursor for every linked chart and the map.

### 5.5 Run status

Progress Indicator in the simulation row and a run panel: state (Queued · Running n% · Complete · Failed · Cancelled), elapsed (Mono), log with warnings/errors counted at the top. Failed runs stay visible with the first error and one recovery action.

---

## 6. Flood IQ panel

Lives in the right panel, last tab, in every product. Expands to full screen (`--shadow-overlay`, `--radius-float-l` 8px). The standalone chatbot (`products.md`) reuses every part below in the canvas column; only the shell around it changes.

```
┌ Flood IQ ──────────────── [convos ▾] [⋯] [⤢] ┐
│ Permissions: read model · propose edits  ⓘ    │  ← always visible
│ Credits 1,240 left                              │
├─────────────────────────────────────────────────┤
│ You ▸ message (right, --surface-2, radius-m)    │
│ [ai] Flood IQ ▸ message (left, --agent-accent-bg)│
│   ▸ Reasoning (collapsed)                        │
│   ┌ Proposed change ───────────── 3 units ┐     │
│   │ M016  Mannings n  0.035 → 0.040       │     │
│   │ [Preview on map]  [Reject] [Accept]   │     │
│   └───────────────────────────────────────┘     │
│   ◉ Following agent   [Stop following]          │
├─────────────────────────────────────────────────┤
│ [Ask Flood IQ to…                    ] [+][↑]   │  ← + adds context, MCP tools, agents
└─────────────────────────────────────────────────┘
```

- Agent identity: the agent mark — the Flood IQ product symbol (`assets/logos/flood-iq.svg`), used as supplied + `--agent-accent`. Messages wrap at `--lh-body`.
- **Proposed change card:** 1px `--agent-border` dashed, before → after in Mono, scope count, Preview / Reject / Accept. Preview draws dashed `--agent-border` geometry on the map.
- **Follow:** when on, the canvas pans to the agent cursor; any manual pan turns it off.
- **Cost:** an action above a threshold shows its credit estimate before it runs, with Cancel.
- **History:** accepted changes appear in the model/item history as "by Flood IQ", with undo.
- Multiple conversations in a dropdown; each names its scope (model, forecast, alert area).
- Settings and permissions open as a side sheet, not a modal.

---

## 7. Feedback, absence, empty, error

- **Typed absence:** `SKILL.md` §2.8. Tooltip states the type, the reason, and the last good value.
- **Loading:** thin progress bar at the top of the panel + `LOADING…` (Mono). Tables show their header and column widths. No illustrated skeletons.
- **Empty:** one line stating the filter or state that produced nothing, and one action to change it. No illustration.
- **Error:** inline, stays on screen, names the cause and the affected item, offers one recovery action. Toasts only for non-critical confirmations ("Saved", "Copied").
- **Live data freshness** (Alert, Forecaster, Platform): `● Live · updated 11:42` in `--state-success`; stale > threshold → `--state-warning` with age.

---

## 8. Checklist

Before you deliver:

- [ ] Product, platform and theme declared; `tokens.css` linked.
- [ ] Placed in the suite shell; no new zones.
- [ ] No hex/rgb/named colours, no `--ui-*`/`--brand-*` in components.
- [ ] Plex Sans for language, Plex Mono for data; 12px default; weights 400/500/600 only.
- [ ] Radius: 2 rows/units, 4 controls; floating by size — 2 small (tooltips, toolbars, menus), 4 dialogs/modals, 8 large floating; inner never rounder than its container; 12–20 large surfaces only; round for pills and map controls.
- [ ] Shadow only on floating-over-map elements and overlays.
- [ ] Library components used by Figma name where they exist.
- [ ] Blue = selected, orange = editing; severity colours only for flood risk.
- [ ] Every value has a unit; time series show provenance and a now line.
- [ ] Absence typed; reason available in one hover; no interpolation across gaps.
- [ ] Flood IQ changes previewed, attributed and undoable.
- [ ] Icons from Flood Icons only (npm `flood-icons-fi` or the tool), 16px default; colour icons use `--fi-*` tokens.
- [ ] Focus ring visible; Escape closes overlays; tab order follows the zones left → right.
- [ ] Dark and light both checked; contrast AA on `--surface-0`.
- [ ] Tested at 1024, 1280, 1440, 1920.
