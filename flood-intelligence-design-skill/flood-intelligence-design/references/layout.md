# Layout — the suite shell

Every Flood Intelligence product is built on this frame. Products switch zones on or off and fill them (`products.md`); they do not invent new zones. Source: Flood Modeller v9 concepts (Figma `PzdhoqKNWhDm9KiBt8QzBp`, page "Design concepts", section `1:4`).

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ TOP NAV  48px   logo · breadcrumb / model tabs · + ·        search · avatar  │
├────┬───────────┬───────────────────────────────────────────────┬────────────┤
│RAIL│ LEFT      │ CANVAS                                         │ RIGHT      │
│48px│ PANEL     │ ┌─┐                ┌──────────────┐        (●) │ PANEL      │
│    │ 240px     │ │T│  tool rail     │context toolbar│       (●) │ 240px      │
│    │ tabs      │ │O│  32px wide     └──────────────┘ map    (●) │ tabs       │
│    │ search    │ │O│                                  controls  │ search     │
│    │ sections  │ │L│                                            │ table      │
│    │ tree      │ └─┘                                            │            │
│    │           │ legend / scale                                 │            │
│    │           ├───────────────────────────────────────────────┤            │
│    │           │ FOOTER 32px  X/Y · w3w · hints · attribution   │            │
└────┴───────────┴───────────────────────────────────────────────┴────────────┘
```

All docked zones sit on `--surface-0`; the canvas is the well, `--surface-canvas`, the darkest part of the UI. Docked zones are separated by a 1px `--border-primary` line, never by a shadow or a different background.

---

## 1. Top navigation — 48px

Left to right:

1. **Product mark** (24px) — the product's symbol from `assets/logos/` (see `products.md`, Product marks) — and a collapse/expand control.
2. **Context.** Either a breadcrumb — `Org [PILL] ⌄ › Project ⌄ › Current item [STATUS PILL]` (current item `--fs-s` Medium, others `--fs-xs` `--text-secondary`) — **or** document tabs, one per open item, with a close `×` and an unsaved dot. `+` opens a new tab.
3. Flexible space.
4. **Presence** (collab mode only) — stack of other users' avatars, each ringed in their `--collab-n` hue.
5. **Global search** — 24px field, `--surface-3`, placeholder "Search tools or locations". Searches commands and places.
6. **Avatar / app switcher** — round, 24px. Its menu holds the **Theme** setting (System · Light · Dark), the same in every product.

Figma: `Top Navigation` (`69:11255`), `Breadcrumb` (`20:5794`).

## 2. Side rail — 48px

Vertical icon-only mode switcher. 24px icons in a 32px hit area, centred. Groups separated by a 1px divider with 8px space. Active mode: `--surface-brand` square behind a white icon (`--icon-active`). Tooltip on hover with the mode name and shortcut. Bottom group: help, changelog, settings. Figma: `Side nav contents` (`54:8202`).

## 3. Left panel — 240px (180–520, resizable)

Stack, top to bottom:

1. **Tabs** — segmented, 24px high. Active tab `--surface-2`, Medium, `--text-primary`; others `--text-secondary`.
2. **Search** — 24px, with a filter icon at the right.
3. **Sections** — header row 24px: title `--fs-xs` Medium `--text-secondary`, actions (`+`, sort) right-aligned. 16px between sections, a 1px divider between major ones.
4. **Tree rows** — 28px, 16px indent per level, chevron + type icon + label + right-aligned control (checkbox / switch / count). Selected row: `--surface-selected`, `--text-on-selected`.

A drag handle on the inner edge resizes the panel; double-click resets to 240px.

## 4. Canvas

The map or the main work surface. Floating elements, each on `--surface-0`/`--surface-1`, `--radius-float-s` (2px; larger floating objects use `-m` 4px / `-l` 8px, see `tokens.md` §5), `--shadow-float`, 8px from the canvas edge:

| Element | Position | Spec |
| --- | --- | --- |
| **Tool rail** | Top-left | 32px wide, 24px buttons, 4px gap, dividers between groups. Active tool: `--surface-brand`. |
| **Context toolbar** | Top-centre | 40px high, horizontal, only in an edit or mode-specific state (e.g. 2D mesh tools). Groups divided by 1px lines. |
| **Map controls** | Top-right | 32px circles, 8px apart: north/orientation, zoom, pan, basemap. |
| **Legend** | Bottom-left, above the scale | Only when a data layer is on. |
| **Scale bar** | Bottom-left | Metric over imperial, `--fs-xxs`. |
| **Popover / picker** | At the pointer | e.g. "Search 1D units…" — `--surface-1`, 240px wide, list rows with icon + name + type caption. |

Never put a docked toolbar across the top of the canvas — the canvas starts directly under the top nav.

**Map behaviour** (reference implementation: `github.com/robertdonegan/1D-network`, `GisCanvas.jsx` + `OsmBasemap.jsx`; ported into the design system site's suite shell):

- **One transform for everything:** `screen = translate + scale × world` (plus rotation where supported). The basemap tiles, polygons, links and units all use it, so they stay georeferenced while panning and zooming.
- **Basemap:** raster tiles (OSM in demos) drawn under the network, snapped to whole pixels so tiles meet without seams, at ~85% opacity. A basemap toggle in the map controls turns them off. The footer always names the provider (`© OpenStreetMap contributors`). Production basemaps follow the product's licensing.
- **Units keep their pixel size at every zoom;** only positions scale. Labels sit to the right of the unit in Mono with a halo.
- **Pan and zoom:** drag an empty part of the map to pan (`grabbing` cursor); the wheel zooms about the pointer; the zoom buttons zoom about the centre; North-up resets rotation and fits the network.
- **Scale bar and coordinates update live** from the current scale (metres and feet; X/Y in the project CRS, Mono).
- **Selection** follows `components.md` §4.1 (click, Shift/Ctrl, Alt, Esc, empty-map click) and stays in sync with the network table in the right panel.

## 5. Right panel — 240px (180–520, resizable)

Same anatomy as the left panel. Tabs are product-specific but **`Flood IQ` is always the last tab** in every product. Data tables live here (see `components.md` §3.3).

## 6. Footer — 32px

Spans the canvas only. Left: coordinates `X: 384086.63  Y: 242047.107` (Mono) and what3words. Centre: mouse/keyboard hints (`Select · Zoom · Options`) with mouse-button glyphs. Right: attribution (`© OpenStreetMap contributors`). `--fs-xxs`/`--fs-xs`, `--text-tertiary`. In results mode a **global animator** expands upward from the footer.

## 7. Layout modes

A mode is a named preset of which panels are open, their widths, and which context toolbar shows. Switching animates over `--motion-slow`. The mode is shown as the active rail icon. Modes never move the top nav, rail or footer.

## 8. Sizes

| Viewport | Behaviour |
| --- | --- |
| ≥ 1440px | Both panels open by default. |
| 1280px | Right panel collapses to its tab strip; opens over the canvas. |
| 1024px (tablet, Flood Alert) | Left panel collapses to the rail; one panel at a time, as an overlay. |

Test at 1024, 1280, 1440 and 1920.
