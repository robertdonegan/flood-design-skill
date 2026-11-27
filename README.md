# Flood Intelligence design system

Reference site for the Flood Intelligence design skill (`flood-intelligence-design-skill/`).

- `index.html` + `site/` — the reference site. It links the skill's own
  `flood-intelligence-design/assets/tokens.css`, so every colour, size and radius shown
  is read live from the skill. No build step.
- Theme: System / Light / Dark switch in the top bar, or `?theme=light` / `?theme=dark` in the URL.
- Icons load live from the Flood Icons API (`robertdonegan.github.io/Flood-Icons`).

## GitHub Pages

Settings → Pages → Deploy from a branch → `main` / `(root)`.

## Local preview

```sh
npm run dev        # http://localhost:5173 — no install needed (Node 18+)
PORT=8080 npm run dev
```

`scripts/dev.mjs` is a zero-dependency static server with live reload: save
`index.html`, anything in `site/`, or the skill's `tokens.css` and the browser refreshes.
The reload snippet is injected only by the dev server, never into the published page.

(Opening `index.html` straight from disk works too, but the token-alias arrows need a server.)
