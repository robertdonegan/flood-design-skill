#!/usr/bin/env node
// Local preview server for the design system site. No dependencies.
// Serves the repo root on localhost and reloads the browser when any
// served file changes (index.html, site/*, or the skill's tokens.css).
//
//   npm run dev               -> http://localhost:5173
//   PORT=8080 npm run dev     -> custom port (falls back to the next free one)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = process.env.HOST || '127.0.0.1';
let port = Number(process.env.PORT) || 5173;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.md': 'text/plain; charset=utf-8',
};

const RELOAD_SNIPPET = `
<script>
  // dev-only live reload (injected by scripts/dev.mjs, never in the published site)
  (function () {
    var es = new EventSource('/__reload');
    es.onmessage = function (e) { if (e.data === 'reload') location.reload(); };
  })();
</script>`;

const clients = new Set();

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write('retry: 1000\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  let rel = decodeURIComponent(url.pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(ROOT, '.' + rel);

  // Stay inside the repo; never serve .git or dotfiles.
  if (!file.startsWith(ROOT + path.sep) || rel.split('/').some((p) => p.startsWith('.') && p.length > 1)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found: ' + rel);
      return;
    }
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    if (type.startsWith('text/html')) {
      data = Buffer.from(data.toString('utf8').replace('</body>', RELOAD_SNIPPET + '\n</body>'));
    }
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

// Watch for changes and tell open tabs to reload (debounced).
let timer;
fs.watch(ROOT, { recursive: true }, (_event, name) => {
  if (!name || name.startsWith('.git') || name.includes('node_modules') || name.endsWith('.DS_Store')) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    console.log(`  changed  ${name}`);
    for (const c of clients) c.write('data: reload\n\n');
  }, 80);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`  port ${port} in use, trying ${port + 1}`);
    port += 1;
    server.listen(port, HOST);
  } else {
    throw err;
  }
});

server.listen(port, HOST, () => {
  const shown = HOST === '127.0.0.1' ? 'localhost' : HOST;
  console.log(`\n  Flood Intelligence design system`);
  console.log(`  ➜  http://${shown}:${port}/`);
  console.log(`  ➜  http://${shown}:${port}/?theme=light`);
  console.log(`\n  Watching for changes — the browser reloads on save. Ctrl+C to stop.\n`);
});
