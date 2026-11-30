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

- 24px high, `--surface-3`, no border at rest, 1px `--border-focus` on focus, `--radius-xs`.
- Visible label above or left. No placeholder-only fields (search is the exception, with a search icon).
- Units in a suffix inside the field (`m³/s`), not in the placeholder. Measured values and IDs in Mono, right-aligned.
- Validate on blur. Error message below in `--state-error` with an icon; stays until fixed.

### 2.3 Tabs

**Panel tabs:** segmented, 24px, active `--surface-2` + Medium. **Document tabs** (top nav): label + `×`, active tab on `--surface-0` joined to the canvas, unsaved dot `--edit-unsaved`.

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

Figma `FloodCalculationPoint` (`4471:9154`). Every unit type has **Default · Hover · Selected**.

| Variant | Size | Represents |
| --- | --- | --- |
| Node | 20×20 | River section / general 1D unit (icon inside a square) |
| Spill | 20×14 | Spill unit |
| Urban 1D | 20×20 | SWMM / urban drainage node |
| Link | 12×12 | Link or junction point |
| Rhombus | 17×17 (rotated square) | Interpolate / replicate |
| FM Mini, TUFLOW mini | 8×8 | Dense networks at low zoom |
| Gauge | 12×12 circle | Gauge location |
| Gauge number | 24×15 pill | Gauge with ID / value |
| Reservoir | 26×25 | `FloodReservoirUnit` (Default · Hover · Pressed) |

States: **Default** `--map-node-fill` with 1px `--map-node-stroke` · **Hover** `--map-hover` halo · **Selected** 2px `--edit-active` ring + `--edit-fill`. Junctions use a dashed ring. Results: `FloodCalcPointFlow`, `FloodInterpolateFlow`, `FloodSpillFlow` — Flow1–4 variants show flow magnitude; animate between them in the animator only.

Zoom levels: full icons ≥ 1:10 000, mini variants below, labels only when they do not collide.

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
| **Flood IQ agent** | When the agent is working on the canvas | `--agent-cursor` arrow **plus the agent mark** (`flood-ai-2` on `--agent-mark-bg`) on its tag. Never shares a hue with a collaborator. |

Collab mode also shows:

- **Presence** — avatar stack in the top nav, right of search, each avatar ringed in that user's hue; click an avatar to jump to their view.
- **Their selection** — a 1px outline in their hue around what they have selected, with their tag. It never uses the orange edit ring, which stays the local user's own editing state.
- **Locks** — a unit another user is editing shows their hue outline and a lock icon; trying to edit it explains who has it.
- Changes from other users land in the history with their name, like Flood IQ changes.

### 4.5 Labels

`--fs-xxs`/`--fs-xs` Mono for unit IDs, `--map-label` with a 2px `--map-label-halo`. Never a filled label box on the map, except a selected label.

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

- Agent identity: the agent mark (Flood Icons `flood-ai-2`, `--agent-mark-fg` on a `--agent-mark-bg` square) + `--agent-accent`. Messages wrap at `--lh-body`.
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
