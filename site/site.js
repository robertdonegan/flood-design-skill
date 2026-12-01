/* Flood Intelligence design system site — behaviour.
   Reads every value live from tokens.css so the page cannot drift from the skill. */
(function () {
  'use strict';

  var TOKENS_URL = 'flood-intelligence-design-skill/flood-intelligence-design/assets/tokens.css';
  var ICONS_URL = 'https://robertdonegan.github.io/Flood-Icons/api/icons.json';
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var SVGNS = 'http://www.w3.org/2000/svg';

  function h(tag, attrs, html) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (attrs[k] != null) el.setAttribute(k, attrs[k]); }
    if (html != null) el.innerHTML = html;
    return el;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }

  /* ------------------------------------------------------------------
     Token reading
     ------------------------------------------------------------------ */
  var ctx = document.createElement('canvas').getContext('2d');
  function raw(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }
  function norm(v) {
    if (!v) return '';
    if (v === 'transparent') return 'transparent';
    ctx.fillStyle = '#010203'; ctx.fillStyle = v;
    var out = ctx.fillStyle;
    if (out === '#010203' && v.toLowerCase() !== '#010203') return v; // not a colour
    return out.charAt(0) === '#' ? out.toUpperCase() : out;
  }
  function rgba(v) {
    var n = norm(v);
    if (n === 'transparent') return [0, 0, 0, 0];
    if (n.charAt(0) === '#') return [parseInt(n.substr(1, 2), 16), parseInt(n.substr(3, 2), 16), parseInt(n.substr(5, 2), 16), 1];
    var m = n.match(/rgba?\(([^)]+)\)/); if (!m) return [0, 0, 0, 1];
    var p = m[1].split(',').map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  function isAlpha(v) { return rgba(v)[3] < 1; }
  function lum(c) {
    var a = [c[0], c[1], c[2]].map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  // OKLab / OKLCH (Björn Ottosson). Input: [r, g, b, a] 0–255 sRGB.
  function oklab(c) {
    var f = function (x) { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    var r = f(c[0]), g = f(c[1]), b = f(c[2]);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
  }
  function oklchOf(v) {
    var c = rgba(v), o = oklab(c), C = Math.sqrt(o[1] * o[1] + o[2] * o[2]), H = (Math.atan2(o[2], o[1]) * 180 / Math.PI + 360) % 360;
    return { L: o[0], C: C, H: H, alpha: c[3] };
  }
  function fmtOklch(v) {
    if (!v) return '';
    if (v === 'transparent') return 'transparent';
    var k = oklchOf(v);
    return 'oklch(' + (k.L * 100).toFixed(1) + '% ' + k.C.toFixed(3) + ' ' + (k.C < 0.002 ? 'none' : k.H.toFixed(1)) + (k.alpha < 1 ? ' / ' + k.alpha.toFixed(2) : '') + ')';
  }
  function deltaEOK(v1, v2) { var a = oklab(rgba(v1)), b = oklab(rgba(v2)); return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2)); }
  function over(fg, bg) { var a = fg[3]; return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1]; }
  function ratio(fgName, bgName) {
    var base = rgba(raw('--surface-0'));
    var bg = over(rgba(raw(bgName)), base);
    var fg = over(rgba(raw(fgName)), bg);
    var l1 = lum(fg), l2 = lum(bg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  /* Parse tokens.css so we can show what each role resolves to (alias chain). */
  var decl = { dark: {}, light: {} };
  function parseTokens(text) {
    text = text.replace(/\/\*[\s\S]*?\*\//g, '');
    var re = /([^{}]+)\{([^{}]*)\}/g, m;
    while ((m = re.exec(text))) {
      var sel = m[1].trim(), body = m[2];
      var target = null;
      if (/system/.test(sel)) continue;
      if (/data-theme="light"/.test(sel)) target = ['light'];
      else if (/:root/.test(sel)) target = ['dark', 'light'];
      if (!target) continue;
      var d, dre = /(--[\w-]+)\s*:\s*([^;]+);/g;
      while ((d = dre.exec(body))) {
        target.forEach(function (t) {
          // light inherits :root unless overridden by a light block that comes later
          if (t === 'light' && target.length === 2 && decl.light['__set_' + d[1]]) return;
          decl[t][d[1]] = d[2].trim();
          if (target.length === 1) decl.light['__set_' + d[1]] = true;
        });
      }
    }
  }
  function theme() {
    var t = root.getAttribute('data-theme') || 'dark';
    if (t === 'system') t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    return t;
  }
  function alias(name) {
    var v = decl[theme()][name];
    if (!v) return '';
    var m = v.match(/^var\((--[\w-]+)\)$/);
    return m ? m[1] : (v.length > 26 ? '' : v);
  }

  /* ------------------------------------------------------------------
     Toast + copy
     ------------------------------------------------------------------ */
  var toastTimer;
  function toast(msg) {
    var t = $('#toast'); $('#toastText').textContent = msg;
    t.classList.add('is-on'); clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 1600);
  }
  function copy(text) {
    var done = function () { toast('Copied ' + text); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, done);
    else { var ta = h('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); }
  }

  /* ------------------------------------------------------------------
     Theme switch
     ------------------------------------------------------------------ */
  var liveRenderers = [];
  function onTheme(fn) { liveRenderers.push(fn); }
  function refreshLive() { liveRenderers.forEach(function (fn) { fn(); }); }
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('fi-theme', t); } catch (e) {}
    $$('#themeSwitch button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.themeSet === t)); });
    requestAnimationFrame(refreshLive);
  }
  $$('#themeSwitch button').forEach(function (b) { b.addEventListener('click', function () { setTheme(b.dataset.themeSet); }); });
  setTheme(root.getAttribute('data-theme') || 'system');
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', function () { if (root.getAttribute('data-theme') === 'system') refreshLive(); });

  /* ------------------------------------------------------------------
     Icons (Flood Icons API)
     ------------------------------------------------------------------ */
  var ICONS = null, ICON_LIST = [];
  function sanitize(svg) {
    var doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    var el = doc.documentElement;
    if (!el || el.nodeName.toLowerCase() !== 'svg') return '';
    $$('script, foreignObject', el).forEach(function (n) { n.remove(); });
    [el].concat($$('*', el)).forEach(function (n) {
      Array.prototype.slice.call(n.attributes).forEach(function (a) {
        if (/^on/i.test(a.name) || /javascript:/i.test(a.value)) n.removeAttribute(a.name);
      });
    });
    el.removeAttribute('width'); el.removeAttribute('height');
    el.setAttribute('aria-hidden', 'true'); el.setAttribute('focusable', 'false');
    return new XMLSerializer().serializeToString(el);
  }
  function iconSvg(id, style) {
    if (!ICONS) return '';
    var i = (style && ICONS[style + ':' + id]) || ICONS['mono:' + id] || ICONS['colour:' + id];
    if (!i) return '';
    if (!i._clean) i._clean = sanitize(i.svg);
    return i._clean;
  }
  function hydrate(scope) {
    if (!ICONS) return;
    $$('.ico[data-i]', scope || document).forEach(function (el) {
      if (el.dataset.done) return;
      var s = iconSvg(el.dataset.i, el.dataset.s);
      if (s) { el.innerHTML = s; el.dataset.done = '1'; }
    });
  }
  // Unit glyphs on the shell map: nested <svg> inside SVG unit groups (g.unit-glyph[data-glyph]).
  function placeGlyphs() {
    if (!ICONS) return;
    $$('g.unit-glyph[data-glyph]').forEach(function (g) {
      if (g.dataset.done) return;
      var s = iconSvg(g.dataset.glyph, g.dataset.s); if (!s) return;
      var el = new DOMParser().parseFromString(s, 'image/svg+xml').documentElement;
      el.setAttribute('width', '16'); el.setAttribute('height', '16');
      g.appendChild(document.importNode(el, true)); g.dataset.done = '1';
    });
  }
  function ico(id, cls, style) { return '<i class="ico ' + (cls || '') + '" data-i="' + id + '"' + (style ? ' data-s="' + style + '"' : '') + '></i>'; }

  fetch(ICONS_URL).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (data) {
    ICONS = {};
    ICON_LIST = data.icons || [];
    ICON_LIST.forEach(function (i) { ICONS[i.style + ':' + i.id] = i; });
    hydrate();
    placeGlyphs();
    initIconGallery();
  }).catch(function () {
    $('#iconFallback').hidden = false; $('#iconCount').textContent = 'Offline';
  });

  /* ------------------------------------------------------------------
     Swatches
     ------------------------------------------------------------------ */
  function swatch(name, use) {
    var b = h('button', { type: 'button', class: 'swatch', title: 'Copy var(' + name + ')' });
    b.innerHTML = '<span class="swatch__chip"><span style="background:var(' + name + ')"></span></span>' +
      '<span style="min-width:0"><div class="swatch__name">' + name + '</div><div class="swatch__ok"></div><div class="swatch__val"></div>' +
      (use ? '<div class="swatch__use">' + use + '</div>' : '') + '</span>';
    b.addEventListener('click', function () { copy('var(' + name + ')'); });
    b._name = name;
    return b;
  }
  function updateSwatch(b) {
    var v = norm(raw(b._name)), a = alias(b._name);
    $('.swatch__chip', b).classList.toggle('is-alpha', v === 'transparent' || isAlpha(v));
    $('.swatch__val', b).textContent = (v || '—') + (a && a.charAt(0) === '-' ? '  ← ' + a : '');
    $('.swatch__ok', b).textContent = fmtOklch(v);
  }
  var allSwatches = [];
  onTheme(function () { allSwatches.forEach(updateSwatch); });

  var SEMANTIC = [
    ['Surface', 'Elevation order: 0 = shell · 1 = most raised', [
      ['--surface-0', 'Shell, panels, rails, canvas'], ['--surface-sunken', 'Sunken well inside the shell'], ['--surface-1', 'Popover, menu, floating toolbar'],
      ['--surface-2', 'Active tab, hovered row'], ['--surface-3', 'Inputs, search'], ['--surface-4', 'Pressed, dragging'],
      ['--surface-1-invert', 'Tooltip'], ['--surface-hover', 'Hover wash'], ['--surface-pressed', 'Pressed wash'], ['--surface-scrim', 'Modal scrim'],
      ['--surface-brand', 'Active tool / rail mode — icon only (3:1)'], ['--surface-selected', 'Selected row, active simulation'], ['--surface-canvas', 'Map with basemap off']]],
    ['Text', null, [
      ['--text-primary', 'Body, values'], ['--text-secondary', 'Labels, section titles'], ['--text-tertiary', 'Provenance, IDs at edges'], ['--text-disabled', 'Disabled'],
      ['--text-invert', 'On tooltip / invert surface'], ['--text-on-brand', 'On --surface-brand'], ['--text-on-selected', 'On --surface-selected'], ['--text-link', 'Inline links']]],
    ['Border', null, [['--border-primary', 'Dividers, docked edges'], ['--border-secondary', 'Secondary button, checkbox'], ['--border-focus', 'Focus ring'], ['--border-selected', 'Selected on map + table']]],
    ['Icon', null, [['--icon-primary', 'Default icon'], ['--icon-secondary', 'Quiet icon, chevrons'], ['--icon-active', 'On --surface-brand']]],
    ['Action', 'FloodPrimaryButton · FloodDangerButton', [
      ['--action-primary', 'One main action per view'], ['--action-primary-hover', ''], ['--action-primary-pressed', ''], ['--action-primary-text', ''],
      ['--action-danger', 'Delete, discard, revert, withdraw'], ['--action-danger-hover', ''], ['--action-danger-pressed', ''], ['--action-danger-text', ''], ['--action-disabled', 'Disabled fill']]],
    ['System state', 'Run, validation, file, licence — never flood risk', [
      ['--state-success', 'Complete, valid, live'], ['--state-warning', 'Check required'], ['--state-error', 'Failed, invalid'], ['--state-info', 'Running, info'],
      ['--state-success-bg', ''], ['--state-warning-bg', ''], ['--state-error-bg', ''], ['--state-info-bg', '']]],
    ['Editing', 'Orange = being edited', [['--edit-active', 'Selected unit ring, LIVE EDIT'], ['--edit-fill', 'Selected unit fill'], ['--edit-pending', 'Dashed link while drawing'], ['--edit-unsaved', 'Unsaved dot']]],
    ['Governance', null, [['--status-review', 'PEER REVIEW'], ['--status-approved', 'Approved'], ['--status-draft', 'Draft']]],
    ['Flood severity', 'Reserved — flood risk to people only (draft scheme)', [
      ['--severity-none', 'No alerts in force'], ['--severity-alert', 'Flooding possible'], ['--severity-warning', 'Flooding expected'], ['--severity-severe', 'Danger to life'],
      ['--severity-alert-bg', ''], ['--severity-warning-bg', ''], ['--severity-severe-bg', '']]],
    ['Time series', null, [['--series-observed', 'Gauge / telemetry'], ['--series-modelled', 'Simulation result'], ['--series-forecast', 'Dashed after now'], ['--series-forecast-band', 'Uncertainty band'], ['--series-now', 'NOW line']]],
    ['Flood IQ (draft hue)', null, [['--agent-accent', 'Agent mark, AI-derived series'], ['--agent-accent-bg', 'Agent message'], ['--agent-border', 'Proposed change, preview'], ['--agent-cursor', 'Agent cursor']]],
    ['Collaboration', 'One hue per other user; purple kept for Flood IQ', [['--collab-1', ''], ['--collab-2', ''], ['--collab-3', ''], ['--collab-4', ''], ['--collab-5', ''], ['--collab-label-text', 'Name tag text']]],
    ['Map', null, [['--map-link', 'Link line'], ['--map-node-fill', 'Unit fill'], ['--map-node-stroke', 'Unit stroke'], ['--map-label', 'Label'], ['--map-label-halo', '2px halo'], ['--map-vertex', '2D vertex'], ['--map-hover', 'Hover halo'],
      ['--reach-1', ''], ['--reach-2', ''], ['--reach-3', ''], ['--reach-4', ''], ['--reach-5', ''], ['--reach-6', '']]],
    ['Typed absence', null, [['--absence-dry', 'Transparent — basemap'], ['--absence-inactive', 'Hatch'], ['--absence-missing', 'Outline'], ['--absence-unstable', 'Outline + icon']]]
  ];
  (function renderSemantic() {
    var host = $('#semanticGroups');
    SEMANTIC.forEach(function (g) {
      host.appendChild(h('h4', null, esc(g[0]) + (g[1] ? ' <span class="cap">' + esc(g[1]) + '</span>' : '')));
      var grid = h('div', { class: 'swatches' });
      g[2].forEach(function (t) { var s = swatch(t[0], t[1]); grid.appendChild(s); allSwatches.push(s); });
      host.appendChild(grid);
    });
    var fi = $('#fiSwatches');
    [['--fi-ink', 'Outlines'], ['--fi-ink-soft', 'Secondary lines'], ['--fi-water', 'Water'], ['--fi-water-deep', ''], ['--fi-water-light', ''], ['--fi-water-pale', ''],
      ['--fi-structure', 'Built structures'], ['--fi-surface-fill', 'Ground, fills'], ['--fi-orange', 'Highlights, gates'], ['--fi-orange-deep', ''], ['--fi-yellow', ''], ['--fi-green', 'Positive'], ['--fi-red', 'Negative']]
      .forEach(function (t) { var s = swatch(t[0], t[1]); fi.appendChild(s); allSwatches.push(s); });
  })();

  /* ------------------------------------------------------------------
     Ramps (moded, primitive, brand, dataviz, results)
     ------------------------------------------------------------------ */
  var allChips = [];
  function chip(name, label, small) {
    var b = h('button', { type: 'button', class: 'ramp__chip' + (small ? ' ramp__chip--s' : '') });
    b.innerHTML = '<span class="fill" style="background:var(' + name + ')"></span>' + (label != null ? '<span class="stop">' + label + '</span>' : '');
    b._name = name;
    b.addEventListener('click', function () { copy('var(' + name + ')'); });
    allChips.push(b);
    return b;
  }
  function updateChip(b) {
    var v = norm(raw(b._name)), a = alias(b._name);
    b.title = b._name + '  ' + fmtOklch(v) + '  ' + v + (a && a.charAt(0) === '-' ? '  ← ' + a : '');
    b.classList.toggle('is-alpha', v === 'transparent' || isAlpha(v));
    // Doc-only legibility: pick a dark or light stop label against the chip colour.
    var st = $('.stop', b);
    if (st) { var c = over(rgba(v), rgba(raw('--surface-0'))); st.style.color = lum(c) > 0.35 ? 'rgba(0,0,0,.7)' : 'rgba(255,255,255,.85)'; }
  }
  onTheme(function () { allChips.forEach(updateChip); });
  // Ramps show an OKLCH lightness (L) sparkline + step evenness, so uneven ramps are visible at a glance.
  var allRamps = [];
  function updateRampL(w) {
    var el = $('.ramp__l', w); if (!el) return;
    var vals = w._names.map(function (n) { return norm(raw(n)); });
    if (vals.some(function (v) { return !v || v === 'transparent' || isAlpha(v); })) { el.innerHTML = '<span class="cap">alpha ramp · L n/a</span>'; return; }
    var L = vals.map(function (v) { return oklchOf(v).L; });
    var steps = L.slice(1).map(function (x, i) { return x - L[i]; });
    var mean = steps.reduce(function (a, b) { return a + Math.abs(b); }, 0) / Math.max(1, steps.length);
    var sd = Math.sqrt(steps.reduce(function (a, b) { return a + Math.pow(Math.abs(b) - mean, 2); }, 0) / Math.max(1, steps.length));
    var mono = steps.every(function (d) { return d <= 0.0005; }) || steps.every(function (d) { return d >= -0.0005; });
    var even = mean > 0 ? Math.max(0, 1 - sd / mean) : 0;
    var W = 96, H = 18, pts = L.map(function (l, i) { return (i / Math.max(1, L.length - 1) * W).toFixed(1) + ',' + ((1 - l) * H).toFixed(1); }).join(' ');
    // Evenness and monotonic checks only mean something for sequential ramps; categorical, RAG and diverging sets show L for reference.
    var seq = !/cat|pastel|rag|div|brand|blueGreen|blueOrange|greenPurple|purpleGold|purpleOrange|tealRed|yellowBlue/.test(w._title || '');
    var verdict = !seq ? 'categorical / diverging — L for reference' : (L.length > 2 ? 'evenness ' + Math.round(even * 100) + '%' : '') + (mono ? '' : ' · <b class="ramp__warn">non-monotonic</b>');
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true"><polyline points="' + pts + '"/></svg>' +
      '<span class="cap">L ' + L[0].toFixed(2) + '→' + L[L.length - 1].toFixed(2) + ' · ' + verdict + '</span>';
  }
  onTheme(function () { allRamps.forEach(updateRampL); });
  function ramp(host, title, names, labels, note, small) {
    var w = h('div', { class: 'ramp' });
    w.innerHTML = '<div class="ramp__head"><span class="ramp__name">' + esc(title) + '</span><span class="ramp__l"></span>' + (note ? '<span class="cap">' + esc(note) + '</span>' : '') + '</div>';
    var s = h('div', { class: 'ramp__strip' });
    names.forEach(function (n, i) { s.appendChild(chip(n, labels ? labels[i] : null, small)); });
    w.appendChild(s); host.appendChild(w);
    w._names = names; w._title = title; allRamps.push(w);
  }
  var STOPS = range(1, 12).map(function (i) { return i * 100; });
  (function renderRamps() {
    var m = $('#modedRamps');
    ['neutral', 'blue', 'green', 'yellow', 'orange', 'red', 'purple'].forEach(function (f) {
      ramp(m, '--' + f + '-100…1200', STOPS.map(function (s) { return '--' + f + '-' + s; }), STOPS, f === 'neutral' ? 'follows light/dark neutral ramp' : 'mirrors: dark N = light 1300−N');
    });
    var p = $('#primitiveRamps');
    ramp(p, '--ui-light-neutral-100…1200', STOPS.map(function (s) { return '--ui-light-neutral-' + s; }), STOPS);
    var dn = ['n400', 'n300', 'n200', 'n100', '0'].concat(STOPS);
    ramp(p, '--ui-dark-neutral-n400…1200', dn.map(function (s) { return '--ui-dark-neutral-' + s; }), dn, 'n200–n400 = draft extension');
    var al = range(2, 12).map(function (i) { return i * 100; });
    ramp(p, '--ui-light-neutral-alpha-200…1200 (white α, for dark)', al.map(function (s) { return '--ui-light-neutral-alpha-' + s; }), al);
    ramp(p, '--ui-dark-neutral-alpha-200…1200 (black α, for light)', al.map(function (s) { return '--ui-dark-neutral-alpha-' + s; }), al);
    ['blue', 'green', 'yellow', 'orange', 'red', 'purple'].forEach(function (f) {
      ramp(p, '--ui-' + f + '-100…1200', STOPS.map(function (s) { return '--ui-' + f + '-' + s; }), STOPS);
    });
    var b = $('#brandRamps');
    ramp(b, '--brand-core', ['--brand-core-black', '--brand-core-white'], ['black', 'white']);
    ramp(b, '--brand-neutral-n1…n6', range(1, 6).map(function (i) { return '--brand-neutral-n' + i; }), range(1, 6).map(function (i) { return 'n' + i; }));
    ['blue', 'green', 'orange', 'purple', 'red', 'yellow'].forEach(function (f) {
      ramp(b, '--brand-' + f + '-p1…p4', range(1, 4).map(function (i) { return '--brand-' + f + '-p' + i; }), ['p1', 'p2', 'p3', 'p4']);
    });
    var d = $('#datavizCatalogue');
    [['rag3', 3], ['rag5', 5], ['rag7', 7], ['rag9', 9], ['seqBlue5', 5], ['seqBlue9', 9], ['seqGreen5', 5], ['seqGreen9', 9], ['seqOrange5', 5], ['seqPurple5', 5], ['seqPurple9', 9], ['seqRed5', 5],
      ['cat6', 6], ['cat6light', 6], ['cat6dark', 6], ['cat8', 8], ['pastel6', 6],
      ['divBlueRed', 9], ['divBlueOrange', 9], ['divOrangeBlue', 9], ['divGreenRed', 9], ['divPurpleGreen', 9],
      ['blueGreen', 9], ['blueGreen5', 5], ['blueOrange', 9], ['blueOrange5', 5], ['greenPurple', 9], ['purpleGold', 9], ['purpleGold5', 5], ['purpleOrange', 9], ['tealRed', 9], ['yellowBlue', 9], ['yellowBlue5', 5]]
      .forEach(function (r) { ramp(d, '--dataviz-' + r[0] + '-1…' + r[1], range(1, r[1]).map(function (i) { return '--dataviz-' + r[0] + '-' + i; }), range(1, r[1]), null, true); });

    $$('[data-ramp],[data-list]').forEach(function (s) {
      var names = s.dataset.list ? s.dataset.list.split('|') : range(1, +s.dataset.n).map(function (i) { return s.dataset.ramp + i; });
      var labels = s.dataset.labels ? s.dataset.labels.split('|') : names.map(function (n, i) { return i + 1; });
      names.forEach(function (n, i) { s.appendChild(chip(n, labels[i])); });
    });
  })();

  /* categorical separation — OKLab ΔE between every pair in a set (current theme) */
  (function () {
    var SETS = [
      ['Reach identity', 'map / table dots', ['--reach-1', '--reach-2', '--reach-3', '--reach-4', '--reach-5', '--reach-6']],
      ['Collaborators', 'cursors + tags (vs Flood IQ)', ['--collab-1', '--collab-2', '--collab-3', '--collab-4', '--collab-5', '--agent-cursor']],
      ['Flood severity', 'alert · warning · severe', ['--severity-alert', '--severity-warning', '--severity-severe']],
      ['Hazard to people', 'FD2320 classes', ['--results-hazard-low', '--results-hazard-moderate', '--results-hazard-significant', '--results-hazard-extreme']],
      ['Selected vs editing', 'blue selects · orange edits', ['--border-selected', '--edit-active']],
      ['System state', 'success · warning · error · info', ['--state-success', '--state-warning', '--state-error', '--state-info']],
      ['Categorical 8', 'Experience Library cat8', ['--dataviz-cat8-1', '--dataviz-cat8-2', '--dataviz-cat8-3', '--dataviz-cat8-4', '--dataviz-cat8-5', '--dataviz-cat8-6', '--dataviz-cat8-7', '--dataviz-cat8-8']]
    ];
    var GOOD = 0.15, MIN = 0.08;
    function render() {
      var tbl = $('#sepTable'); if (!tbl) return;
      tbl.innerHTML = '<thead><tr><th>Set</th><th>Swatches</th><th class="num">Closest pair ΔE</th><th>Pairs under ' + GOOD + '</th><th>Result · ' + theme() + '</th></tr></thead><tbody>' + SETS.map(function (set) {
        var names = set[2], vals = names.map(function (n) { return norm(raw(n)); }), pairs = [];
        for (var i = 0; i < names.length; i++) for (var j = i + 1; j < names.length; j++) pairs.push([names[i], names[j], deltaEOK(vals[i], vals[j])]);
        pairs.sort(function (a, b) { return a[2] - b[2]; });
        var min = pairs[0][2], close = pairs.filter(function (p) { return p[2] < GOOD; });
        var k = min >= GOOD ? 'pass' : min >= MIN ? 'warn' : 'fail';
        var verdict = '<span class="pf ' + (k === 'pass' ? 'pf--pass' : k === 'warn' ? 'pf--large' : 'pf--fail') + '">' + ico(k === 'pass' ? 'check' : k === 'warn' ? 'warning' : 'cancel', 'ico--12') + (k === 'pass' ? 'Distinct' : k === 'warn' ? 'Close — add a second cue' : 'Too close') + '</span>';
        var chips = names.map(function (n) { return '<span class="sep-chip" title="' + n + ' · ' + fmtOklch(norm(raw(n))) + '" style="background:var(' + n + ')"></span>'; }).join('');
        var list = close.length ? close.slice(0, 4).map(function (p) { return '<span class="mono">' + p[0].replace('--', '') + ' / ' + p[1].replace('--', '') + ' ' + p[2].toFixed(3) + '</span>'; }).join('<br>') + (close.length > 4 ? '<br><span class="cap">+' + (close.length - 4) + ' more</span>' : '') : '<span class="cap">none</span>';
        return '<tr><td>' + set[0] + '<div class="cap">' + set[1] + '</div></td><td>' + chips + '</td><td class="num ratio">' + min.toFixed(3) + '</td><td class="sep-list">' + list + '</td><td>' + verdict + '</td></tr>';
      }).join('') + '</tbody>';
      hydrate(tbl);
    }
    onTheme(render);
  })();

  /* provenance table */
  (function () {
    var rows = [
      ['Observed', 'gauge, telemetry', 'Solid, neutral-high', 'Filled', 'Source + last reading time', '--series-observed', '', true],
      ['Modelled', 'simulation result', 'Solid, data colour', '—', 'Simulation name', '--series-modelled', '', false],
      ['Forecast', '', 'Dashed after "now", with band', '—', 'Issue time + lead time', '--series-forecast', '5 3', false],
      ['AI-derived', 'Flood IQ', 'Dotted, --agent-accent', 'Hollow', 'Agent cursor', '--agent-accent', '1 3', 'hollow']
    ];
    $('#provTable').innerHTML = rows.map(function (r) {
      var pt = r[7] === true ? '<circle cx="14" cy="5" r="2.5" style="fill:var(' + r[5] + ')"/>' : r[7] === 'hollow' ? '<circle cx="14" cy="5" r="2.5" style="fill:var(--surface-0);stroke:var(' + r[5] + ');stroke-width:1.25"/>' : '';
      var band = r[0] === 'Forecast' ? '<rect x="0" y="1" width="28" height="8" style="fill:var(--series-forecast-band)"/>' : '';
      return '<tr><td>' + r[0] + (r[1] ? ' <span class="cap">' + r[1] + '</span>' : '') + '</td><td><span class="row" style="gap:8px"><svg width="28" height="10" style="overflow:visible">' + band + '<line x1="0" y1="5" x2="28" y2="5" style="stroke:var(' + r[5] + ');stroke-width:1.5;stroke-linecap:round' + (r[6] ? ';stroke-dasharray:' + r[6] : '') + '"/>' + pt + '</svg>' + r[2] + '</span></td><td>' + r[3] + '</td><td>' + r[4] + '</td><td class="mono">' + r[5] + '</td></tr>';
    }).join('');
  })();

  /* ------------------------------------------------------------------
     Type scale, spacing, sizes, radius
     ------------------------------------------------------------------ */
  (function () {
    var rows = [
      ['Start-page heading', '--fs-l', 20, 1.2, 600, 'system', '—', 'Flood risk at Ironbridge'],
      ['Dialog title', '--fs-m', 16, 1.2, 600, 'system', '—', 'Revert Ironbridge to start?'],
      ['Panel title / breadcrumb current', '--fs-s', 14, 1, 500, 'system', 'medium/system-14', 'Ironbridge 1-in-100'],
      ['UI default — rows, tabs, buttons', '--fs-xs', 12, 1, 400, 'system', 'regular/system-12', 'River sections · Structures · Boundaries'],
      ['UI default — Medium', '--fs-xs', 12, 1, 500, 'system', 'medium/system-12', 'Run simulation'],
      ['Data', '--fs-xs', 12, 1, 400, 'data', '—', 'M016  12.403 mAOD  48.72 m³/s'],
      ['Caption, badge, axis tick', '--fs-xxs', 10, 1, 500, 'system', 'medium/system-10', 'PEER REVIEW · 06:00 · 1 240 m'],
      ['Wrapping text', '--fs-xs', 12, 1.45, 400, 'system', '—', 'Flood IQ found three river sections where the roughness looks low for the channel description. Here is what I would change and why.']
    ];
    $('#typeScale').innerHTML = rows.map(function (r) {
      return '<div class="type-row"><div class="type-row__meta">' + r[0] + '<br>' + r[1] + ' · ' + r[2] + 'px / ' + r[3] + ' · ' + r[4] + '<br>' + (r[5] === 'data' ? 'Plex Mono' : 'Plex Sans') + '</div>' +
        '<div style="font-family:var(--font-' + r[5] + ');font-size:' + r[2] + 'px;line-height:' + r[3] + ';font-weight:' + r[4] + ';' + (r[0].indexOf('Caption') === 0 ? 'text-transform:uppercase;letter-spacing:.04em' : '') + '">' + r[7] + '</div>' +
        '<div class="type-row__meta">' + r[6] + '</div></div>';
    }).join('');

    $('#spaceScale').innerHTML = ['none', 'xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl'].map(function (s) {
      return '<div class="space-row"><span class="mono">--spacing-' + s + '</span><span class="mono muted" data-v="--spacing-' + s + '"></span><span class="space-bar" style="width:var(--spacing-' + s + ')"></span></div>';
    }).join('');

    var sizes = [['--shell-topnav-h', 'Top navigation'], ['--shell-rail-w', 'Side rail'], ['--shell-panel-w', 'Left / right panel default'], ['--shell-panel-min', 'Panel min'], ['--shell-panel-max', 'Panel max'],
      ['--shell-footer-h', 'Footer'], ['--shell-row-h', 'Tree and table row'], ['--shell-row-h-dense', 'Inputs, search, section headers, small button'], ['--shell-tool-size', 'Icon button inside a 32px rail']];
    $('#shellSizes').innerHTML = sizes.map(function (s) { return '<tr><td class="mono">' + s[0] + '</td><td class="num" data-v="' + s[0] + '"></td><td>' + s[1] + '</td></tr>'; }).join('') +
      '<tr><td class="mono">button</td><td class="num">24 / 32 / 40</td><td>Small · Regular · Large</td></tr>';

    var rad = [['xxs', 'rows, checkboxes, map units · small floating'], ['xs', 'buttons, inputs, tabs · dialogs'], ['s', 'large floating objects'], ['m', 'Flood IQ bubbles'], ['l', 'start-page cards'], ['xl', 'media tiles'],
      ['xxl', 'splash / sign-in', 1], ['xxxl', 'reserved', 1], ['4xl', 'hero / marketing', 1], ['round', 'pills, map controls, avatars']];
    $('#radiusScale').innerHTML = rad.map(function (r) {
      return '<div class="radius-tile' + (r[2] ? ' is-outside' : '') + '"><div class="radius-tile__shape" style="border-radius:var(--radius-' + r[0] + ')"></div><div><div class="mono">--radius-' + r[0] + '</div><div class="cap" data-v="--radius-' + r[0] + '"></div><div class="cap" style="font-family:var(--font-system)">' + r[1] + '</div></div></div>';
    }).join('');
    $$('[data-v]').forEach(function (el) { el.textContent = raw(el.dataset.v); });
  })();

  /* motion */
  (function () {
    var tracks = $$('#motionDemo .motion-track');
    tracks.forEach(function (t) { $('.motion-dot', t).style.transitionDuration = t.dataset.d; });
    $('#motionPlay').addEventListener('click', function () {
      tracks.forEach(function (t) { t.style.setProperty('--w', t.clientWidth + 'px'); t.classList.toggle('is-on'); });
    });
  })();

  /* ------------------------------------------------------------------
     Generic UI behaviours
     ------------------------------------------------------------------ */
  $$('[data-seg]').forEach(function (g) {
    $$('button', g).forEach(function (b) { b.addEventListener('click', function () { $$('button', g).forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); }); }); });
  });
  $$('[data-doctabs]').forEach(function (g) {
    $$('.tab-doc', g).forEach(function (b) { if (b.getAttribute('aria-label')) return; b.addEventListener('click', function () { $$('.tab-doc', g).forEach(function (x) { x.classList.toggle('is-active', x === b); }); }); });
  });
  var indet = $('#indet'); if (indet) indet.indeterminate = true;
  $('#toastBtn').addEventListener('click', function () { toast('Saved'); });

  var dlg = $('#liveDialog'), opener = null;
  $('#openDialog').addEventListener('click', function (e) { opener = e.currentTarget; if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); });
  ['#ldCancel', '#ldOk'].forEach(function (s) { $(s).addEventListener('click', function () { dlg.close ? dlg.close() : dlg.removeAttribute('open'); }); });
  dlg.addEventListener('close', function () { if (opener) opener.focus(); });

  /* tree */
  function chevHTML(open, leaf) { return '<span class="chev' + (open ? ' is-open' : '') + (leaf ? ' is-leaf' : '') + '">' + ico('right-arrow', 'ico--12') + '</span>'; }
  $$('.chev').forEach(function (c) { if (!c.querySelector('.ico')) c.innerHTML = ico('right-arrow', 'ico--12'); });
  function bindTree(scope) {
    $$('.tree__row', scope).forEach(function (r) {
      r.addEventListener('click', function (e) {
        if (e.target.closest('input,label.switch,label.check')) return;
        var ch = $('.chev', r), sub = r.parentElement.querySelector(':scope > ul');
        if (e.target.closest('.chev') && sub) { ch.classList.toggle('is-open'); sub.hidden = !ch.classList.contains('is-open'); return; }
        $$('.tree__row', scope).forEach(function (x) { x.classList.remove('is-selected'); });
        r.classList.add('is-selected');
      });
    });
    $$('.chev:not(.is-open)', scope).forEach(function (c) { var sub = c.closest('li').querySelector(':scope > ul'); if (sub) sub.hidden = true; });
  }
  (function () {
    var t = $('#treeDemo');
    var row = function (lvl, open, leaf, icon, label, end, mono, sel) {
      return '<div class="tree__row' + (sel ? ' is-selected' : '') + '" style="--lvl:' + lvl + '">' + chevHTML(open, leaf) + ico(icon) + '<span class="lbl' + (mono ? ' mono' : '') + '">' + label + '</span><span class="end">' + (end || '') + '</span></div>';
    };
    var sw = function (on) { return '<label class="switch"><input type="checkbox"' + (on ? ' checked' : '') + ' aria-label="Active"><span></span></label>'; };
    var cb = function (on) { return '<label class="check"><input type="checkbox"' + (on ? ' checked' : '') + ' aria-label="Visible"></label>'; };
    t.innerHTML = '<div class="section-h"><span class="t">Simulation</span><button class="act" aria-label="Add">' + ico('add') + '</button></div>' +
      '<ul class="tree">' +
      '<li>' + row(0, 0, 1, 'file', 'Q100_CC.ief', '<span class="badge badge--active">Active</span>' + sw(1), 1, 1) + '</li>' +
      '<li>' + row(0, 0, 1, 'file', 'Q100.ief', sw(0), 1) + '</li>' +
      '<li>' + row(0, 0, 1, 'file', 'run_all.bat', '', 1) + '</li></ul>' +
      '<div class="section-h"><span class="t">Components</span><button class="act" aria-label="Sort">' + ico('col-order') + '</button></div>' +
      '<ul class="tree">' +
      '<li>' + row(0, 1, 0, 'network', 'FM 1D model', cb(1)) + '<ul class="tree">' +
        '<li>' + row(1, 1, 0, 'cross-section', 'River sections', '<span class="cap">142</span>') + '<ul class="tree">' +
          '<li>' + row(2, 0, 1, 'cross-section', 'M016', '<span class="badge badge--edit">Edit</span>', 1) + '</li>' +
          '<li>' + row(2, 0, 1, 'cross-section', 'M017', '', 1) + '</li></ul></li>' +
        '<li>' + row(1, 0, 0, 'weir', 'Structures', '<span class="cap">18</span>') + '<ul class="tree"><li>' + row(2, 0, 1, 'weir', 'W01', '', 1) + '</li></ul></li></ul></li>' +
      '<li>' + row(0, 0, 0, 'comp-area', 'FM 2D model', cb(0)) + '<ul class="tree"><li>' + row(1, 0, 1, 'active-area-mono', 'Active area', '') + '</li></ul></li>' +
      '<li>' + row(0, 0, 0, 'boundary', 'Boundaries / events', cb(1)) + '<ul class="tree"><li>' + row(1, 0, 1, 'file', 'Q100_CC.ied', '', 1) + '</li></ul></li>' +
      '<li>' + row(0, 0, 1, 'initial-conditions-2d', 'Initial conditions', cb(1)) + '</li>' +
      '<li>' + row(0, 0, 1, 'shape-file', 'Shapefile groups', cb(0)) + '</li></ul>';
    bindTree(t);
    $$('#shellDemo .sh-left .tree').forEach(function (tr) { if (!tr.parentElement.closest('.tree')) bindTree(tr); });
  })();

  /* ------------------------------------------------------------------
     Network data (shared by shell table + full table + map)
     ------------------------------------------------------------------ */
  var REACHES = [
    { name: 'Severn — Ironbridge', c: '--reach-1', units: [
      ['M010', 'River Section', 'River', 11.204, 142.10], ['M012', 'River Section', 'River', 11.342, 143.86], ['M014', 'Arch Bridge', 'Bridge', 11.511, 144.02],
      ['M016', 'River Section', 'River', 11.689, 146.55], ['M018', 'Broad-crested Weir', 'Weir', 11.802, 148.30], ['M020', 'River Section', 'River', 11.930, 148.12],
      ['M022', 'River Section', 'River', 'unstable', -0.042], ['M024', 'Junction', 'Open', 12.104, 151.60]] },
    { name: 'Mad Brook', c: '--reach-2', units: [['MB01', 'River Section', 'River', 12.840, 3.42], ['MB03', 'Spill', 'Spill', 'inactive', 'inactive'], ['MB05', 'Circular Conduit', 'Conduit', 12.206, 3.80]] },
    { name: 'Coalport cut', c: '--reach-3', units: [['C01', 'River Section', 'River', 'missing', 'missing'], ['C03', 'Sluice Gate', 'Gate', 10.880, 0.000]] }
  ];
  function cell(v, dp) {
    if (v === 'inactive') return '<td class="num abs" title="Inactive: not simulated in this run">–</td>';
    if (v === 'missing') return '<td class="num" title="Missing: boundary file not received. Last good 10.91 at 10:55"><span class="missing">NO DATA</span></td>';
    if (v === 'unstable') return '<td class="num" title="Unstable: solver diverged at t = 06:42:10"><span class="unstable">8.115</span> ' + ico('warning', 'ico--12') + '</td>';
    if (v === 0) return '<td class="num abs" title="Dry / zero: computed, value is zero">' + (0).toFixed(dp) + '</td>';
    if (typeof v === 'number' && v < 0) return '<td class="num" title="Unstable — not a real value"><span class="unstable">' + v.toFixed(dp) + '</span></td>';
    return '<td class="num">' + v.toFixed(dp) + '</td>';
  }
  function buildTable(tbl, compact) {
    var head = compact ? '<thead><tr><th>Label</th><th>Unit</th><th>Sub unit</th></tr></thead>'
      : '<thead><tr><th>Label</th><th>Unit</th><th>Sub unit</th><th class="num">Stage <span class="u">mAOD</span></th><th class="num">Flow <span class="u">m³/s</span></th></tr></thead>';
    var body = REACHES.map(function (r, gi) {
      var cols = compact ? 3 : 5;
      var g = '<tr class="grp" data-g="' + gi + '"><td colspan="' + cols + '"><span class="in">' + chevHTML(true) + '<span class="dot" style="background:var(' + r.c + ')"></span>' + r.name + '<span class="cnt">' + r.units.length + '</span>' + ico('edit', '', null).replace('class="ico ', 'style="color:var(--icon-secondary)" class="ico ') + '</span></td></tr>';
      return g + r.units.map(function (u) {
        return '<tr data-g="' + gi + '" data-id="' + u[0] + '"><td class="mono">' + u[0] + '</td><td><span class="typ"><span class="dot" style="background:var(' + r.c + ')"></span>' + u[1] + '</span></td><td>' + u[2] + '</td>' +
          (compact ? '' : cell(u[3], 3) + cell(u[4], 2)) + '</tr>';
      }).join('');
    }).join('');
    tbl.innerHTML = head + '<tbody>' + body + '</tbody>';
    tbl.addEventListener('click', function (e) {
      var tr = e.target.closest('tr'); if (!tr || tr.parentElement.tagName !== 'TBODY') return;
      if (tr.classList.contains('grp')) {
        var c = $('.chev', tr); c.classList.toggle('is-open');
        $$('tr[data-g="' + tr.dataset.g + '"]:not(.grp)', tbl).forEach(function (x) { x.hidden = !c.classList.contains('is-open'); });
        return;
      }
      // Component demo: local selection (click = only this, Shift/Ctrl = add/remove).
      var add = e.shiftKey || e.ctrlKey || e.metaKey;
      if (!add) $$('tbody tr', tbl).forEach(function (x) { x.classList.remove('is-selected', 'is-onmap'); });
      tr.classList.toggle('is-selected', add ? !tr.classList.contains('is-selected') : true);
    });
  }
  buildTable($('#networkTable'), false);

  /* ------------------------------------------------------------------
     Map (shell canvas)
     ------------------------------------------------------------------ */
  function svgEl(tag, attrs) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  // Port of the 1D-network prototype map view (github.com/robertdonegan/1D-network):
  // OsmBasemap.jsx — OSM z15 raster tiles anchored at Upton-upon-Severn (-2.2, 52.058), world units = z15 tile pixels;
  // GisCanvas.jsx — screen = translate + scale * world; INIT_NODES / INIT_EDGES / INIT_POLYGONS → site/data/upton-1d-network.json.
  var mapNodes = {};
  var NET = null, VIEW = { scale: 0.45, tx: 300, ty: 300 }, previewHidden = false;
  var MPU = 156543.03392 * Math.cos(52.058 * Math.PI / 180) / Math.pow(2, 15);   // metres per world unit
  var ANCHOR = (function () {
    var n = Math.pow(2, 15) * 256, r = 52.058 * Math.PI / 180;
    return { x: (-2.2 + 180) / 360 * n, y: (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n };
  })();
  var GLYPH1D = { crossSection: ['cross-section-node', 'colour'], flowTime: ['flow-time', 'colour'], normalDepth: ['normal-depth', 'colour'] };
  var SUB1D = { crossSection: 'River', flowTime: 'Boundary', normalDepth: 'Boundary' };
  function svgEl(tag, attrs) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function canvasSize() { var c = $('#mapCanvas'); return { w: c.clientWidth || 600, h: c.clientHeight || 560 }; }
  function scr(x, y) { return [VIEW.tx + x * VIEW.scale, VIEW.ty + y * VIEW.scale]; }
  function byLabel(l) { return NET.nodes.filter(function (n) { return n.label === l; })[0]; }

  function fitView() {
    if (!NET) return;
    var xs = [], ys = [];
    NET.nodes.forEach(function (n) { xs.push(n.x); ys.push(n.y); });
    var c = canvasSize(), pad = 70;
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var sc = Math.max(0.15, Math.min(3, Math.min((c.w - pad * 2) / Math.max(1, x1 - x0), (c.h - pad * 2) / Math.max(1, y1 - y0))));
    VIEW = { scale: sc, tx: c.w / 2 - (x0 + x1) / 2 * sc, ty: c.h / 2 - (y0 + y1) / 2 * sc };
  }
  function drawBase() {
    var base = $('#mapBase'); if (!base || base.classList.contains('is-off')) return;
    var c = canvasSize(), T = 256, z = 15, n = Math.pow(2, z);
    var wx0 = -VIEW.tx / VIEW.scale, wy0 = -VIEW.ty / VIEW.scale, wx1 = (c.w - VIEW.tx) / VIEW.scale, wy1 = (c.h - VIEW.ty) / VIEW.scale;
    var tx0 = Math.floor((ANCHOR.x + wx0) / T), tx1 = Math.floor((ANCHOR.x + wx1) / T), ty0 = Math.floor((ANCHOR.y + wy0) / T), ty1 = Math.floor((ANCHOR.y + wy1) / T);
    var html = '';
    for (var ty = ty0; ty <= ty1; ty++) {
      if (ty < 0 || ty >= n) continue;
      for (var tx = tx0; tx <= tx1; tx++) {
        // snap both edges to whole pixels so neighbouring tiles meet without hairline seams
        var p = scr(tx * T - ANCHOR.x, ty * T - ANCHOR.y), q = scr((tx + 1) * T - ANCHOR.x, (ty + 1) * T - ANCHOR.y);
        var l = Math.floor(p[0]), t = Math.floor(p[1]), w = Math.ceil(q[0]) - l, hgt = Math.ceil(q[1]) - t;
        html += '<img alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + (((tx % n) + n) % n) + '/' + ty + '.png" style="left:' + l + 'px;top:' + t + 'px;width:' + w + 'px;height:' + hgt + 'px">';
      }
    }
    base.innerHTML = html;
  }
  function cursorG(x, y, fillVar, tagText, agent) {
    var cg = svgEl('g', { transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')', 'pointer-events': 'none' });
    cg.appendChild(svgEl('path', { d: 'M0 0 L0 14 L4 10.5 L7 16 L9 15 L6.5 9.5 L11 9.5 Z', style: 'fill:var(' + fillVar + ');stroke:var(--surface-0);stroke-width:1' }));
    var w = tagText.length * 6 + 14;
    cg.appendChild(svgEl('rect', { x: 10, y: 14, width: w, height: 16, rx: 8, style: 'fill:var(' + fillVar + ')' }));
    var t = svgEl('text', { x: 17, y: 25, class: 'cursor-tag', style: 'fill:var(' + (agent ? '--text-invert' : '--collab-label-text') + ')' }); t.textContent = tagText; cg.appendChild(t);
    return cg;
  }
  function drawNet() {
    var s = $('#mapSvg'); if (!s) return;
    var old = $('#agentPreview', s); if (old) previewHidden = old.style.display === 'none';
    s.innerHTML = ''; mapNodes = {};
    if (!NET) { var m = svgEl('text', { x: 24, y: 40, class: 'map-msg' }); m.textContent = 'Loading network…'; s.appendChild(m); return; }
    // shapefile polygons (demo layer)
    NET.polygons.forEach(function (p) {
      s.appendChild(svgEl('path', { class: 'map-poly', d: p.points.map(function (pt, k) { var q = scr(pt[0], pt[1]); return (k ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + 'Z' }));
    });
    // network edges (one reach)
    var ix = {}; NET.nodes.forEach(function (n) { ix[n.id] = n; });
    NET.edges.forEach(function (e) {
      var a = ix[e[0]], b = ix[e[1]]; if (!a || !b) return;
      var p = scr(a.x, a.y), q = scr(b.x, b.y);
      s.appendChild(svgEl('line', { class: 'map-edge', x1: p[0].toFixed(1), y1: p[1].toFixed(1), x2: q[0].toFixed(1), y2: q[1].toFixed(1) }));
    });
    // Flood IQ proposal preview around M015–M017 (matches the panel's proposed change)
    var pv = ['M015', 'M016', 'M017'].map(byLabel).filter(Boolean).map(function (n) { return scr(n.x, n.y); });
    if (pv.length) {
      var px = pv.map(function (p) { return p[0]; }), py = pv.map(function (p) { return p[1]; });
      var r = svgEl('rect', { id: 'agentPreview', class: 'map-agent-preview', x: Math.min.apply(null, px) - 22, y: Math.min.apply(null, py) - 22, width: Math.max.apply(null, px) - Math.min.apply(null, px) + 44, height: Math.max.apply(null, py) - Math.min.apply(null, py) + 44, rx: 2 });
      if (previewHidden) r.style.display = 'none';
      s.appendChild(r);
    }
    // collaborator DO has M029 selected (1px outline in their hue)
    var dm = byLabel('M029');
    if (dm) { var jp = scr(dm.x, dm.y); s.appendChild(svgEl('rect', { class: 'map-collab-sel', x: jp[0] - 14, y: jp[1] - 14, width: 28, height: 28, rx: 2 })); }
    // units — library tile + Flood Icons glyph, light-token scope, 28px hit halo
    NET.nodes.forEach(function (n) {
      var p = scr(n.x, n.y), gl = GLYPH1D[n.icon] || ['cross-section-node', 'colour'];
      var gg = svgEl('g', { class: 'map-node', 'data-id': n.label, 'data-theme': 'light', transform: 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')', tabindex: 0, role: 'button', 'aria-pressed': 'false', 'aria-label': n.unit + ' ' + n.label });
      var ttl = svgEl('title', {}); ttl.textContent = n.label + ' · ' + n.unit; gg.appendChild(ttl);
      gg.appendChild(svgEl('circle', { r: 14, class: 'halo' }));
      gg.appendChild(svgEl('rect', { x: -12, y: -12, width: 24, height: 24, rx: 1, class: 'ring' }));  // 2px grey ring outside
      gg.appendChild(svgEl('rect', { x: -10, y: -10, width: 20, height: 20, rx: 1, class: 'tile' }));  // white tile = 2px gap around the 16px glyph
      gg.appendChild(svgEl('g', { class: 'unit-glyph', transform: 'translate(-8 -8)', 'data-glyph': gl[0], 'data-s': gl[1] }));
      var lab = svgEl('text', { x: 16, y: 4, class: 'map-label' }); lab.textContent = n.label; gg.appendChild(lab);
      s.appendChild(gg); mapNodes[n.label] = gg;
    });
    // cursors: collaborators + Flood IQ agent (screen-anchored to their units)
    if (dm) { var jp2 = scr(dm.x, dm.y); s.appendChild(cursorG(jp2[0] + 10, jp2[1] - 40, '--collab-3', 'DO')); }
    var ak = byLabel('M033'); if (ak) { var ap = scr(ak.x, ak.y); s.appendChild(cursorG(ap[0] + 26, ap[1] - 10, '--collab-1', 'LW')); }
    if (pv.length) { var agp = pv[pv.length - 1]; var ag = cursorG(agp[0] + 26, agp[1] + 18, '--agent-cursor', 'Flood IQ', true); ag.setAttribute('id', 'agentCursor'); s.appendChild(ag); }
    placeGlyphs();
    applySel();
  }
  function drawScale() {
    var el = $('#mapScale'); if (!el) return;
    var mpp = MPU / VIEW.scale, target = 80 * mpp, nice = [10, 20, 50, 100, 200, 250, 500, 1000, 2000, 5000];
    var m = nice.filter(function (v) { return v <= target; }).pop() || 10;
    var ft = Math.round(m * 3.28084 / 10) * 10;
    el.innerHTML = '<i style="width:' + (m / mpp).toFixed(0) + 'px"></i>0 · ' + (m >= 1000 ? m / 1000 + ' km' : m + ' m') + '<br>0 · ' + ft + ' ft';
  }
  function redraw() { drawBase(); drawNet(); drawScale(); }
  function zoomAt(f, cx, cy) {
    var ns = Math.max(0.15, Math.min(4, VIEW.scale * f)); f = ns / VIEW.scale;
    VIEW = { scale: ns, tx: cx - (cx - VIEW.tx) * f, ty: cy - (cy - VIEW.ty) * f };
    redraw();
  }

  function buildShellTable() {
    var tbl = $('#shellTable'); if (!tbl || !NET) return;
    var order = NET.nodes.slice();
    tbl.innerHTML = '<thead><tr><th>Label</th><th>Unit</th><th>Sub unit</th></tr></thead><tbody>' +
      '<tr class="grp" data-g="0"><td colspan="3"><span class="in">' + chevHTML(true) + '<span class="dot" style="background:var(--reach-1)"></span>Severn — Upton<span class="cnt">' + order.length + '</span></span></td></tr>' +
      order.map(function (n) { return '<tr data-g="0" data-id="' + n.label + '"><td class="mono">' + n.label + '</td><td><span class="typ"><span class="dot" style="background:var(--reach-1)"></span>' + n.unit + '</span></td><td>' + (SUB1D[n.icon] || 'River') + '</td></tr>'; }).join('') + '</tbody>';
    hydrate(tbl);
    tbl.addEventListener('click', function (e) {
      var tr = e.target.closest('tr'); if (!tr || tr.parentElement.tagName !== 'TBODY') return;
      if (tr.classList.contains('grp')) {
        var c = $('.chev', tr); c.classList.toggle('is-open');
        $$('tr[data-g="0"]:not(.grp)', tbl).forEach(function (x) { x.hidden = !c.classList.contains('is-open'); });
        return;
      }
      selectUnit(tr.dataset.id, e);
    });
  }

  (function initShellMap() {
    var s = $('#mapSvg'), canvas = $('#mapCanvas'); if (!s || !canvas) return;
    // Desktop GIS selection: click = only this; Shift/Ctrl/Cmd = add/remove; Alt = remove; empty map or Esc = clear.
    var drag = null, moved = false;
    s.addEventListener('mousedown', function (e) {
      if (e.button !== 0 || e.target.closest('.map-node')) return;
      drag = { x: e.clientX, y: e.clientY, tx: VIEW.tx, ty: VIEW.ty }; moved = false;
    });
    window.addEventListener('mousemove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      moved = true; canvas.classList.add('is-panning');
      VIEW = { scale: VIEW.scale, tx: drag.tx + dx, ty: drag.ty + dy }; redraw();
    });
    window.addEventListener('mouseup', function () { drag = null; canvas.classList.remove('is-panning'); });
    s.addEventListener('click', function (e) {
      if (moved) { moved = false; return; }
      var n = e.target.closest('.map-node');
      if (n) selectUnit(n.dataset.id, e); else selectUnit(null);
    });
    s.addEventListener('keydown', function (e) {
      var n = e.target.closest('.map-node');
      if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); selectUnit(n.dataset.id, e); }
      if (e.key === 'Escape') selectUnit(null);
    });
    s.addEventListener('mouseover', function (e) { var n = e.target.closest('.map-node'); $$('.map-node.is-hover', s).forEach(function (x) { if (x !== n) x.classList.remove('is-hover'); }); if (n) n.classList.add('is-hover'); });
    s.addEventListener('mouseleave', function () { $$('.map-node.is-hover', s).forEach(function (x) { x.classList.remove('is-hover'); }); });
    s.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = s.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    s.addEventListener('mousemove', function (e) {
      var r = s.getBoundingClientRect(), wx = (e.clientX - r.left - VIEW.tx) / VIEW.scale, wy = (e.clientY - r.top - VIEW.ty) / VIEW.scale;
      // approximate British National Grid around the Upton anchor (demo readout)
      $('#coordReadout').textContent = 'X: ' + (385050 + wx * MPU).toFixed(2) + '  Y: ' + (240620 - wy * MPU).toFixed(3);
    });
    $('#mapZoomIn').addEventListener('click', function () { var c = canvasSize(); zoomAt(1.25, c.w / 2, c.h / 2); });
    $('#mapZoomOut').addEventListener('click', function () { var c = canvasSize(); zoomAt(1 / 1.25, c.w / 2, c.h / 2); });
    $('#mapFit').addEventListener('click', function () { fitView(); redraw(); });
    $('#mapBasemap').addEventListener('click', function (e) {
      var off = $('#mapBase').classList.toggle('is-off'); e.currentTarget.setAttribute('aria-pressed', String(!off)); redraw();
    });
    var lastW = 0;
    if (window.ResizeObserver) new ResizeObserver(function () { var c = canvasSize(); if (Math.abs(c.w - lastW) > 2) { lastW = c.w; fitView(); redraw(); } }).observe(canvas);
    $('#mapLegend').innerHTML =
      '<div class="legend__row"><span class="legend__chip" style="height:2px;background:var(--reach-1)"></span>Reach · Severn — Upton</div>' +
      '<div class="legend__row"><span class="legend__chip" style="box-shadow:inset 0 0 0 1px var(--map-vertex);background:color-mix(in oklch, var(--map-vertex) 10%, transparent)"></span>Shapefile (demo)</div>' +
      '<div class="legend__row"><span class="legend__chip" style="width:10px;height:10px;background:var(--map-unit-fill);box-shadow:inset 0 0 0 2px var(--map-unit-stroke)"></span>1D unit</div>' +
      '<div class="legend__row"><span class="legend__chip" style="background:none;box-shadow:inset 0 0 0 1px var(--agent-border)"></span>Flood IQ preview</div>';
    drawNet();
    fetch('site/data/upton-1d-network.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      NET = d; buildShellTable(); fitView(); redraw(); selectUnit('M016');
    }).catch(function () {
      var m = $('#mapSvg .map-msg'); if (m) m.textContent = 'Network data needs a web server (npm run dev).';
    });
  })();

  var selUnits = new Set();
  function selectUnit(id, e) {
    if (id == null) selUnits.clear();
    else if (e && e.altKey) selUnits.delete(id);
    else if (e && (e.shiftKey || e.ctrlKey || e.metaKey)) { if (selUnits.has(id)) selUnits.delete(id); else selUnits.add(id); }
    else { selUnits.clear(); selUnits.add(id); }
    applySel();
  }
  function applySel() {
    $$('#mapSvg .map-node').forEach(function (n) { var on = selUnits.has(n.dataset.id); n.classList.toggle('is-selected', on); n.setAttribute('aria-pressed', String(on)); });
    $$('#shellTable tr[data-id]').forEach(function (tr) {
      var on = selUnits.has(tr.dataset.id);
      tr.classList.toggle('is-selected', on); tr.classList.toggle('is-onmap', on && !!mapNodes[tr.dataset.id]);
    });
    var onMap = Array.from(selUnits).filter(function (u) { return mapNodes[u]; });
    var bar = $('#ctxBar'); bar.hidden = !onMap.length;
    if (onMap.length) $('.mono', bar).textContent = onMap.length === 1 ? onMap[0] : onMap.length + ' units';
  }
  $('#ctxDone').addEventListener('click', function () { selectUnit(null); });

  // shell: tools, rail, tabs, panel toggles
  $$('#toolRail .tool').forEach(function (t) { t.addEventListener('click', function () { $$('#toolRail .tool').forEach(function (x) { x.classList.toggle('is-active', x === t); }); }); });
  $$('#shellDemo .rail-btn').forEach(function (t, i, all) { t.addEventListener('click', function () { all.forEach(function (x) { x.classList.toggle('is-active', x === t); }); }); });
  $$('#shellDemo .sh-left .sh-tabs button').forEach(function (b, i, all) { b.addEventListener('click', function () { all.forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); }); }); });
  $$('#rightTabs button').forEach(function (b, i, all) {
    b.addEventListener('click', function () {
      all.forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
      $$('#shellDemo .sh-right .tabpanel').forEach(function (p) { p.hidden = p.dataset.panel !== b.dataset.tab; });
    });
  });
  $('#toggleLeft').addEventListener('click', function () { $('#shellDemo').classList.toggle('is-left-closed'); });
  $('#toggleRight').addEventListener('click', function () { $('#shellDemo').classList.toggle('is-right-closed'); });

  /* ------------------------------------------------------------------
     Calculation points + reach demo + cursors
     ------------------------------------------------------------------ */
  (function () {
    // FloodCalculationPoint (Flood Component Library 4471:9154): tile + 16px Flood Icons colour unit glyph.
    var G = function (id, cls) { return '<i class="ico ' + (cls || '') + '" data-i="' + id + '" data-s="colour"></i>'; };
    var V = [
      ['Node · river section', 'cp--node', G('cross-section-node'), '16px glyph · 2px white · 2px grey ring = 24px', 'cross-section-node'],
      ['Node · boundary', 'cp--node', G('flow-head'), '24px overall · any 1D unit glyph', 'flow-head'],
      ['Node · structure', 'cp--node', G('arch-bridge'), '24px overall · bridges, weirs, gates…', 'arch-bridge'],
      ['Spill', 'cp--spill', G('spill', 'cp-g-spill'), '24×18 overall · 16×10 spill glyph', 'spill'],
      ['Urban 1D', 'cp--node cp--inverse', G('SWMM-urban-junction'), '24px overall · dark tile · SWMM node', 'SWMM-urban-junction'],
      ['Link', 'cp--link cp--inverse', G('link', 'ico--12'), '16px overall · dark tile · 12px glyph', 'link'],
      ['Rhombus', 'cp--rhombus', '<span class="cp-up">' + G('interpolate-node') + '</span>', '12×12 rotated 45° (16px with ring) · 18px glyph upright · interpolate / replicate', 'interpolate-node'],
      ['FM mini', 'cp--fmmini', '<span class="cp-dot cp-dot--sq"></span>', '8×8 · 1.5px border · low zoom', null],
      ['TUFLOW mini', 'cp--tfmini', '<span class="cp-dot cp-dot--tf"></span>', '8×8 circle · 1.5px dashed · no hover / selected', null, true],
      ['Gauge', 'cp--gauge', '<span class="cp-dot"></span>', '12×12 circle · 8px dot', null],
      ['Gauge number', 'cp--gnum', '<span class="cp-pill">12</span>', '24×15 · 8px radius · 12px SemiBold', null]
    ];
    var host = $('#cpGrid');
    var html = '<div class="h">Variant</div><div class="h c">Default</div><div class="h c">Hover</div><div class="h c">Selected</div><div class="h c">Snap</div><div class="h">Spec · glyph</div>';
    V.forEach(function (v) {
      html += '<div>' + v[0] + '</div>';
      ['', 'is-hover', 'is-selected', 'is-snap'].forEach(function (stc) {
        var none = v[5] && stc;
        html += '<div class="c">' + (none ? '<span class="cap">—</span>' : '<button type="button" data-theme="light" class="cp ' + v[1] + ' ' + stc + '" aria-label="' + v[0] + (stc ? ' ' + stc.slice(3) : '') + '">' + v[2] + '</button>') + '</div>';
      });
      html += '<div class="d">' + v[3] + (v[4] ? ' · <span class="mono">' + v[4] + '</span>' : '') + '</div>';
    });
    host.innerHTML = html;
    hydrate(host);

    // In-situ interactive specimen — mirrors the Figma prototype (4471:9264):
    // hover = Hover variant (instant, reverts on leave); click toggles Selected; several units can be selected at once.
    var tile = function (kind, glyph, name, x, y, label) {
      var inner = kind === 'gauge' ? '<span class="cp-dot"></span>' : kind === 'gnum' ? '<span class="cp-pill">' + glyph + '</span>' : kind === 'fmmini' ? '<span class="cp-dot cp-dot--sq"></span>'
        : kind === 'rhombus' ? '<span class="cp-up">' + G(glyph) + '</span>' : kind === 'spill' ? G(glyph, 'cp-g-spill') : kind === 'link' ? G(glyph, 'ico--12') : G(glyph);
      var cls = { node: 'cp--node', spill: 'cp--spill', rhombus: 'cp--rhombus', gauge: 'cp--gauge', gnum: 'cp--gnum', fmmini: 'cp--fmmini', urban: 'cp--node cp--inverse', link: 'cp--link cp--inverse' }[kind];
      return '<button type="button" data-theme="light" class="cp ' + cls + '" aria-pressed="false" aria-label="' + name + '" title="' + name + '" style="left:' + x + 'px;top:' + y + 'px">' + inner + '</button>' +
        (label ? '<span class="lbl" style="left:' + x + 'px;top:' + (y + 14) + 'px">' + label + '</span>' : '');
    };
    var main = [[60, 205, 'node', 'flow-head', 'Upstream boundary FH01', 'FH01'], [150, 172, 'node', 'cross-section-node', 'River section M010', 'M010'], [240, 156, 'rhombus', 'interpolate-node', 'Interpolate I01', 'I01'],
      [330, 178, 'node', 'arch-bridge', 'Arch bridge B01', 'B01'], [420, 222, 'node', 'cross-section-node', 'River section M014', 'M014'], [510, 214, 'node', 'cross-section-node', 'River section M016', 'M016'],
      [600, 172, 'node', 'cross-section-node', 'River section M018', 'M018'], [700, 148, 'rhombus', 'replicate-node', 'Replicate R01', 'R01'], [800, 150, 'node', 'outfall', 'Downstream boundary OF01', 'OF01']];
    var extra = [[430, 292, 'spill', 'spill', 'Spill S01', 'S01'], [520, 112, 'gauge', '', 'Gauge 2134', '2134'], [300, 88, 'gnum', '12', 'Gauge 12 reading', null],
      [200, 290, 'urban', 'SWMM-urban-junction', 'Urban node U01', 'U01'], [250, 300, 'link', 'link', 'Link L01', null],
      [100, 80, 'fmmini', '', 'FM unit at low zoom', null], [780, 270, 'fmmini', '', 'FM unit at low zoom', null], [640, 300, 'fmmini', '', 'FM unit at low zoom', null]];
    var pl = function (pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(''); };
    var svgMap = '<svg viewBox="0 0 880 340" aria-hidden="true"><path class="river" d="M-20 230 C 120 160, 260 140, 330 180 S 520 240, 600 175 S 780 130, 900 150"/>' +
      '<path class="net" d="' + pl(main.slice(0, 2)) + '"/><path class="net" d="' + pl(main.slice(3, 7)) + '"/>' +
      '<path class="net net--interp" d="' + pl(main.slice(1, 4)) + '"/><path class="net net--interp" d="' + pl(main.slice(6, 9)) + '"/>' +
      '<path class="net" d="M420 222 L430 292"/><path class="net" d="M200 290 L250 300"/></svg>';
    var situ = $('#cpSitu');
    if (situ) {
      situ.innerHTML = svgMap + main.concat(extra).map(function (u) { return tile(u[2], u[3], u[4], u[0], u[1], u[5]); }).join('');
      hydrate(situ);
      var selCount = function () { var n = situ.querySelectorAll('.cp.is-selected').length; $('#cpSelCount').textContent = n + ' selected'; };
      // Desktop GIS selection (1D-network prototype): click = select only this; Shift/Ctrl/Cmd = add/remove; Alt = deselect;
      // click empty canvas or Escape = clear. Keyboard Enter/Space behaves like Shift-click (toggle) so it never wipes a selection.
      var setSel = function (b, on) { b.classList.toggle('is-selected', on); b.setAttribute('aria-pressed', String(on)); };
      var clearSel = function () { Array.prototype.forEach.call(situ.querySelectorAll('.cp.is-selected'), function (b) { setSel(b, false); }); selCount(); };
      situ.addEventListener('click', function (e) {
        var b = e.target.closest('.cp');
        if (!b) { clearSel(); return; }
        var keyboard = e.detail === 0;
        if (e.altKey) setSel(b, false);
        else if (e.shiftKey || e.ctrlKey || e.metaKey || keyboard) setSel(b, !b.classList.contains('is-selected'));
        else { clearSel(); setSel(b, true); }
        selCount();
      });
      situ.addEventListener('keydown', function (e) { if (e.key === 'Escape') clearSel(); });
      $('#cpClear').addEventListener('click', clearSel);
    }
    // Results variants: FloodCalcPointFlow / FloodInterpolateFlow / FloodSpillFlow + FM-Flow-Direction-Line
    var fr = $('#cpFlow');
    if (fr) {
      var fline = '<svg viewBox="0 0 120 20" aria-hidden="true"><line class="flowline" x1="4" y1="10" x2="116" y2="10"/></svg>';
      fr.innerHTML = '<span class="cp cp--node cp--flow" data-theme="light" role="img" aria-label="FloodCalcPointFlow"><span class="cp-flow"></span></span>' + fline +
        '<span class="cp cp--rhombus cp--flow" data-theme="light" role="img" aria-label="FloodInterpolateFlow"><span class="cp-up"><span class="cp-flow"></span></span></span>' + fline +
        '<span class="cp cp--spill cp--flow" data-theme="light" role="img" aria-label="FloodSpillFlow"><span class="cp-flow"></span></span>' +
        '<span class="cap" style="margin-left:16px">Flow glyph approximated; production uses the library Flow1–4 artwork.</span>';
      $('#cpFlowToggle').addEventListener('click', function (e) {
        var paused = fr.classList.toggle('is-paused');
        e.currentTarget.textContent = paused ? 'Play' : 'Pause'; e.currentTarget.setAttribute('aria-pressed', String(paused));
      });
    }

    // reach demo
    var s = $('#reachDemo');
    var reach = function (y, c, dash) { return '<path d="M20 ' + y + ' C 120 ' + (y - 30) + ', 200 ' + (y + 30) + ', 300 ' + y + '" class="map-reach" style="stroke:var(' + c + ')' + (dash ? ';stroke-dasharray:6 4' : '') + '"/>'; };
    s.innerHTML =
      reach(40, '--reach-1') + reach(70, '--reach-2') + reach(100, '--reach-3') + reach(125, '--reach-1', true) +
      '<text x="20" y="20" class="map-label">--reach-1…6 · 2px</text><text x="310" y="129" class="map-label">7th: hue 1 + dash</text>' +
      '<rect x="370" y="60" width="20" height="20" rx="2" style="fill:var(--map-node-fill);stroke:var(--map-node-stroke)"/>' +
      '<path d="M390 70 L520 52" style="stroke:var(--edit-pending);stroke-width:2;stroke-dasharray:5 4;fill:none"/>' +
      '<circle cx="520" cy="52" r="5" style="fill:var(--surface-0);stroke:var(--edit-pending);stroke-width:2"/>' +
      '<text x="370" y="108" class="map-label">Pending link · --edit-pending</text>' +
      '<path d="M600 30 L720 24 L760 90 L640 112 Z" style="fill:var(--surface-hover);stroke:var(--map-vertex);stroke-width:1"/>' +
      [[600, 30], [720, 24], [640, 112]].map(function (p) { return '<rect x="' + (p[0] - 4) + '" y="' + (p[1] - 4) + '" width="8" height="8" style="fill:var(--map-vertex);stroke:#fff;stroke-width:1"/>'; }).join('') +
      '<rect x="756" y="86" width="8" height="8" style="fill:var(--edit-active);stroke:#fff;stroke-width:1"/>' +
      '<text x="600" y="134" class="map-label">Vertices · selected = --edit-active</text>' +
      '<text x="800" y="60" class="map-label">M016</text>' +
      '<text x="800" y="84" class="map-label">M017</text>' +
      '<text x="800" y="108" class="map-label" style="font-family:var(--font-system)">Mono + halo · never highlighted</text>';

    // cursors row
    var arrow = function (fill) { return '<svg viewBox="0 0 16 16"><path d="M1 1 L1 15 L5 11.5 L8 16 L10 15 L7.5 10.5 L12 10.5 Z" style="fill:var(' + fill + ');stroke:var(--surface-0);stroke-width:1"/></svg>'; };
    var people = [['--collab-1', 'Lena'], ['--collab-2', 'Callum'], ['--collab-3', 'Daniel'], ['--collab-4', 'Sofia'], ['--collab-5', 'Hugo']];
    $('#cursorRow').innerHTML =
      '<div class="stack" style="align-items:center"><span class="cur">' + arrow('--icon-primary') + '</span><span class="cap">Local — never coloured</span></div>' +
      people.map(function (p) { return '<div class="stack" style="align-items:center"><span class="cur">' + arrow(p[0]) + '<span class="cur__tag" style="background:var(' + p[0] + ')">' + p[1] + '</span></span><span class="cap">' + p[0] + '</span></div>'; }).join('') +
      '<div class="stack" style="align-items:center"><span class="cur cur--agent">' + arrow('--agent-cursor') + '<span class="cur__tag">Flood IQ</span></span><span class="cap">--agent-cursor</span></div>' +
      '<div class="stack" style="align-items:center"><span class="sh-presence" style="display:flex"><span class="avatar" style="--ring:var(--collab-1)">LW</span><span class="avatar" style="--ring:var(--collab-3)">DO</span><span class="avatar" style="--ring:var(--collab-4)">SR</span></span><span class="cap">Presence in top nav</span></div>';
  })();

  /* ------------------------------------------------------------------
     Hydrograph
     ------------------------------------------------------------------ */
  var hydroCursor = null;
  (function () {
    var s = $('#hydro'), W = 960, H = 340, L = 56, R = 150, T = 28, B = 36, T0 = 0, T1 = 60, Y0 = 8, Y1 = 14, NOW = 35.7;
    var X = function (t) { return L + (t - T0) / (T1 - T0) * (W - L - R); };
    var Y = function (v) { return T + (1 - (v - Y0) / (Y1 - Y0)) * (H - T - B); };
    var base = function (t) { return 8.6 + 4.2 * Math.exp(-Math.pow((t - 44) / 11, 2)); };
    var obs = function (t) { return base(t) + 0.06 * Math.sin(t * 1.7) + 0.03 * Math.cos(t * 3.1); };
    var mod = function (t) { return 8.5 + 4.45 * Math.exp(-Math.pow((t - 43) / 11.5, 2)); };
    var ai = function (t) { return 8.6 + 4.7 * Math.exp(-Math.pow((t - 42.5) / 10, 2)); };
    var bw = function (t) { return 0.05 + 0.028 * (t - NOW); };
    var GAP = [19, 23];
    var path = function (f, a, b, st) { var d = ''; for (var t = a; t <= b + 1e-9; t += st) d += (d ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(f(t)).toFixed(1); return d; };
    var out = '';
    for (var v = 8; v <= 14; v += 1) out += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (L - 8) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + v.toFixed(1) + '</text>';
    for (var t = 0; t <= 60; t += 6) {
      var d = new Date(Date.UTC(2026, 10, 26, t)); var lbl = (t % 24 === 0) ? (d.getUTCDate() + ' Nov') : ('0' + d.getUTCHours()).slice(-2) + ':00';
      out += '<line class="axis" x1="' + X(t) + '" x2="' + X(t) + '" y1="' + (H - B) + '" y2="' + (H - B + 4) + '"/><text x="' + X(t) + '" y="' + (H - B + 16) + '" text-anchor="middle">' + lbl + '</text>';
    }
    out += '<line class="axis" x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '"/>';
    out += '<text x="' + (L - 8) + '" y="' + (T - 12) + '" text-anchor="end">mAOD</text>';
    // forecast band
    var up = '', dn = '';
    for (var t2 = NOW; t2 <= T1 + 1e-9; t2 += 0.5) { up += (up ? 'L' : 'M') + X(t2).toFixed(1) + ' ' + Y(base(t2) + bw(t2)).toFixed(1); }
    for (var t3 = T1; t3 >= NOW - 1e-9; t3 -= 0.5) { dn += 'L' + X(t3).toFixed(1) + ' ' + Y(base(t3) - bw(t3)).toFixed(1); }
    out += '<path class="band" d="' + up + dn + 'Z"/>';
    // thresholds
    [[12.4, 'thr--bank', 'Bank 12.40 mAOD'], [12.0, 'thr--warn', 'Warning 12.00 mAOD'], [11.2, 'thr--alert', 'Alert 11.20 mAOD']].forEach(function (th) {
      out += '<line class="thr ' + th[1] + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(th[0]) + '" y2="' + Y(th[0]) + '"/><text class="thr-label" x="' + (W - R + 6) + '" y="' + (Y(th[0]) + 3) + '">' + th[2] + '</text>';
    });
    // gap
    out += '<rect class="gap-band" x="' + X(GAP[0]) + '" y="' + T + '" width="' + (X(GAP[1]) - X(GAP[0])) + '" height="' + (H - T - B) + '"/><text class="gap-label" x="' + ((X(GAP[0]) + X(GAP[1])) / 2) + '" y="' + (T + 12) + '" text-anchor="middle">NO DATA</text>';
    // series
    out += '<path class="s-mod" d="' + path(mod, 0, 60, 0.5) + '"/>';
    out += '<path class="s-obs" d="' + path(obs, 0, GAP[0], 0.5) + '"/><path class="s-obs" d="' + path(obs, GAP[1], NOW, 0.5) + '"/>';
    for (var tp = 0; tp <= NOW; tp += 3) { if (tp > GAP[0] && tp < GAP[1]) continue; out += '<circle class="s-obs-pt" r="2.5" cx="' + X(tp) + '" cy="' + Y(obs(tp)) + '"/>'; }
    out += '<path class="s-fc" d="' + path(base, NOW, 60, 0.5) + '"/>';
    out += '<path class="s-ai" d="' + path(ai, NOW, 54, 0.5) + '"/>';
    for (var ta = NOW + 3; ta <= 54; ta += 6) out += '<circle class="s-ai-pt" r="3" cx="' + X(ta) + '" cy="' + Y(ai(ta)) + '"/>';
    // now
    out += '<line class="now" x1="' + X(NOW) + '" x2="' + X(NOW) + '" y1="' + T + '" y2="' + (H - B) + '"/><text class="now-label" x="' + (X(NOW) + 4) + '" y="' + (T + 24) + '">NOW 11:42</text>';
    out += '<line class="cursor-line" id="hydroCur" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" style="opacity:0"/>';
    out += '<rect id="hydroHit" x="' + L + '" y="' + T + '" width="' + (W - L - R) + '" height="' + (H - T - B) + '" style="fill:transparent"/>';
    s.innerHTML = out;

    var tip = $('#hydroTip'), cur = $('#hydroCur');
    function fmtT(t) { var d = new Date(Date.UTC(2026, 10, 26, 0, Math.round(t * 60))); return d.getUTCDate() + ' Nov ' + ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); }
    function show(t, px, py) {
      cur.setAttribute('x1', X(t)); cur.setAttribute('x2', X(t)); cur.style.opacity = 1;
      if (px == null) return;
      var lines = ['<b>' + fmtT(t) + ' GMT</b>'];
      if (t <= NOW) lines.push((t > GAP[0] && t < GAP[1]) ? 'Observed  NO DATA · last 11.07 @ ' + fmtT(GAP[0]) : 'Observed  ' + obs(t).toFixed(3) + ' mAOD · gauge 2134');
      lines.push('Modelled  ' + mod(t).toFixed(3) + ' mAOD · Q100_CC');
      if (t >= NOW) lines.push('Forecast  ' + base(t).toFixed(3) + ' ±' + bw(t).toFixed(2) + ' · +' + (t - NOW).toFixed(1) + 'h');
      if (t >= NOW && t <= 54) lines.push('Flood IQ  ' + ai(t).toFixed(3) + ' mAOD');
      tip.innerHTML = lines.join('<br>'); hydrate(tip); tip.style.opacity = 1;
      var wr = s.parentElement.getBoundingClientRect();
      var left = px - wr.left + 12; if (left > wr.width - 260) left = px - wr.left - 250;
      tip.style.left = left + 'px'; tip.style.top = (py - wr.top + 12) + 'px';
    }
    hydroCursor = function (t) { show(t); };
    s.addEventListener('mousemove', function (e) {
      var r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
      if (x < L || x > W - R) { tip.style.opacity = 0; return; }
      show(T0 + (x - L) / (W - L - R) * (T1 - T0), e.clientX, e.clientY);
    });
    s.addEventListener('mouseleave', function () { tip.style.opacity = 0; });

    var lg = [['Observed · gauge 2134 · 11:42', '<line x1="0" y1="5" x2="28" y2="5" style="stroke:var(--series-observed);stroke-width:1.5"/><circle cx="14" cy="5" r="2.5" style="fill:var(--series-observed)"/>'],
      ['Modelled · Q100_CC', '<line x1="0" y1="5" x2="28" y2="5" style="stroke:var(--series-modelled);stroke-width:1.5"/>'],
      ['Forecast · issued 11:00 · +24h', '<rect x="0" y="1" width="28" height="8" style="fill:var(--series-forecast-band)"/><line x1="0" y1="5" x2="28" y2="5" style="stroke:var(--series-forecast);stroke-width:1.5;stroke-dasharray:5 3"/>'],
      ['Flood IQ estimate', '<line x1="0" y1="5" x2="28" y2="5" style="stroke:var(--agent-accent);stroke-width:1.5;stroke-dasharray:1 3;stroke-linecap:round"/><circle cx="14" cy="5" r="2.5" style="fill:var(--surface-0);stroke:var(--agent-accent)"/>'],
      ['Missing — never interpolated', '<rect x="0" y="0" width="28" height="10" style="fill:var(--absence-inactive)"/>']];
    $('#hydroLegend').innerHTML = lg.map(function (l) { return '<span><svg viewBox="0 0 28 10" style="overflow:visible">' + l[1] + '</svg>' + l[0] + '</span>'; }).join('');

    // animator
    var slider = $('#animSlider'), timeLbl = $('#animTime'), playing = null;
    function sync() { var t = slider.value / 2; timeLbl.textContent = fmtT(t); hydroCursor(t); }
    slider.addEventListener('input', sync);
    $('#animPlay').addEventListener('click', function (e) {
      var b = e.currentTarget;
      if (playing) { clearInterval(playing); playing = null; b.innerHTML = ico('play'); b.setAttribute('aria-label', 'Play'); }
      else { playing = setInterval(function () { slider.value = (+slider.value + 1) % 121; sync(); }, 120); b.innerHTML = ico('pause'); b.setAttribute('aria-label', 'Pause'); }
      hydrate(b);
    });
    sync();
  })();

  /* ------------------------------------------------------------------
     Long section
     ------------------------------------------------------------------ */
  (function () {
    var s = $('#longsec'), W = 960, H = 280, L = 56, R = 32, T = 28, B = 40, C1 = 2400, Y0 = 6, Y1 = 14;
    var X = function (c) { return L + c / C1 * (W - L - R); }, Y = function (v) { return T + (1 - (v - Y0) / (Y1 - Y0)) * (H - T - B); };
    var bed = function (c) { return 9.4 - 0.0011 * c + 0.22 * Math.sin(c / 170); };
    var bank = function (c) { return bed(c) + 3.3 + 0.25 * Math.sin(c / 260); };
    var wsl = function (c) { return 11.9 - 0.00105 * c + 0.08 * Math.sin(c / 300); };
    var P = function (f) { var d = ''; for (var c = 0; c <= C1; c += 20) d += (d ? 'L' : 'M') + X(c).toFixed(1) + ' ' + Y(f(c)).toFixed(1); return d; };
    var o = '';
    for (var v = 6; v <= 14; v += 2) o += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '"/><text x="' + (L - 8) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + v.toFixed(1) + '</text>';
    for (var c = 0; c <= C1; c += 400) o += '<text x="' + X(c) + '" y="' + (H - 8) + '" text-anchor="middle">' + c.toLocaleString('en-GB').replace(',', ' ') + (c === C1 ? ' m' : '') + '</text>';
    o += '<text x="' + (L - 8) + '" y="' + (T - 12) + '" text-anchor="end">mAOD</text>';
    var water = P(wsl); for (var c2 = C1; c2 >= 0; c2 -= 20) water += 'L' + X(c2).toFixed(1) + ' ' + Y(bed(c2)).toFixed(1);
    o += '<path class="ls-water" d="' + water + 'Z"/><path class="ls-wsl" d="' + P(wsl) + '"/><path class="ls-bank" d="' + P(bank) + '"/><path class="ls-bed" d="' + P(bed) + '"/>';
    var ids = ['M010', 'M012', 'M014', 'M016', 'M018', 'M020', 'M022', 'M024', 'M026', 'M028'];
    ids.forEach(function (id, i) {
      var ch = 120 + i * 240;
      o += '<line class="ls-tick" x1="' + X(ch) + '" x2="' + X(ch) + '" y1="' + Y(bed(ch)) + '" y2="' + (Y(bed(ch)) + 6) + '"/><text class="ls-unit" data-ch="' + ch + '" x="' + X(ch) + '" y="' + (Y(bed(ch)) + 18) + '" text-anchor="middle">' + id + '</text>';
    });
    o += '<line class="cursor-line" id="lsCur" y1="' + T + '" y2="' + (H - B) + '" style="opacity:0"/>';
    s.innerHTML = o;
    var tip = $('#lsTip'), cur = $('#lsCur'), units = $$('.ls-unit', s);
    s.addEventListener('mousemove', function (e) {
      var r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
      if (x < L || x > W - R) { tip.style.opacity = 0; cur.style.opacity = 0; return; }
      var ch = (x - L) / (W - L - R) * C1, near = null, nd = 1e9;
      units.forEach(function (u) { var d = Math.abs(+u.dataset.ch - ch); u.classList.remove('is-hot'); if (d < nd) { nd = d; near = u; } });
      if (near && nd < 120) near.classList.add('is-hot');
      cur.setAttribute('x1', X(ch)); cur.setAttribute('x2', X(ch)); cur.style.opacity = 1;
      tip.innerHTML = (near && nd < 120 ? '<b>' + near.textContent + '</b> · ' : '') + 'ch ' + ch.toFixed(1) + ' m<br>WSL ' + wsl(ch).toFixed(3) + ' mAOD<br>Bed ' + bed(ch).toFixed(3) + ' · Depth ' + (wsl(ch) - bed(ch)).toFixed(3) + ' m';
      tip.style.opacity = 1;
      var wr = s.parentElement.getBoundingClientRect(), left = e.clientX - wr.left + 12; if (left > wr.width - 200) left -= 210;
      tip.style.left = left + 'px'; tip.style.top = (e.clientY - wr.top + 12) + 'px';
    });
    s.addEventListener('mouseleave', function () { tip.style.opacity = 0; cur.style.opacity = 0; units.forEach(function (u) { u.classList.remove('is-hot'); }); });
  })();

  /* ------------------------------------------------------------------
     Flood IQ panel
     ------------------------------------------------------------------ */
  function buildIQ(compact) {
    var w = h('div', { class: 'iq' + (compact ? '' : ' iq--card') });
    w.innerHTML =
      '<div class="iq__head"><span class="t">Flood IQ</span>' +
        '<button class="btn btn--ghost btn--sm">Roughness review ' + ico('down-arrow', 'ico--12') + '</button>' +
        '<button class="btn btn--ghost btn--icon btn--sm" aria-label="More">' + ico('ellipsis-hor') + '</button>' +
        '<button class="btn btn--ghost btn--icon btn--sm" aria-label="Full screen">' + ico('open-full') + '</button></div>' +
      '<div class="iq__perm"><div class="r">' + ico('lock', 'ico--12') + 'Permissions: <span class="mono">read model · propose edits</span>' + ico('information', 'ico--12') + '</div>' +
        '<div class="r">Credits <span class="mono">1,240</span> left · MCP <span class="mono">2</span> connected</div></div>' +
      '<div class="iq__msgs">' +
        '<div class="msg msg--me">Check roughness on the Ironbridge reach against the channel descriptions.</div>' +
        '<div class="msg msg--agent"><div class="msg__who">Flood IQ<span class="cap">11:42</span></div>' +
          'Three river sections have Manning\'s <span class="mono">n</span> below the range for "winding, some weeds and stones". I\'d raise them to <span class="mono">0.040</span>.' +
          '<details><summary>Reasoning</summary><p>Compared survey photos and channel descriptions for <span class="mono">M012–M016</span> against Chow (1959) Table 5-6. Values of <span class="mono">0.035</span> sit at the lower bound for this class; peak stage at <span class="mono">M016</span> is sensitive (+<span class="mono">0.08 m</span> per <span class="mono">0.005</span>).</p></details>' +
          '<div class="proposal"><div class="proposal__h">Proposed change<span class="cap">3 units</span></div>' +
            '<div class="proposal__rows"><div><span>M012</span><span>n</span><span><span class="from">0.035</span> → <span class="to">0.040</span></span></div><div><span>M014</span><span>n</span><span><span class="from">0.035</span> → <span class="to">0.040</span></span></div><div><span>M016</span><span>n</span><span><span class="from">0.035</span> → <span class="to">0.040</span></span></div></div>' +
            '<div class="proposal__f"><button class="btn btn--ghost btn--sm" data-act="preview">' + ico('show-selected') + 'Preview on map</button><span class="spacer"></span><button class="btn btn--secondary btn--sm" data-act="reject">Reject</button><button class="btn btn--primary btn--sm" data-act="accept">Accept</button></div>' +
            '<div class="proposal__done">' + ico('check', '', null) + '<span>Accepted · by Flood IQ · <span class="mono">11:43</span></span><span class="spacer" style="flex:1"></span><button class="btn btn--ghost btn--sm" data-act="undo">' + ico('undo') + 'Undo</button></div>' +
          '</div>' +
          '<div class="follow"><span class="pulse"></span><span>Following agent</span><button class="btn btn--link" data-act="follow">Stop following</button></div>' +
        '</div>' +
      '</div>' +
      '<div class="iq__composer"><button class="btn btn--ghost btn--icon" aria-label="Add context, MCP tools, agents">' + ico('add') + '</button>' +
        '<div class="input-wrap"><input placeholder="Ask Flood IQ to…" aria-label="Ask Flood IQ"></div>' +
        '<button class="btn btn--primary btn--icon" aria-label="Send">' + ico('up-arrow') + '</button></div>';

    var prop = $('.proposal', w);
    w.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var a = b.dataset.act, pv = $('#agentPreview');
      if (a === 'accept') { prop.classList.add('is-accepted'); prop.classList.remove('is-rejected'); }
      if (a === 'reject') { prop.classList.add('is-rejected'); }
      if (a === 'undo') { prop.classList.remove('is-accepted'); }
      if (a === 'preview' && pv) { pv.style.display = pv.style.display === 'none' ? '' : 'none'; }
      if (a === 'follow') { var f = b.closest('.follow'); var on = b.textContent === 'Stop following'; b.textContent = on ? 'Follow agent' : 'Stop following'; $('span:nth-child(2)', f).textContent = on ? 'Not following' : 'Following agent'; $('.pulse', f).style.visibility = on ? 'hidden' : ''; }
    });
    var input = $('.iq__composer input', w), msgs = $('.iq__msgs', w);
    function send() {
      var v = input.value.trim(); if (!v) return; input.value = '';
      msgs.appendChild(h('div', { class: 'msg msg--me' }, esc(v)));
      var reply = h('div', { class: 'msg msg--agent' });
      reply.innerHTML = '<div class="msg__who">Flood IQ<span class="cap">now</span></div>That needs a sensitivity run on <span class="mono">Q100_CC</span>.' +
        '<div class="cost">' + ico('stopwatch') + '<span>Estimated cost</span><span class="mono">≈ 40 credits</span></div>' +
        '<div class="row" style="margin-top:8px;gap:4px;justify-content:flex-end"><button class="btn btn--secondary btn--sm">Cancel</button><button class="btn btn--primary btn--sm">Run · 40 credits</button></div>';
      msgs.appendChild(reply); hydrate(reply); msgs.scrollTop = msgs.scrollHeight;
    }
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
    $('.iq__composer .btn--primary', w).addEventListener('click', send);
    return w;
  }
  $('#iqHost').appendChild(buildIQ(false));
  $('#shellDemo [data-panel="iq"]').appendChild(buildIQ(true));

  /* ------------------------------------------------------------------
     Contrast audit — APCA leads, WCAG 2 is the subset check
     APCA-W3 0.0.98G-4g (Myndex). Lc is signed: + dark-on-light, − light-on-dark.
     ------------------------------------------------------------------ */
  function apcaY(c) {
    return 0.2126729 * Math.pow(c[0] / 255, 2.4) + 0.7151522 * Math.pow(c[1] / 255, 2.4) + 0.0721750 * Math.pow(c[2] / 255, 2.4);
  }
  function apcaLc(txt, bg) {
    var blkThrs = 0.022, blkClmp = 1.414, t = apcaY(txt), b = apcaY(bg);
    t = t > blkThrs ? t : t + Math.pow(blkThrs - t, blkClmp);
    b = b > blkThrs ? b : b + Math.pow(blkThrs - b, blkClmp);
    if (Math.abs(b - t) < 0.0005) return 0;
    var out;
    if (b > t) { var s = (Math.pow(b, 0.56) - Math.pow(t, 0.57)) * 1.14; out = s < 0.1 ? 0 : s - 0.027; }
    else { var s2 = (Math.pow(b, 0.65) - Math.pow(t, 0.62)) * 1.14; out = s2 > -0.1 ? 0 : s2 + 0.027; }
    return out * 100;
  }
  function pairColours(fgName, bgName) {
    var base = rgba(raw('--surface-0'));
    var bg = over(rgba(raw(bgName)), base);
    return { fg: over(rgba(raw(fgName)), bg), bg: bg };
  }

  // Role → [APCA |Lc| target, WCAG 2 ratio target or null, label]
  var ROLES = {
    body:    [75, 4.5, 'Body / UI text 12–14px'],
    fine:    [60, 3,   'Fine-detail icon 16px'],
    ring:    [45, 3,   'Ring, solid mark'],
    spot:    [30, null, 'Spot-readable (disabled)'],
    divider: [15, null, 'Non-semantic divider']
  };
  var PAIRS = [
    ['--text-primary', '--surface-0', 'body', 'Body text on shell'],
    ['--text-secondary', '--surface-0', 'body', 'Labels on shell'],
    ['--text-tertiary', '--surface-0', 'body', 'Provenance on shell'],
    ['--text-primary', '--surface-1', 'body', 'Text in popover / dialog'],
    ['--text-primary', '--surface-3', 'body', 'Text in input'],
    ['--text-on-selected', '--surface-selected', 'body', 'Selected row'],
    ['--action-primary-text', '--action-primary', 'body', 'Primary button'],
    ['--action-danger-text', '--action-danger', 'body', 'Danger button'],
    ['--text-invert', '--surface-1-invert', 'body', 'Tooltip'],
    ['--text-link', '--surface-0', 'body', 'Link'],
    ['--state-error', '--surface-0', 'body', 'Error message'],
    ['--text-on-brand', '--surface-brand', 'body', 'Text on surface-brand (accepted exception, Q18)'],
    ['--icon-primary', '--surface-0', 'fine', 'Default icon'],
    ['--icon-secondary', '--surface-0', 'fine', 'Secondary icon'],
    ['--icon-active', '--surface-brand', 'fine', 'Active rail icon'],
    ['--agent-accent', '--surface-0', 'fine', 'Agent accent (cursor, AI series)'],
    ['--border-focus', '--surface-0', 'ring', 'Focus ring'],
    ['--edit-active', '--surface-0', 'ring', 'Edit ring on shell'],
    ['--border-selected', '--surface-0', 'ring', 'Selected outline'],
    ['--text-disabled', '--surface-0', 'spot', 'Disabled text'],
    ['--border-primary', '--surface-0', 'divider', 'Divider']
  ];
  function tierOf(a) { return a >= 90 ? 'Preferred' : a >= 75 ? 'Body' : a >= 60 ? 'Content' : a >= 45 ? 'Large / solid' : a >= 30 ? 'Spot' : a >= 15 ? 'Divider' : 'Invisible'; }
  function renderContrast() {
    var counts = { pass: 0, warn: 0, fail: 0 };
    var rows = PAIRS.map(function (p) {
      var role = ROLES[p[2]], c = pairColours(p[0], p[1]);
      var lc = apcaLc(c.fg, c.bg), a = Math.abs(lc);
      var l1 = lum(c.fg), l2 = lum(c.bg), r = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      var apcaOk = a >= role[0], wcagOk = role[1] == null || r >= role[1];
      var k = role[1] == null ? (apcaOk ? 'pass' : 'fail') : apcaOk && wcagOk ? 'pass' : (apcaOk || wcagOk) ? 'warn' : 'fail';
      counts[k]++;
      var verdict = k === 'pass' ? '<span class="pf pf--pass">' + ico('check', 'ico--12') + 'Pass</span>'
        : k === 'warn' ? '<span class="pf pf--large">' + ico('warning', 'ico--12') + (apcaOk ? 'APCA only' : 'WCAG 2 only') + '</span>'
        : '<span class="pf pf--fail">' + ico('cancel', 'ico--12') + 'Fail</span>';
      var bar = '<span class="lc-bar" style="--w:' + Math.min(100, a / 106 * 100).toFixed(0) + '%;--k:var(' + (apcaOk ? '--state-success' : a >= role[0] - 15 ? '--state-warning' : '--state-error') + ')"><span></span></span>';
      var sample = p[2] === 'body' || p[2] === 'spot' ? 'Aa 12.40' : p[2] === 'divider' ? '────' : '● ' + ico('check', 'ico--12');
      return '<tr><td><span class="ct-sample" style="color:var(' + p[0] + ');background:var(' + p[1] + ')">' + sample + '</span></td>' +
        '<td>' + p[3] + '<div class="cap">' + p[0] + ' on ' + p[1] + '</div></td>' +
        '<td class="num"><span class="lc">' + (lc >= 0 ? '+' : '−') + a.toFixed(1) + '</span>' + bar + '</td>' +
        '<td><span class="mono">Lc ' + role[0] + '</span> <span class="cap">' + tierOf(a) + '</span></td>' +
        '<td class="num ratio">' + r.toFixed(2) + ':1 <span class="cap">' + (role[1] == null ? 'n/a' : (wcagOk ? '≥ ' : '< ') + role[1]) + '</span></td>' +
        '<td>' + verdict + '</td></tr>';
    }).join('');
    var tbl = $('#contrastTable');
    tbl.innerHTML = '<thead><tr><th>Sample</th><th>Pair</th><th class="num">APCA Lc</th><th>Target · achieved tier</th><th class="num">WCAG 2 ratio</th><th>Result · ' + theme() + '</th></tr></thead><tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td colspan="6" class="cap" style="padding-top:12px"><span class="mono">' + counts.pass + '</span> pass · <span class="mono">' + counts.warn + '</span> meet one method only · <span class="mono">' + counts.fail + '</span> fail</td></tr></tfoot>';
    hydrate(tbl);
  }
  onTheme(renderContrast);

  /* Q18 decision aid: text vs icons on --surface-brand, both themes, live APCA + WCAG 2 */
  (function () {
    var host = $('#q18Grid'); if (!host) return;
    var OPTS = [
      ['A', 'Icon only on --surface-brand', 'Current rule: active rail mode / tool.', 'icon', '<span class="q18-s q18-icon" style="background:var(--surface-brand);color:var(--icon-active)">' + ico('cross-section', 'ico--20') + '</span>'],
      ['B', '12px text on --surface-brand — CHOSEN', 'Designer decision: short active-state labels only; accepted exception below AA.', 'text12', '<span class="q18-s q18-t12" style="background:var(--surface-brand);color:var(--text-on-brand)">FM 1D mode</span>'],
      ['C', '16px SemiBold text on --surface-brand', 'Large-text exception only (start page, empty state).', 'text16', '<span class="q18-s q18-t16" style="background:var(--surface-brand);color:var(--text-on-brand)">Open model</span>'],
      ['D', '12px text on --surface-selected instead', 'Use the selected surface whenever a label is needed.', 'text12', '<span class="q18-s q18-t12" style="background:var(--surface-selected);color:var(--text-on-selected)">FM 1D mode</span>'],
      ['E', 'Darker brand fill for text', 'Proposal: a new token (e.g. --surface-brand-strong) = blue-900 in dark, brand blue p1 in light.', 'text12', '<span class="q18-s q18-t12 q18-strong">FM 1D mode</span>']
    ];
    var NEED = { icon: [60, 3], text12: [75, 4.5], text16: [60, 3] };
    host.innerHTML = '<div class="q18-head"><span></span><span class="cap">Dark</span><span class="cap">Light</span></div>' + OPTS.map(function (o) {
      var cell = function (th) { return '<div class="q18-cell" data-theme="' + th + '">' + o[4] + '<span class="q18-m" data-need="' + o[3] + '"></span></div>'; };
      return '<div class="q18-row"><div><b class="mono">' + o[0] + '</b> ' + o[1] + '<div class="cap" style="font-family:var(--font-system);margin-top:4px">' + o[2] + '</div></div>' + cell('dark') + cell('light') + '</div>';
    }).join('') +
      '<p class="prose prose--s" style="margin-top:12px"><strong>Decision: B</strong> (designer decision). 12px white text on <code>--surface-brand</code> is allowed for short active-state labels, with weight or an icon as a second signal. It stays below WCAG AA in both themes, so the audit keeps flagging it. Products that must claim WCAG 2.x AA use D instead. Rules in <code>tokens.md</code> §4.5.</p>';
    function measure() {
      $$('.q18-cell', host).forEach(function (c) {
        var s = $('.q18-s', c), cs = getComputedStyle(s), need = NEED[$('.q18-m', c).dataset.need];
        var bg = rgba(cs.backgroundColor), fg = over(rgba(cs.color), bg);
        var lc = Math.abs(apcaLc(fg, bg)), l1 = lum(fg), l2 = lum(bg), r = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        var ok = lc >= need[0] && r >= need[1], half = lc >= need[0] || r >= need[1];
        $('.q18-m', c).innerHTML = '<span class="pf ' + (ok ? 'pf--pass' : half ? 'pf--large' : 'pf--fail') + '">' + ico(ok ? 'check' : half ? 'warning' : 'cancel', 'ico--12') + (ok ? 'Pass' : half ? 'One method' : 'Fail') + '</span> <span class="mono">Lc ' + lc.toFixed(0) + ' · ' + r.toFixed(2) + ':1</span>';
      });
      hydrate(host);
    }
    onTheme(measure);
  })();

  /* ------------------------------------------------------------------
     Checklist
     ------------------------------------------------------------------ */
  (function () {
    var items = ['Product, platform and theme declared; tokens.css linked.', 'Placed in the suite shell; no new zones.', 'No hex/rgb/named colours, no --ui-*/--brand-* in components.',
      'Plex Sans for language, Plex Mono for data; 12px default; weights 400/500/600 only.', 'Radius: 2 rows/units, 4 controls, 8 floating and dialogs, 12–20 large surfaces only, round for pills and map controls.',
      'Shadow only on floating-over-map elements and overlays.', 'Library components used by Figma name where they exist.', 'Blue = selected, orange = editing; severity colours only for flood risk.',
      'Every value has a unit; time series show provenance and a now line.', 'Absence typed; reason available in one hover; no interpolation across gaps.', 'Flood IQ changes previewed, attributed and undoable.',
      'Icons from Flood Icons only (npm flood-icons-fi or the tool), 16px default; colour icons use --fi-* tokens.', 'Focus ring visible; Escape closes overlays; tab order follows the zones left → right.',
      'Dark and light both checked; APCA Lc targets met (75 text, 60 icons, 45 rings) and WCAG 2 AA as the subset check.', 'Tested at 1024, 1280, 1440, 1920.'];
    var key = 'fi-checklist', state = {};
    try { state = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) {}
    var ul = $('#checklistList');
    function render() {
      ul.innerHTML = items.map(function (t, i) {
        return '<li class="' + (state[i] ? 'is-done' : '') + '"><label class="check"><input type="checkbox" data-i="' + i + '"' + (state[i] ? ' checked' : '') + '><span>' + esc(t) + '</span></label></li>';
      }).join('');
      var n = items.filter(function (t, i) { return state[i]; }).length;
      $('#checkCount').textContent = n + ' / ' + items.length;
      $('#checkBar').style.setProperty('--p', (n / items.length * 100) + '%');
    }
    ul.addEventListener('change', function (e) { var i = e.target.dataset.i; state[i] = e.target.checked; try { localStorage.setItem(key, JSON.stringify(state)); } catch (x) {} render(); });
    $('#checkReset').addEventListener('click', function () { state = {}; try { localStorage.removeItem(key); } catch (x) {} render(); });
    render();
  })();

  /* ------------------------------------------------------------------
     Run progress (live)
     ------------------------------------------------------------------ */
  (function () {
    var p = 62, secs = 542;
    setInterval(function () {
      p = p >= 99 ? 12 : p + 1; secs = p === 12 ? 90 : secs + 9;
      $('#runPct').textContent = p + '%'; $('#runBar').style.setProperty('--p', p + '%');
      var hh = Math.floor(secs / 3600), mm = Math.floor(secs / 60) % 60, ss = secs % 60;
      $('#runElapsed').textContent = [hh, mm, ss].map(function (n) { return ('0' + n).slice(-2); }).join(':');
    }, 1200);
  })();

  /* ------------------------------------------------------------------
     Icon gallery
     ------------------------------------------------------------------ */
  function initIconGallery() {
    var grid = $('#iconGrid'), q = $('#iconSearch'), cat = $('#iconCat'), style = 'all';
    var cats = {}; ICON_LIST.forEach(function (i) { cats[i.category] = 1; });
    Object.keys(cats).sort().forEach(function (c) { cat.appendChild(h('option', { value: c }, esc(c))); });
    function render() {
      var term = q.value.trim().toLowerCase(), c = cat.value;
      var list = ICON_LIST.filter(function (i) {
        if (style !== 'all' && i.style !== style) return false;
        if (c && i.category !== c) return false;
        if (!term) return true;
        return (i.id + ' ' + i.name + ' ' + (i.tags || []).join(' ') + ' ' + (i.synonyms || []).join(' ')).toLowerCase().indexOf(term) > -1;
      });
      $('#iconCount').textContent = list.length + ' of ' + ICON_LIST.length + ' icons';
      grid.innerHTML = list.map(function (i) {
        return '<button class="icon-tile" type="button" title="' + esc(i.name) + ' · ' + i.style + ' · ' + esc(i.category) + '" data-id="' + esc(i.id) + '"><i class="ico ico--24" data-i="' + esc(i.id) + '" data-s="' + i.style + '"></i><span class="id">' + esc(i.id) + '</span></button>';
      }).join('');
      hydrate(grid);
    }
    grid.addEventListener('click', function (e) { var b = e.target.closest('.icon-tile'); if (b) copy(b.dataset.id); });
    q.addEventListener('input', render); cat.addEventListener('change', render);
    $$('#iconStyle button').forEach(function (b) { b.addEventListener('click', function () { style = b.dataset.style; $$('#iconStyle button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); render(); }); });
    render();
  }

  /* ------------------------------------------------------------------
     TOC: scrollspy + search
     ------------------------------------------------------------------ */
  (function () {
    var links = $$('#toc a'), map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { links.forEach(function (a) { a.classList.remove('is-current'); }); var a = map[e.target.id]; if (a) { a.classList.add('is-current'); if (a.scrollIntoViewIfNeeded) a.scrollIntoViewIfNeeded(false); } }
      });
    }, { rootMargin: '-56px 0px -70% 0px' });
    $$('.doc-main > section').forEach(function (s) { obs.observe(s); });
    var idx = {}; $$('.doc-main > section').forEach(function (s) { idx[s.id] = s.textContent.toLowerCase(); });
    var input = $('#tocSearch');
    input.addEventListener('input', function () {
      var t = input.value.trim().toLowerCase();
      links.forEach(function (a) {
        var id = a.getAttribute('href').slice(1), sec = document.getElementById(id);
        if (sec && sec.hidden) { a.hidden = true; return; }   // hidden sections stay out of the TOC
        a.hidden = !!t && a.textContent.toLowerCase().indexOf(t) < 0 && (idx[id] || '').indexOf(t) < 0;
      });
      $$('.toc__group').forEach(function (g) { g.hidden = $$('a:not([hidden])', g).length === 0; });
    });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var a = $('#toc a:not([hidden])'); if (a) location.hash = a.getAttribute('href'); } if (e.key === 'Escape') { input.value = ''; input.dispatchEvent(new Event('input')); } });
  })();

  /* ------------------------------------------------------------------
     Load tokens.css source for alias display, then paint live values
     ------------------------------------------------------------------ */
  /* Jacobs Chronos availability (proprietary; files are git-ignored, so public builds use the fallback). */
  (function () {
    var el = $('#chronosStatus'); if (!el || !document.fonts) return;
    var faces = []; document.fonts.forEach(function (f) { if (/Jacobs Chronos/.test(f.family)) faces.push(f); });
    var probe = faces.filter(function (f) { return /^"?Jacobs Chronos"?$/.test(f.family) && f.weight === '400' && f.style === 'normal'; })[0];
    if (!probe) { el.textContent = 'chronos.css not loaded'; return; }
    Promise.all(faces.map(function (f) { return f.load().catch(function () {}); })).then(function () {
      var n = faces.filter(function (f) { return f.status === 'loaded'; }).length;
      var ok = probe.status === 'loaded';
      el.className = 'badge ' + (ok ? 'badge--success' : 'badge--warning');
      el.textContent = ok ? 'Loaded · ' + n + ' / ' + faces.length + ' faces' : 'Not available · showing IBM Plex Sans fallback';
    });
  })();

  /* Shared helpers for the playground (site/playground.js). */
  window.FI = { hydrate: hydrate, ico: ico, toast: toast, copy: copy, norm: norm, esc: esc, decl: decl, theme: theme, onTheme: onTheme,
    rgba: rgba, over: over, lum: lum, apcaLc: apcaLc };

  fetch(TOKENS_URL).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { if (t) parseTokens(t); }).catch(function () {}).then(refreshLive);
  refreshLive();
})();
