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
  function ico(id, cls, style) { return '<i class="ico ' + (cls || '') + '" data-i="' + id + '"' + (style ? ' data-s="' + style + '"' : '') + '></i>'; }

  fetch(ICONS_URL).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (data) {
    ICONS = {};
    ICON_LIST = data.icons || [];
    ICON_LIST.forEach(function (i) { ICONS[i.style + ':' + i.id] = i; });
    hydrate();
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
      '<span style="min-width:0"><div class="swatch__name">' + name + '</div><div class="swatch__val"></div>' +
      (use ? '<div class="swatch__use">' + use + '</div>' : '') + '</span>';
    b.addEventListener('click', function () { copy('var(' + name + ')'); });
    b._name = name;
    return b;
  }
  function updateSwatch(b) {
    var v = norm(raw(b._name)), a = alias(b._name);
    $('.swatch__chip', b).classList.toggle('is-alpha', v === 'transparent' || isAlpha(v));
    $('.swatch__val', b).textContent = (v || '—') + (a && a.charAt(0) === '-' ? '  ← ' + a : '');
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
    b.title = b._name + '  ' + v + (a && a.charAt(0) === '-' ? '  ← ' + a : '');
    b.classList.toggle('is-alpha', v === 'transparent' || isAlpha(v));
    // Doc-only legibility: pick a dark or light stop label against the chip colour.
    var st = $('.stop', b);
    if (st) { var c = over(rgba(v), rgba(raw('--surface-0'))); st.style.color = lum(c) > 0.35 ? 'rgba(0,0,0,.7)' : 'rgba(255,255,255,.85)'; }
  }
  onTheme(function () { allChips.forEach(updateChip); });
  function ramp(host, title, names, labels, note, small) {
    var w = h('div', { class: 'ramp' });
    w.innerHTML = '<div class="ramp__head"><span class="ramp__name">' + esc(title) + '</span>' + (note ? '<span class="cap">' + esc(note) + '</span>' : '') + '</div>';
    var s = h('div', { class: 'ramp__strip' });
    names.forEach(function (n, i) { s.appendChild(chip(n, labels ? labels[i] : null, small)); });
    w.appendChild(s); host.appendChild(w);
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

  /* provenance table */
  (function () {
    var rows = [
      ['Observed', 'gauge, telemetry', 'Solid, neutral-high', 'Filled', 'Source + last reading time', '--series-observed', '', true],
      ['Modelled', 'simulation result', 'Solid, data colour', '—', 'Simulation name', '--series-modelled', '', false],
      ['Forecast', '', 'Dashed after "now", with band', '—', 'Issue time + lead time', '--series-forecast', '5 3', false],
      ['AI-derived', 'Flood IQ', 'Dotted, --agent-accent', 'Hollow', 'Agent mark <span class="agent-mark" role="img" aria-label="Flood IQ"><i class="ico" data-i="flood-ai-2"></i></span>', '--agent-accent', '1 3', 'hollow']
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
      selectUnit(tr.dataset.id);
    });
  }
  buildTable($('#networkTable'), false);
  buildTable($('#shellTable'), true);

  /* ------------------------------------------------------------------
     Map (shell canvas)
     ------------------------------------------------------------------ */
  function svgEl(tag, attrs) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
  var W = 800, H = 560;
  function centre(x) { return 300 + 80 * Math.sin(x / 130) + 26 * Math.sin(x / 47 + 1); }
  var mapNodes = {};
  (function buildMap() {
    var s = $('#mapSvg');
    var defs = svgEl('defs', {});
    var pat = svgEl('pattern', { id: 'hatch', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
    pat.appendChild(svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 6, style: 'stroke:var(--absence-inactive);stroke-width:2' }));
    defs.appendChild(pat); s.appendChild(defs);
    s.appendChild(svgEl('rect', { x: 0, y: 0, width: W, height: H, class: 'map-land' }));
    // contours
    for (var k = 0; k < 7; k++) {
      var d = '';
      for (var x = -20; x <= W + 20; x += 20) { var y = 40 + k * 78 + 18 * Math.sin(x / 90 + k) + 10 * Math.cos(x / 37 + k * 2); d += (x === -20 ? 'M' : 'L') + x + ' ' + y.toFixed(1); }
      s.appendChild(svgEl('path', { d: d, class: 'map-contour' }));
    }
    s.appendChild(svgEl('path', { d: 'M60 0 C 120 160, 90 330, 180 560', class: 'map-road' }));
    s.appendChild(svgEl('path', { d: 'M0 470 C 240 430, 520 520, 800 470', class: 'map-road' }));
    // depth cells (flood extent)
    var g = svgEl('g', { class: 'map-cells' }), step = 14;
    for (var cx = 0; cx < W; cx += step) {
      var c = centre(cx + step / 2), reachW = 70 + 40 * Math.sin(cx / 95) + 20 * Math.cos(cx / 41);
      for (var cy = 0; cy < H; cy += step) {
        var dist = Math.abs(cy + step / 2 - c);
        if (dist > reachW) continue;
        if (cx > 600 && cy < c - 20) continue; // inactive region drawn separately
        var f = 1 - dist / reachW, cls = f > 0.8 ? 5 : f > 0.6 ? 4 : f > 0.4 ? 3 : f > 0.2 ? 2 : 1;
        g.appendChild(svgEl('rect', { x: cx, y: cy, width: step - 1, height: step - 1, class: 'map-depth-' + cls }));
      }
    }
    s.appendChild(g);
    // inactive area + missing + unstable
    s.appendChild(svgEl('rect', { x: 602, y: 150, width: 196, height: centre(700) - 172, class: 'map-inactive' }));
    s.appendChild(svgEl('rect', { x: 602, y: 150, width: 196, height: centre(700) - 172, style: 'fill:none;stroke:var(--border-secondary);stroke-width:1' }));
    var tx = svgEl('text', { x: 612, y: 168, class: 'map-label' }); tx.textContent = 'Inactive area'; s.appendChild(tx);
    s.appendChild(svgEl('rect', { x: 98, y: centre(112) + 34, width: 42, height: 28, class: 'map-missing' }));
    var t2 = svgEl('text', { x: 98, y: centre(112) + 76, class: 'map-label' }); t2.textContent = 'NO DATA'; s.appendChild(t2);
    // tributary (reach 2) + cut (reach 3)
    var trib = 'M520 0 C 500 80, 470 140, ' + 470 + ' ' + centre(470).toFixed(1);
    s.appendChild(svgEl('path', { d: trib, class: 'map-reach', style: 'stroke:var(--reach-2)' }));
    var cut = 'M210 ' + centre(210).toFixed(1) + ' C 240 420, 330 470, 380 548';
    s.appendChild(svgEl('path', { d: cut, class: 'map-reach', style: 'stroke:var(--reach-3)' }));
    // main reach
    var dd = ''; for (var x2 = 0; x2 <= W; x2 += 8) dd += (x2 ? 'L' : 'M') + x2 + ' ' + centre(x2).toFixed(1);
    s.appendChild(svgEl('path', { d: dd, class: 'map-reach', style: 'stroke:var(--reach-1)' }));
    s.appendChild(svgEl('path', { d: dd, class: 'map-flow' }));
    // agent preview polygon around M014–M016
    var prev = svgEl('path', { d: 'M140 ' + (centre(140) - 34) + ' L254 ' + (centre(254) - 34) + ' L372 ' + (centre(372) - 34) + ' L372 ' + (centre(372) + 34) + ' L254 ' + (centre(254) + 34) + ' L140 ' + (centre(140) + 34) + ' Z', class: 'map-agent-preview', id: 'agentPreview' });
    s.appendChild(prev);
    // nodes
    var ids = REACHES[0].units.map(function (u) { return u[0]; });
    ids.forEach(function (id, i) {
      var x = 70 + i * 92, y = centre(x), gg = svgEl('g', { class: 'map-node', 'data-id': id, transform: 'translate(' + x + ' ' + y + ')', tabindex: 0, role: 'button', 'aria-label': 'Unit ' + id });
      gg.appendChild(svgEl('circle', { r: 16, class: 'halo' }));
      if (id === 'M024') {
        gg.appendChild(svgEl('circle', { r: 9, style: 'fill:var(--map-node-fill);stroke:var(--map-node-stroke);stroke-dasharray:2 2' }));
      } else {
        gg.appendChild(svgEl('rect', { x: -10, y: -10, width: 20, height: 20, rx: 2 }));
        gg.appendChild(svgEl('path', { class: 'glyph', d: id === 'M014' ? 'M-6 4 V0 A6 6 0 0 1 6 0 V4' : id === 'M018' ? 'M-6 3 H-2 L0 -3 L2 3 H6' : 'M-6 -4 L-3 4 H3 L6 -4' }));
      }
      var lab = svgEl('text', { x: -12, y: 26, class: 'map-label' }); lab.textContent = id; gg.appendChild(lab);
      s.appendChild(gg); mapNodes[id] = gg;
      if (id === 'M022') s.appendChild(svgEl('rect', { x: x - 14, y: y - 14, width: 28, height: 28, rx: 2, class: 'map-unstable', 'pointer-events': 'none' }));
    });
    // gauge
    var gx = 560, gy = centre(560) - 40;
    s.appendChild(svgEl('circle', { cx: gx, cy: gy, r: 6, style: 'fill:var(--map-node-fill);stroke:var(--map-node-stroke)' }));
    var gt = svgEl('text', { x: gx + 10, y: gy + 4, class: 'map-label' }); gt.textContent = '2134 · 11.07'; s.appendChild(gt);
    // collaborator JM's selection on M020 + cursors
    var m20x = 70 + 5 * 92, m20y = centre(m20x);
    s.appendChild(svgEl('rect', { x: m20x - 14, y: m20y - 14, width: 28, height: 28, rx: 2, class: 'map-collab-sel' }));
    function cursor(x, y, fillVar, tag, tagText, agent) {
      var cg = svgEl('g', { transform: 'translate(' + x + ' ' + y + ')' });
      cg.appendChild(svgEl('path', { d: 'M0 0 L0 14 L4 10.5 L7 16 L9 15 L6.5 9.5 L11 9.5 Z', style: 'fill:var(' + fillVar + ');stroke:var(--surface-0);stroke-width:1' }));
      var w = tagText.length * 6 + 14 + (agent ? 16 : 0);
      cg.appendChild(svgEl('rect', { x: 10, y: 14, width: w, height: 16, rx: 8, style: 'fill:var(' + fillVar + ')' }));
      if (agent) {
        // Agent mark (flood-ai-2 on --agent-mark-bg) as HTML inside the SVG tag.
        var fo = svgEl('foreignObject', { x: 13, y: 16, width: 12, height: 12 });
        fo.innerHTML = '<span xmlns="http://www.w3.org/1999/xhtml" class="agent-mark agent-mark--12" role="img" aria-label="Flood IQ"><i class="ico" data-i="flood-ai-2"></i></span>';
        cg.appendChild(fo);
      }
      var t = svgEl('text', { x: agent ? 29 : 17, y: 25, class: 'cursor-tag', style: 'fill:var(' + (agent ? '--text-invert' : '--collab-label-text') + ')' }); t.textContent = tagText; cg.appendChild(t);
      return cg;
    }
    s.appendChild(cursor(m20x + 10, m20y - 46, '--collab-3', 'JM', 'JM'));
    s.appendChild(cursor(300, 150, '--collab-1', 'AK', 'AK'));
    var ag = cursor(380, centre(372) + 30, '--agent-cursor', 'IQ', 'Flood IQ', true); ag.setAttribute('id', 'agentCursor'); s.appendChild(ag);

    s.addEventListener('click', function (e) { var n = e.target.closest('.map-node'); if (n) selectUnit(n.dataset.id); });
    s.addEventListener('keydown', function (e) { var n = e.target.closest('.map-node'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); selectUnit(n.dataset.id); } });
    s.addEventListener('mouseover', function (e) { var n = e.target.closest('.map-node'); $$('.map-node.is-hover', s).forEach(function (x) { if (x !== n) x.classList.remove('is-hover'); }); if (n) n.classList.add('is-hover'); });
    s.addEventListener('mousemove', function (e) {
      var r = s.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      $('#coordReadout').textContent = 'X: ' + (369800 + px * 1600).toFixed(2) + '  Y: ' + (303900 - py * 1120).toFixed(3);
    });
    // legend
    $('#mapLegend').innerHTML = [['5', '> 1.20'], ['4', '0.60–1.20'], ['3', '0.30–0.60'], ['2', '0.15–0.30'], ['1', '0.00–0.15']].map(function (l) {
      return '<div class="legend__row"><span class="legend__chip" style="background:var(--results-depth-' + l[0] + ')"></span>' + l[1] + '</div>';
    }).join('') + '<div class="legend__row"><span class="legend__chip" style="background:repeating-linear-gradient(45deg,var(--absence-inactive) 0 2px,transparent 2px 5px)"></span>Inactive</div>';
  })();

  function selectUnit(id) {
    $$('#mapSvg .map-node').forEach(function (n) { n.classList.toggle('is-selected', n.dataset.id === id); });
    $$('#mapSvg .map-label').forEach(function (l) { l.classList.remove('map-label--sel'); });
    if (mapNodes[id]) $('.map-label', mapNodes[id]).classList.add('map-label--sel');
    $$('.dtable tr[data-id]').forEach(function (tr) {
      var on = tr.dataset.id === id;
      tr.classList.toggle('is-selected', on); tr.classList.toggle('is-onmap', on && !!mapNodes[id]);
    });
    var bar = $('#ctxBar'); bar.hidden = !mapNodes[id];
    if (mapNodes[id]) $('.mono', bar).textContent = id;
  }
  $('#ctxDone').addEventListener('click', function () { selectUnit(null); });
  selectUnit('M016');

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
    var V = [
      ['Node', '20×20 · river section / 1D', function () { return '<rect x="10" y="10" width="20" height="20" rx="2" class="b"/><path class="glyph" d="M14 16 L17 24 H23 L26 16"/>'; }],
      ['Spill', '20×14', function () { return '<rect x="10" y="13" width="20" height="14" rx="2" class="b"/><path class="glyph" d="M14 23 H18 L20 17 L22 23 H26"/>'; }],
      ['Urban 1D', '20×20 · SWMM node', function () { return '<rect x="10" y="10" width="20" height="20" rx="2" class="b"/><circle class="glyph" cx="20" cy="20" r="4"/>'; }],
      ['Link', '12×12 · junction point', function () { return '<rect x="14" y="14" width="12" height="12" rx="2" class="b"/>'; }],
      ['Junction', 'dashed ring', function () { return '<circle cx="20" cy="20" r="8" class="b" style="stroke-dasharray:2 2"/>'; }],
      ['Rhombus', '17×17 · interpolate / replicate', function () { return '<rect x="11.5" y="11.5" width="17" height="17" rx="2" class="b" transform="rotate(45 20 20)"/>'; }],
      ['FM mini', '8×8 · low zoom', function () { return '<rect x="16" y="16" width="8" height="8" rx="1" class="b"/>'; }],
      ['TUFLOW mini', '8×8 · low zoom', function () { return '<circle cx="20" cy="20" r="4" class="b"/>'; }],
      ['Gauge', '12×12 circle', function () { return '<circle cx="20" cy="20" r="6" class="b"/>'; }],
      ['Gauge number', '24×15 pill', function () { return '<rect x="8" y="12.5" width="24" height="15" rx="7.5" class="b"/><text x="20" y="23" text-anchor="middle" class="gn">2134</text>'; }],
      ['Reservoir', '26×25 · FloodReservoirUnit', function () { return '<path d="M7 9 H33 L29 33 H11 Z" class="b"/><path class="glyph" d="M12 18 Q16 15 20 18 T28 18"/>'; }]
    ];
    var host = $('#cpGrid');
    var html = '<div class="h">Variant</div><div class="h c">Default</div><div class="h c">Hover</div><div class="h c">Selected</div><div class="h">Spec</div>';
    V.forEach(function (v) {
      html += '<div>' + v[0] + '</div>';
      ['', 'hover', 'sel'].forEach(function (st) {
        html += '<div class="c"><svg width="40" height="40" viewBox="0 0 40 40" class="cp cp--' + (st || 'def') + '">' + (st === 'hover' ? '<circle cx="20" cy="20" r="18" style="fill:var(--map-hover)"/>' : '') + v[2]() + '</svg></div>';
      });
      html += '<div class="d">' + v[1] + '</div>';
    });
    host.innerHTML = html;
    var st = h('style', null, '.cp .b{fill:var(--map-node-fill);stroke:var(--map-node-stroke);stroke-width:1}.cp .glyph{fill:none;stroke:var(--map-node-stroke);stroke-width:1.25}.cp .gn{font-family:var(--font-data);font-size:8px;fill:var(--map-node-stroke)}.cp--sel .b{fill:var(--edit-fill);stroke:var(--edit-active);stroke-width:2}.cp--sel .glyph{stroke:var(--edit-active)}.cp--sel .gn{fill:var(--text-primary)}');
    document.head.appendChild(st);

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
      '<text x="800" y="50" class="map-label">M016</text>' +
      '<rect x="796" y="72" width="38" height="16" rx="2" style="fill:var(--edit-active)"/><text x="800" y="84" style="font-family:var(--font-data);font-size:10px;fill:var(--text-invert)">M017</text>' +
      '<text x="800" y="108" class="map-label" style="font-family:var(--font-system)">halo · selected</text>';

    // cursors row
    var arrow = function (fill) { return '<svg viewBox="0 0 16 16"><path d="M1 1 L1 15 L5 11.5 L8 16 L10 15 L7.5 10.5 L12 10.5 Z" style="fill:var(' + fill + ');stroke:var(--surface-0);stroke-width:1"/></svg>'; };
    var people = [['--collab-1', 'Aisha'], ['--collab-2', 'Ben'], ['--collab-3', 'JM'], ['--collab-4', 'Priya'], ['--collab-5', 'Tom']];
    $('#cursorRow').innerHTML =
      '<div class="stack" style="align-items:center"><span class="cur">' + arrow('--icon-primary') + '</span><span class="cap">Local — never coloured</span></div>' +
      people.map(function (p) { return '<div class="stack" style="align-items:center"><span class="cur">' + arrow(p[0]) + '<span class="cur__tag" style="background:var(' + p[0] + ')">' + p[1] + '</span></span><span class="cap">' + p[0] + '</span></div>'; }).join('') +
      '<div class="stack" style="align-items:center"><span class="cur cur--agent">' + arrow('--agent-cursor') + '<span class="cur__tag"><span class="agent-mark" role="img" aria-label="Flood IQ"><i class="ico" data-i="flood-ai-2"></i></span>Flood IQ</span></span><span class="cap">--agent-cursor</span></div>' +
      '<div class="stack" style="align-items:center"><span class="sh-presence" style="display:flex"><span class="avatar" style="--ring:var(--collab-1)">AK</span><span class="avatar" style="--ring:var(--collab-3)">JM</span><span class="avatar" style="--ring:var(--collab-4)">PS</span></span><span class="cap">Presence in top nav</span></div>';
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
      if (t >= NOW && t <= 54) lines.push('<span class="agent-mark" role="img" aria-label="Flood IQ"><i class="ico" data-i="flood-ai-2"></i></span> Flood IQ  ' + ai(t).toFixed(3) + ' mAOD');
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
      ['<span class="agent-mark" role="img" aria-label="Flood IQ"><i class="ico" data-i="flood-ai-2"></i></span> Flood IQ estimate', '<line x1="0" y1="5" x2="28" y2="5" style="stroke:var(--agent-accent);stroke-width:1.5;stroke-dasharray:1 3;stroke-linecap:round"/><circle cx="14" cy="5" r="2.5" style="fill:var(--surface-0);stroke:var(--agent-accent)"/>'],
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
      '<div class="iq__head"><span class="t"><span class="agent-mark" role="img" aria-label="Flood IQ"><i class="ico" data-i="flood-ai-2"></i></span>Flood IQ</span>' +
        '<button class="btn btn--ghost btn--sm">Roughness review ' + ico('down-arrow', 'ico--12') + '</button>' +
        '<button class="btn btn--ghost btn--icon btn--sm" aria-label="More">' + ico('ellipsis-hor') + '</button>' +
        '<button class="btn btn--ghost btn--icon btn--sm" aria-label="Full screen">' + ico('open-full') + '</button></div>' +
      '<div class="iq__perm"><div class="r">' + ico('lock', 'ico--12') + 'Permissions: <span class="mono">read model · propose edits</span>' + ico('information', 'ico--12') + '</div>' +
        '<div class="r">Credits <span class="mono">1,240</span> left · MCP <span class="mono">2</span> connected</div></div>' +
      '<div class="iq__msgs">' +
        '<div class="msg msg--me">Check roughness on the Ironbridge reach against the channel descriptions.</div>' +
        '<div class="msg msg--agent"><div class="msg__who"><span class="agent-mark" role="img" aria-label="Flood IQ"><i class="ico" data-i="flood-ai-2"></i></span>Flood IQ<span class="cap">11:42</span></div>' +
          'Three river sections have Manning\'s <span class="mono">n</span> below the range for "winding, some weeds and stones". I\'d raise them to <span class="mono">0.040</span>.' +
          '<details><summary>Reasoning</summary><p>Compared survey photos and channel descriptions for <span class="mono">M012–M016</span> against Chow (1959) Table 5-6. Values of <span class="mono">0.035</span> sit at the lower bound for this class; peak stage at <span class="mono">M016</span> is sensitive (+<span class="mono">0.08 m</span> per <span class="mono">0.005</span>).</p></details>' +
          '<div class="proposal"><div class="proposal__h">Proposed change<span class="cap">3 units</span></div>' +
            '<div class="proposal__rows"><div><span>M012</span><span>n</span><span><span class="from">0.035</span> → <span class="to">0.040</span></span></div><div><span>M014</span><span>n</span><span><span class="from">0.035</span> → <span class="to">0.040</span></span></div><div><span>M016</span><span>n</span><span><span class="from">0.035</span> → <span class="to">0.040</span></span></div></div>' +
            '<div class="proposal__f"><button class="btn btn--ghost btn--sm" data-act="preview">' + ico('show-selected') + 'Preview on map</button><span class="spacer"></span><button class="btn btn--secondary btn--sm" data-act="reject">Reject</button><button class="btn btn--primary btn--sm" data-act="accept">Accept</button></div>' +
            '<div class="proposal__done">' + ico('check', '', null) + '<span>Accepted · <span class="agent-mark" role="img" aria-label="Flood IQ"><i class="ico" data-i="flood-ai-2"></i></span> by Flood IQ · <span class="mono">11:43</span></span><span class="spacer" style="flex:1"></span><button class="btn btn--ghost btn--sm" data-act="undo">' + ico('undo') + 'Undo</button></div>' +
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
      reply.innerHTML = '<div class="msg__who"><span class="agent-mark" role="img" aria-label="Flood IQ"><i class="ico" data-i="flood-ai-2"></i></span>Flood IQ<span class="cap">now</span></div>That needs a sensitivity run on <span class="mono">Q100_CC</span>.' +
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
    ['--agent-mark-fg', '--agent-mark-bg', 'fine', 'Agent mark icon'],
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
      links.forEach(function (a) { var id = a.getAttribute('href').slice(1); a.hidden = !!t && a.textContent.toLowerCase().indexOf(t) < 0 && (idx[id] || '').indexOf(t) < 0; });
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
