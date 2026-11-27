# Platform mapping

One design system, several outputs. State the target in your first sentence. Do not mix targets in one file.

| Target | Use it for | Default |
| --- | --- | --- |
| **React prototype** (Vite, plain CSS variables) | Interactive concepts and research — the v8 `1D-network` stack | Yes |
| **Plain HTML/CSS** | Single-file pattern demos, developer handoff examples | On request |
| **Figma** | Designs in the Flood files, using library components and variables | When the user says Figma |
| **Production** | DRAFT — confirm the shipping stack per product (desktop and web) | Ask |

If the target is unclear, ask.

---

## 1. React prototype

Matches `github.com/robertdonegan/1D-network`.

- React 18 + Vite. No UI framework. Components in `src/components/`, one per file, named after the Figma component where one exists.
- Import `tokens.css` once in `main.jsx`. Set `data-theme` on `<html>` from the user's setting (`system` by default), and store the choice per user.
- Styles: inline style objects or CSS modules that read **semantic tokens only**: `background: "var(--surface-1)"`. The v8 prototype still has a few hardcoded hex values (`#ff6100`, `#e1455b`, `rgba(...)` shadows) — replace them with `--edit-active`, `--action-danger`, `--shadow-float` when you touch those files.
- Icons: `flood-icons-fi` (`<FloodIcon name="…" size={16} />`). No other icon library.
- Self-host IBM Plex Sans **and IBM Plex Mono** woff2 with `local()` first (see v8 `tokens.css`; add Mono 400/500 — v8 ships Sans only). Set data in `var(--font-data)`.
- Brand screens (splash, sign-in, start page): import `assets/chronos.css` and set headings in `var(--font-brand)`. Jacobs Chronos is proprietary: add the font folder to `.gitignore`, never ship it in a public repo or a public GitHub Pages deploy, and check the screen still works with the Plex Sans fallback.
- Hover via CSS `:hover`, not `onMouseOver` style swaps, so focus and touch behave.
- Map: keep the GIS canvas a single component; floating tools are siblings positioned over it, not children of the map library's DOM.
- **Changelog rule** (from the v8 repo `AGENTS.md`): every UI change also adds an entry to the in-app changelog (`ChangelogModal.jsx`), newest first, plain prose, tagged `New` / `Improved` / `Fixed`.
- Deploy to GitHub Pages; keep one route or mode per concept so a research session can jump straight to a task.

## 2. Plain HTML/CSS

- One file. Paste `tokens.css` into a `<style>` at the top, or link it.
- `<html data-theme="system">` (or `light` / `dark`). Load Plex from Google Fonts.
- CSS Grid for the shell (`grid-template-columns: 48px 240px 1fr 240px; grid-template-rows: 48px 1fr 32px`), Flexbox inside zones.
- No build step, no framework.

## 3. Figma

- Use the Flood Component Library components and the Experience Library variables; never detach to restyle.
- Bind fills to `surface/*`, `text/*`, `border/*` and moded ramp variables, so the Light/Dark mode switch works.
- Frames: 1440×1024 desktop concept, plus 1024 and 1920 checks.
- Read existing tokens with `get_variable_defs` before inventing one.

## 4. Production — DRAFT

To be confirmed per product (e.g. desktop .NET for Flood Modeller; web stack for Platform / Alert / Forecaster). Whatever the stack: map the Layer 2 semantic names one-to-one into the platform's theme resources, so a designer and a developer use the same word for the same decision.

## 5. Rules for every target

- Semantic markup first: `<table>` for tables, `<button>` for actions, `<dl>` for properties, `<nav>` for the rail.
- Visible focus ring. Escape closes overlays and returns focus. Every rail and toolbar button has an accessible name.
- Keyboard: tools have single-key shortcuts shown in tooltips; panels are reachable with F6-style zone cycling.
- Deliver a working example with any new pattern. Small, targeted edits; correctness before speed.
