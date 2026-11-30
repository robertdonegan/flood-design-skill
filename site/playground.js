/* Flood Intelligence design system — Playground.
   Renders library components with seeded random data, in either theme, and shows
   the code (HTML, React/JSX snapshot, matched CSS), the tokens underneath, and the data.
   Same seed + same controls = same data, so a review link reproduces exactly. */
(function () {
  'use strict';
  var FI = window.FI;
  var host = document.getElementById('pg');
  if (!FI || !host) return;

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var esc = FI.esc, ico = FI.ico;
  var SVGNS = 'http://www.w3.org/2000/svg';

  /* ==================================================================
     Seeded random
     ================================================================== */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function RNG(seed) {
    var f = mulberry32(seed >>> 0);
    var r = {
      f: f,
      range: function (a, b) { return a + f() * (b - a); },
      int: function (a, b) { return Math.floor(a + f() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(f() * arr.length)]; },
      bool: function (p) { return f() < (p == null ? 0.5 : p); },
      shuffle: function (arr) { arr = arr.slice(); for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(f() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; },
      weighted: function (list) {
        var s = 0; list.forEach(function (x) { s += x[1]; });
        var x = f() * s;
        for (var i = 0; i < list.length; i++) { x -= list[i][1]; if (x <= 0) return list[i][0]; }
        return list[list.length - 1][0];
      }
    };
    return r;
  }

  /* ==================================================================
     Domain vocab + helpers
     ================================================================== */
  var RIVERS = ['Severn', 'Teme', 'Avon', 'Wye', 'Lugg', 'Stour', 'Mad Brook', 'Coalport Cut', 'Leadon', 'Salwarpe', 'Worfe', 'Tern', 'Perry', 'Roden', 'Rea Brook', 'Arrow'];
  var PLACES = ['Ironbridge', 'Buildwas', 'Bridgnorth', 'Bewdley', 'Coalport', 'Jackfield', 'Atcham', 'Montford', 'Welsh Bridge', 'Hereford', 'Ledbury', 'Tenbury', 'Ludlow', 'Evesham', 'Pershore', 'Upton', 'Tewkesbury', 'Shrewsbury', 'Worcester', 'Stourport', 'Kidderminster', 'Leominster'];
  var LOCALES = ['Riverside', 'Town Centre', 'Caravan Park', 'Meadows', 'Quay', 'Lower Town', 'Bridge Street', 'Industrial Estate', 'Wharfage', 'Mill Lane'];
  var UNIT_TYPES = [[['River Section', 'River'], 8], [['Interpolate', 'Interpolate'], 2], [['Replicate', 'Replicate'], 1], [['Arch Bridge', 'Bridge'], 1], [['USBPR Bridge', 'Bridge'], 1],
    [['Broad-crested Weir', 'Weir'], 1], [['Crump Weir', 'Weir'], 1], [['Spill', 'Spill'], 1.2], [['Circular Conduit', 'Conduit'], 1], [['Sluice Gate', 'Gate'], 0.6], [['Junction', 'Open'], 0.8], [['Reservoir', 'Reservoir'], 0.3]];
  var BASE = Date.UTC(2026, 10, 26, 0, 0);
  function pad2(n) { return ('0' + n).slice(-2); }
  function when(hours) { var d = new Date(BASE + hours * 3600e3); return d.getUTCDate() + ' Nov ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()); }
  function hhmm(mins) { mins = ((Math.round(mins) % 1440) + 1440) % 1440; return pad2(Math.floor(mins / 60)) + ':' + pad2(mins % 60); }
  function hms(secs) { secs = Math.round(secs); return pad2(Math.floor(secs / 3600)) + ':' + pad2(Math.floor(secs / 60) % 60) + ':' + pad2(secs % 60); }
  function thou(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function r3(n) { return Math.round(n * 1000) / 1000; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function prefix(name) {
    var w = name.replace(/[^A-Za-z ]/g, '').split(/\s+/);
    return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
  }
  function gauss(t, c, w) { return Math.exp(-Math.pow((t - c) / w, 2)); }
  var NOW_MIN = 11 * 60 + 42;
  function chev(open) { return '<span class="chev' + (open ? ' is-open' : '') + '">' + ico('right-arrow', 'ico--12') + '</span>'; }
  var SEV_LABEL = { severe: 'Severe Flood Warning', warning: 'Flood Warning', alert: 'Flood Alert', none: 'No alerts' };
  var SEV_RANK = { severe: 3, warning: 2, alert: 1, none: 0 };

  /* ==================================================================
     Component specs
     ================================================================== */
  var SPECS = [];
  function spec(s) { SPECS.push(s); }

  /* ---------- Network table ---------- */
  spec({
    id: 'network-table', name: 'Network table', icon: 'datatable', jsx: 'NetworkTable',
    ref: 'Table · grouped by reach — components.md §3.3', frame: 'fluid',
    controls: [
      { id: 'reaches', label: 'Reaches', type: 'range', min: 1, max: 6, def: 3 },
      { id: 'units', label: 'Units / reach', type: 'range', min: 1, max: 14, def: 5 },
      { id: 'absence', label: 'Typed absence', type: 'toggle', def: true },
      { id: 'select', label: 'Selected on map', type: 'toggle', def: true }
    ],
    gen: function (r, o) {
      var reaches = r.shuffle(RIVERS).slice(0, o.reaches).map(function (name, i) {
        var pre = prefix(name), st = r.range(9, 15), q = r.range(4, 180), units = [];
        for (var k = 0; k < o.units; k++) {
          var t = r.weighted(UNIT_TYPES); st -= r.range(0.04, 0.3); q *= r.range(0.98, 1.06);
          var kind = o.absence ? r.weighted([['ok', 80], ['inactive', 5], ['missing', 5], ['unstable', 4], ['dry', 6]]) : 'ok';
          var u = { id: pre + String(10 + k * 2).padStart(3, '0'), unit: t[0], subUnit: t[1], stage: null, flow: null, absence: kind === 'ok' ? null : kind };
          if (kind === 'ok') { u.stage = r3(st); u.flow = r2(q); }
          if (kind === 'dry') { u.stage = r3(st - r.range(1, 2)); u.flow = 0; }
          if (kind === 'missing') u.lastGood = { stage: r3(st + r.range(-0.1, 0.1)), at: hhmm(NOW_MIN - r.int(30, 140)) };
          if (kind === 'unstable') u.rejected = { stage: r3(st - r.range(2, 4)), flow: r2(-r.range(0.01, 0.2)), at: '06:' + pad2(r.int(0, 59)) + ':' + pad2(r.int(0, 59)) };
          units.push(u);
        }
        return { name: name, reach: '--reach-' + (i + 1), units: units };
      });
      var selected = null;
      if (o.select) { var all = []; reaches.forEach(function (x) { x.units.forEach(function (u) { if (!u.absence) all.push(u.id); }); }); if (all.length) selected = r.pick(all); }
      return { reaches: reaches, selected: selected };
    },
    render: function (d) {
      function stage(u) {
        if (u.absence === 'inactive') return '<td class="num abs" title="Inactive: not simulated in this run">–</td>';
        if (u.absence === 'missing') return '<td class="num" title="Missing: no result received. Last good ' + u.lastGood.stage.toFixed(3) + ' at ' + u.lastGood.at + '"><span class="missing">NO DATA</span></td>';
        if (u.absence === 'unstable') return '<td class="num" title="Unstable: solver diverged at t = ' + u.rejected.at + '"><span class="unstable">' + u.rejected.stage.toFixed(3) + '</span> ' + ico('warning', 'ico--12') + '</td>';
        return '<td class="num">' + u.stage.toFixed(3) + '</td>';
      }
      function flow(u) {
        if (u.absence === 'inactive') return '<td class="num abs" title="Inactive: not simulated in this run">–</td>';
        if (u.absence === 'missing') return '<td class="num"><span class="missing">NO DATA</span></td>';
        if (u.absence === 'unstable') return '<td class="num" title="Unstable — never plotted as real"><span class="unstable">' + u.rejected.flow.toFixed(2) + '</span></td>';
        if (u.flow === 0) return '<td class="num abs" title="Dry / zero: computed, value is zero">0.00</td>';
        return '<td class="num">' + u.flow.toFixed(2) + '</td>';
      }
      return '<table class="dtable"><thead><tr><th>Label</th><th>Unit</th><th>Sub unit</th><th class="num">Stage <span class="u">mAOD</span></th><th class="num">Flow <span class="u">m³/s</span></th></tr></thead><tbody>' +
        d.reaches.map(function (rc, gi) {
          return '<tr class="grp" data-g="' + gi + '"><td colspan="5"><span class="in">' + chev(true) + '<span class="dot" style="background:var(' + rc.reach + ')"></span>' + esc(rc.name) + '<span class="cnt">' + rc.units.length + '</span></span></td></tr>' +
            rc.units.map(function (u) {
              var sel = u.id === d.selected ? ' class="is-selected is-onmap"' : '';
              return '<tr data-g="' + gi + '"' + sel + '><td class="mono">' + u.id + '</td><td><span class="typ"><span class="dot" style="background:var(' + rc.reach + ')"></span>' + esc(u.unit) + '</span></td><td>' + esc(u.subUnit) + '</td>' + stage(u) + flow(u) + '</tr>';
            }).join('');
        }).join('') + '</tbody></table>';
    },
    after: function (el) {
      el.addEventListener('click', function (e) {
        var tr = e.target.closest('tbody tr'); if (!tr) return;
        if (tr.classList.contains('grp')) {
          var c = $('.chev', tr); c.classList.toggle('is-open');
          $$('tr[data-g="' + tr.dataset.g + '"]:not(.grp)', el).forEach(function (x) { x.hidden = !c.classList.contains('is-open'); });
          return;
        }
        $$('tbody tr', el).forEach(function (x) { x.classList.remove('is-selected', 'is-onmap'); });
        tr.classList.add('is-selected');
      });
    }
  });

  /* ---------- Gauge list ---------- */
  spec({
    id: 'gauge-list', name: 'Gauge list', icon: 'river-stations-mono', jsx: 'GaugeList',
    ref: 'Table + live freshness + severity — Flood Alert / Forecaster', frame: 'fluid',
    controls: [
      { id: 'gauges', label: 'Gauges', type: 'range', min: 2, max: 16, def: 7 },
      { id: 'alerts', label: 'Alerts in force', type: 'toggle', def: true },
      { id: 'stale', label: 'Stale / missing telemetry', type: 'toggle', def: true }
    ],
    gen: function (r, o) {
      var names = r.shuffle(PLACES), ids = {};
      var gauges = [];
      for (var i = 0; i < o.gauges; i++) {
        var id; do { id = r.int(1000, 9999); } while (ids[id]); ids[id] = 1;
        var fresh = o.stale ? r.weighted([['live', 75], ['stale', 17], ['missing', 8]]) : 'live';
        var stage = r3(r.range(5, 15)), delta = r2(r.range(-0.25, 0.35));
        gauges.push({
          id: String(id), name: names[i % names.length], river: r.pick(RIVERS),
          stage: fresh === 'missing' ? null : stage, lastGood: fresh === 'missing' ? stage : null,
          change1h: fresh === 'missing' ? null : delta,
          trend: fresh === 'missing' ? null : delta > 0.05 ? 'rising' : delta < -0.05 ? 'falling' : 'steady',
          freshness: fresh, minutesAgo: fresh === 'live' ? r.int(0, 14) : fresh === 'stale' ? r.int(35, 180) : r.int(180, 900),
          severity: o.alerts ? r.weighted([['none', 55], ['alert', 25], ['warning', 14], ['severe', 6]]) : 'none'
        });
      }
      gauges.sort(function (a, b) { return SEV_RANK[b.severity] - SEV_RANK[a.severity] || a.name.localeCompare(b.name); });
      return { now: hhmm(NOW_MIN), staleAfterMinutes: 30, gauges: gauges };
    },
    render: function (d) {
      var trendIco = { rising: 'up-arrow', falling: 'down-arrow', steady: 'right-arrow' };
      return '<table class="dtable"><thead><tr><th>ID</th><th>Gauge</th><th class="num">Stage <span class="u">mAOD</span></th><th>Δ 1h <span class="u">m</span></th><th>Updated</th><th>Status</th></tr></thead><tbody>' +
        d.gauges.map(function (g) {
          var stage = g.stage == null ? '<td class="num" title="Missing: telemetry outage. Last good ' + g.lastGood.toFixed(3) + ' at ' + hhmm(NOW_MIN - g.minutesAgo) + '"><span class="missing">NO DATA</span></td>' : '<td class="num">' + g.stage.toFixed(3) + '</td>';
          var trend = g.trend ? '<span class="pgc-trend" title="' + g.trend + '">' + ico(trendIco[g.trend], 'ico--12') + (g.change1h > 0 ? '+' : '') + g.change1h.toFixed(2) + '</span>' : '<span class="abs">–</span>';
          var upd = g.freshness === 'live' ? '<span class="live live--ok">' + hhmm(NOW_MIN - g.minutesAgo) + '</span>'
            : g.freshness === 'stale' ? '<span class="live live--stale" title="Older than ' + d.staleAfterMinutes + ' min">' + g.minutesAgo + ' min</span>'
            : '<span class="missing">NO DATA</span>';
          var st = g.severity === 'none' ? '<span class="abs">—</span>' : '<span class="badge badge--sev-' + g.severity + '">' + ico(g.severity === 'alert' ? 'notification' : 'warning', 'ico--12') + g.severity + '</span>';
          return '<tr><td class="mono">' + g.id + '</td><td>' + esc(g.name) + ' <span class="cap">' + esc(g.river) + '</span></td>' + stage + '<td>' + trend + '</td><td>' + upd + '</td><td>' + st + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
  });

  /* ---------- Alert list ---------- */
  spec({
    id: 'alert-list', name: 'Alert list', icon: 'notification', jsx: 'AlertList',
    ref: 'Severity — Flood Alert (draft scheme)', frame: '560',
    controls: [
      { id: 'areas', label: 'Areas', type: 'range', min: 0, max: 12, def: 6 },
      { id: 'stale', label: 'Feed stale', type: 'toggle', def: false }
    ],
    gen: function (r, o) {
      var areas = [];
      for (var i = 0; i < o.areas; i++) {
        var place = r.pick(PLACES), sev = r.weighted([['alert', 50], ['warning', 35], ['severe', 15]]);
        areas.push({ severity: sev, area: place + ' ' + r.pick(LOCALES), code: (sev === 'alert' ? 'FA' : 'FW') + '-' + r.int(10, 99) + '-' + place.replace(/\s/g, ''), issued: hhmm(NOW_MIN - r.int(5, 600)) });
      }
      areas.sort(function (a, b) { return SEV_RANK[b.severity] - SEV_RANK[a.severity]; });
      var counts = { severe: 0, warning: 0, alert: 0 }; areas.forEach(function (a) { counts[a.severity]++; });
      return { updated: o.stale ? hhmm(NOW_MIN - r.int(35, 90)) : hhmm(NOW_MIN - r.int(0, 4)), stale: o.stale, counts: counts, areas: areas };
    },
    render: function (d) {
      var sum = '<div class="pgc-sum">' + ['severe', 'warning', 'alert'].map(function (s) { return '<span class="badge badge--sev-' + s + '">' + s + ' <span class="mono">' + d.counts[s] + '</span></span>'; }).join('') +
        '<span class="live ' + (d.stale ? 'live--stale' : 'live--ok') + '" style="margin-left:auto">' + (d.stale ? 'Stale · ' : 'Live · updated ') + d.updated + '</span></div>';
      if (!d.areas.length) return sum + '<div class="sev sev--none">' + ico('check') + '<span class="sev__lvl">No alerts in force</span><span class="sev__n">—</span></div>';
      return sum + '<div class="stack" style="gap:4px">' + d.areas.map(function (a) {
        return '<div class="sev sev--' + a.severity + '">' + ico(a.severity === 'alert' ? 'notification' : 'warning') + '<span class="sev__lvl">' + SEV_LABEL[a.severity] + '</span><span class="muted">' + esc(a.area) + '</span><span class="sev__n">' + a.code + ' · ' + a.issued + '</span></div>';
      }).join('') + '</div>';
    }
  });

  /* ---------- Run status ---------- */
  spec({
    id: 'run-status', name: 'Run status', icon: 'simulate-line', jsx: 'RunStatus',
    ref: 'Progress Indicator 2209:7310 — components.md §5.5', frame: '560',
    controls: [
      { id: 'runs', label: 'Runs', type: 'range', min: 1, max: 8, def: 5 },
      { id: 'failures', label: 'Allow failures', type: 'toggle', def: true }
    ],
    gen: function (r, o) {
      var runs = [], used = {};
      for (var i = 0; i < o.runs; i++) {
        var file; do { file = 'Q' + r.pick([2, 5, 10, 20, 30, 50, 75, 100, 200, 1000]) + (r.bool(0.4) ? '_CC' : '') + '.ief'; } while (used[file] && Object.keys(used).length < 18); used[file] = 1;
        var state = r.weighted([['queued', 1], ['running', 1.6], ['complete', 3], ['failed', o.failures ? 1.4 : 0], ['cancelled', 0.6]]);
        var run = { file: file, state: state, percent: state === 'complete' ? 100 : state === 'running' ? r.int(5, 95) : state === 'failed' ? r.int(10, 90) : state === 'cancelled' ? r.int(2, 30) : 0 };
        run.elapsed = state === 'queued' ? null : hms(state === 'complete' ? r.int(300, 3600) : r.int(30, 1800));
        if (state === 'complete' || state === 'failed') { run.errors = state === 'failed' ? r.int(1, 4) : 0; run.warnings = r.int(0, 6); }
        if (state === 'failed') run.firstError = { unit: prefix(r.pick(RIVERS)) + String(r.int(5, 60) * 2).padStart(3, '0'), at: run.elapsed, message: r.pick(['negative depth', 'non-convergence after 60 iterations', 'Froude number above 3', 'missing boundary data']) };
        runs.push(run);
      }
      return { runs: runs };
    },
    render: function (d) {
      var c = { failed: 0, warnings: 0 }; d.runs.forEach(function (x) { if (x.state === 'failed') c.failed++; c.warnings += x.warnings || 0; });
      var meta = {
        queued: ['run-todo', '--icon-secondary', 'Queued'], running: ['run-in-progress', '--state-info', 'Running'], complete: ['check', '--state-success', 'Complete'],
        failed: ['run-failed', '--state-error', 'Failed'], cancelled: ['stop', '--icon-secondary', 'Cancelled']
      };
      return '<div class="pgc-sum"><span class="mono">' + d.runs.length + '</span> runs' +
        (c.failed ? '<span class="badge badge--error"><span class="pip"></span>' + c.failed + ' failed</span>' : '') +
        (c.warnings ? '<span class="badge badge--warning"><span class="pip"></span>' + c.warnings + ' warnings</span>' : '') + '</div>' +
        d.runs.map(function (x) {
          var m = meta[x.state];
          var label = m[2] + (x.state === 'running' ? ' <span class="mono">' + x.percent + '%</span>' : '');
          var bar = x.state === 'queued' ? '' : '<div class="progress' + (x.state === 'complete' ? ' progress--success' : x.state === 'failed' ? ' progress--error' : '') + '"><span style="--p:' + x.percent + '%"></span></div>';
          var detail = x.state === 'failed' ? '<div class="detail">First error: ' + x.firstError.message + ' at <span class="mono">' + x.firstError.unit + '</span>, <span class="mono">t = ' + x.firstError.at + '</span>. <button class="btn btn--link">Open unit</button></div>'
            : x.state === 'complete' ? '<div class="detail"><span class="mono">' + x.errors + '</span> errors · <span class="mono">' + x.warnings + '</span> warnings</div>' : '';
          return '<div class="run">' + ico(m[0]).replace('class="ico ', 'style="color:var(' + m[1] + ')" class="ico ') + '<span><span class="mono">' + x.file + '</span> · ' + label + '</span><span class="elapsed">' + (x.elapsed || '—') + '</span>' + bar + detail + '</div>';
        }).join('');
    }
  });

  /* ---------- Properties ---------- */
  spec({
    id: 'properties', name: 'Properties', icon: 'edit', jsx: 'UnitProperties',
    ref: 'Properties <dl> — components.md §3.4', frame: '240',
    controls: [
      { id: 'results', label: 'Results group', type: 'toggle', def: true },
      { id: 'review', label: 'Review state', type: 'select', options: ['draft', 'review', 'approved'], def: 'review' }
    ],
    gen: function (r, o) {
      var t = r.weighted(UNIT_TYPES), bed = r.range(4, 14);
      return {
        id: prefix(r.pick(RIVERS)) + String(r.int(5, 60) * 2).padStart(3, '0'), unit: t[0], review: o.review,
        props: { chainage: Math.round(r.range(0, 9000) * 10) / 10, bedLevel: r3(bed), bankLevel: r3(bed + r.range(2, 4)), manningsN: r3(r.range(0.025, 0.06)), panelMarkers: r.int(1, 5) },
        results: { stageMax: r3(bed + r.range(1, 3.5)), flowMax: r2(r.range(5, 300)), velocityMax: r2(r.range(0.3, 2.6)), timeOfPeak: '+' + pad2(r.int(6, 48)) + ':' + pad2(r.pick([0, 10, 20, 30, 40, 50])) }
      };
    },
    render: function (d, o) {
      var b = { draft: '<span class="badge badge--draft">Draft</span>', review: '<span class="badge badge--review">Peer review</span>', approved: '<span class="badge badge--approved">Approved</span>' }[d.review];
      var p = d.props, rs = d.results;
      return '<div class="panel" style="width:100%">' +
        '<div class="section-h"><span class="t">' + esc(d.unit) + ' · <span class="mono">' + d.id + '</span></span>' + b + '<button class="act" aria-label="Edit">' + ico('edit') + '</button></div>' +
        '<dl class="props"><dt>Chainage</dt><dd>' + thou(p.chainage.toFixed(1)) + '<span class="u">m</span></dd><dt>Bed level</dt><dd>' + p.bedLevel.toFixed(3) + '<span class="u">mAOD</span></dd><dt>Bank level</dt><dd>' + p.bankLevel.toFixed(3) + '<span class="u">mAOD</span></dd><dt>Manning\'s n</dt><dd>' + p.manningsN.toFixed(3) + '</dd><dt>Panel markers</dt><dd>' + p.panelMarkers + '</dd></dl>' +
        (o.results ? '<div class="section-h" style="margin-top:8px"><span class="t">Results · max</span></div><dl class="props"><dt>Stage</dt><dd>' + rs.stageMax.toFixed(3) + '<span class="u">mAOD</span></dd><dt>Flow</dt><dd>' + rs.flowMax.toFixed(2) + '<span class="u">m³/s</span></dd><dt>Velocity</dt><dd>' + rs.velocityMax.toFixed(2) + '<span class="u">m/s</span></dd><dt>Time of peak</dt><dd>' + rs.timeOfPeak + '<span class="u">h</span></dd></dl>' : '') +
        '</div>';
    }
  });

  /* ---------- Hydrograph ---------- */
  spec({
    id: 'hydrograph', name: 'Hydrograph', icon: 'time-series-mono', jsx: 'Hydrograph',
    ref: 'Time series — components.md §5.1, SKILL.md §2.7', frame: 'fluid',
    controls: [
      { id: 'lead', label: 'Lead time (h)', type: 'range', min: 6, max: 36, def: 24 },
      { id: 'forecast', label: 'Forecast', type: 'toggle', def: true },
      { id: 'ai', label: 'Flood IQ estimate', type: 'toggle', def: true },
      { id: 'gap', label: 'Telemetry gap', type: 'toggle', def: true },
      { id: 'thresholds', label: 'Thresholds', type: 'toggle', def: true }
    ],
    gen: function (r, o) {
      var now = Math.round(r.range(24, 40) * 2) / 2, hours = now + o.lead;
      var b = r.range(5, 11), rise = r.range(1.2, 4.5), tp = now + r.range(-6, o.lead * 0.8), w = r.range(5, 14);
      var truth = function (t) { return b + rise * gauss(t, tp, w); };
      var gap = null;
      if (o.gap) { var ga = r.int(4, Math.max(5, Math.floor(now - 6))); gap = [ga, ga + r.int(2, 4)]; }
      var observed = [];
      for (var t = 0; t <= Math.floor(now); t++) { if (gap && t > gap[0] && t < gap[1]) continue; observed.push([t, r3(truth(t) + r.range(-0.06, 0.06))]); }
      var mb = b + r.range(-0.15, 0.1), mr = rise * r.range(0.9, 1.1), mt = tp + r.range(-2, 2), mw = w * r.range(0.9, 1.15);
      var modelled = []; for (var t2 = 0; t2 <= hours; t2++) modelled.push([t2, r3(mb + mr * gauss(t2, mt, mw))]);
      var forecast = []; for (var t3 = now; t3 <= hours + 1e-9; t3 += 1) { var v = truth(t3), bw = 0.05 + 0.03 * (t3 - now); forecast.push([t3, r3(v), r3(v - bw), r3(v + bw)]); }
      var ar = rise * r.range(1, 1.15), at = tp - r.range(0, 2);
      var ai = []; for (var t4 = now + 3; t4 <= now + Math.min(o.lead, 18); t4 += 3) ai.push([t4, r3(b + ar * gauss(t4, at, w * 0.95))]);
      var bank = r2(b + rise * r.range(0.55, 0.85)), warn = r2(bank - r.range(0.3, 0.6)), alert = r2(warn - r.range(0.5, 1));
      return {
        gauge: { id: String(r.int(1000, 9999)), name: r.pick(PLACES) }, unit: 'mAOD', start: when(0), now: now, nowLabel: when(now), hours: hours,
        issued: hhmm(Math.round(now * 60) - r.int(20, 60)), gap: gap,
        thresholds: [{ label: 'Bank', value: bank, kind: 'bank' }, { label: 'Warning', value: warn, kind: 'warn' }, { label: 'Alert', value: alert, kind: 'alert' }],
        observed: observed, modelled: modelled, forecast: forecast, ai: ai
      };
    },
    render: function (d, o) {
      var W = 720, H = 300, L = 52, R = o.thresholds ? 132 : 24, T = 28, B = 34, t1 = d.hours;
      var vals = [];
      d.observed.forEach(function (p) { vals.push(p[1]); }); d.modelled.forEach(function (p) { vals.push(p[1]); });
      if (o.forecast) d.forecast.forEach(function (p) { vals.push(p[2], p[3]); });
      if (o.ai) d.ai.forEach(function (p) { vals.push(p[1]); });
      if (o.thresholds) d.thresholds.forEach(function (t) { vals.push(t.value); });
      var y0 = Math.floor(Math.min.apply(null, vals) - 0.2), y1 = Math.ceil(Math.max.apply(null, vals) + 0.2);
      var X = function (t) { return L + t / t1 * (W - L - R); }, Y = function (v) { return T + (1 - (v - y0) / (y1 - y0)) * (H - T - B); };
      var path = function (pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(''); };
      var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Stage hydrograph, gauge ' + d.gauge.id + '">';
      var step = (y1 - y0) > 6 ? 2 : 1;
      for (var v = y0; v <= y1; v += step) s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/><text x="' + (L - 8) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + v.toFixed(1) + '</text>';
      s += '<text x="' + (L - 8) + '" y="' + (T - 12) + '" text-anchor="end">' + d.unit + '</text>';
      var tick = t1 > 48 ? 12 : 6;
      for (var t = 0; t <= t1; t += tick) { var lbl = when(t); lbl = (t % 24 === 0) ? lbl.split(' ').slice(0, 2).join(' ') : lbl.split(' ')[2]; s += '<line class="axis" x1="' + X(t).toFixed(1) + '" x2="' + X(t).toFixed(1) + '" y1="' + (H - B) + '" y2="' + (H - B + 4) + '"/><text x="' + X(t).toFixed(1) + '" y="' + (H - B + 16) + '" text-anchor="middle">' + lbl + '</text>'; }
      s += '<line class="axis" x1="' + L + '" x2="' + (W - R) + '" y1="' + (H - B) + '" y2="' + (H - B) + '"/>';
      if (o.forecast) {
        var up = d.forecast.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[3]).toFixed(1); }).join('');
        var dn = d.forecast.slice().reverse().map(function (p) { return 'L' + X(p[0]).toFixed(1) + ' ' + Y(p[2]).toFixed(1); }).join('');
        s += '<path class="band" d="' + up + dn + 'Z"/>';
      }
      if (o.thresholds) d.thresholds.forEach(function (th) { s += '<line class="thr thr--' + th.kind + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(th.value).toFixed(1) + '" y2="' + Y(th.value).toFixed(1) + '"/><text class="thr-label" x="' + (W - R + 6) + '" y="' + (Y(th.value) + 3).toFixed(1) + '">' + th.label + ' ' + th.value.toFixed(2) + '</text>'; });
      if (d.gap) s += '<rect class="gap-band" x="' + X(d.gap[0]).toFixed(1) + '" y="' + T + '" width="' + (X(d.gap[1]) - X(d.gap[0])).toFixed(1) + '" height="' + (H - T - B) + '"><title>Missing: telemetry outage ' + when(d.gap[0]) + ' – ' + when(d.gap[1]) + '. Not interpolated.</title></rect><text class="gap-label" x="' + ((X(d.gap[0]) + X(d.gap[1])) / 2).toFixed(1) + '" y="' + (T + 12) + '" text-anchor="middle">NO DATA</text>';
      s += '<path class="s-mod" d="' + path(d.modelled) + '"/>';
      var seg = [], segs = [];
      d.observed.forEach(function (p, i) { if (i && p[0] - d.observed[i - 1][0] > 1.01) { segs.push(seg); seg = []; } seg.push(p); }); segs.push(seg);
      segs.forEach(function (sg) { if (sg.length > 1) s += '<path class="s-obs" d="' + path(sg) + '"/>'; });
      d.observed.forEach(function (p) { if (p[0] % 3 === 0) s += '<circle class="s-obs-pt" r="2.5" cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '"/>'; });
      if (o.forecast) s += '<path class="s-fc" d="' + path(d.forecast) + '"/>';
      if (o.ai && d.ai.length) { s += '<path class="s-ai" d="' + path([[d.now, d.forecast[0][1]]].concat(d.ai)) + '"/>'; d.ai.forEach(function (p) { s += '<circle class="s-ai-pt" r="3" cx="' + X(p[0]).toFixed(1) + '" cy="' + Y(p[1]).toFixed(1) + '"/>'; }); }
      s += '<line class="now" x1="' + X(d.now).toFixed(1) + '" x2="' + X(d.now).toFixed(1) + '" y1="' + T + '" y2="' + (H - B) + '"/><text class="now-label" x="' + (X(d.now) + 4).toFixed(1) + '" y="' + (T + 24) + '">NOW ' + d.nowLabel.split(' ')[2] + '</text>';
      s += '</svg>';
      var lg = '<div class="chart-legend"><span><svg viewBox="0 0 28 10"><line x1="0" y1="5" x2="28" y2="5" style="stroke:var(--series-observed);stroke-width:1.5"/><circle cx="14" cy="5" r="2.5" style="fill:var(--series-observed)"/></svg>Observed · ' + d.gauge.id + '</span>' +
        '<span><svg viewBox="0 0 28 10"><line x1="0" y1="5" x2="28" y2="5" style="stroke:var(--series-modelled);stroke-width:1.5"/></svg>Modelled</span>' +
        (o.forecast ? '<span><svg viewBox="0 0 28 10"><rect x="0" y="1" width="28" height="8" style="fill:var(--series-forecast-band)"/><line x1="0" y1="5" x2="28" y2="5" style="stroke:var(--series-forecast);stroke-width:1.5;stroke-dasharray:5 3"/></svg>Forecast · issued ' + d.issued + ' · +' + (d.hours - d.now) + 'h</span>' : '') +
        (o.ai ? '<span><svg viewBox="0 0 28 10"><line x1="0" y1="5" x2="28" y2="5" style="stroke:var(--agent-accent);stroke-width:1.5;stroke-dasharray:1 3;stroke-linecap:round"/></svg><img class="agent-mark" src="flood-intelligence-design-skill/flood-intelligence-design/assets/logos/flood-iq.svg" alt="Flood IQ" width="16" height="16"> Flood IQ estimate</span>' : '') + '</div>';
      return '<div class="chart-head"><span class="t">Stage · ' + esc(d.gauge.name) + '</span><span class="mono muted">' + d.gauge.id + '</span><span class="cap">' + d.start + ' → ' + when(d.hours) + ' GMT</span></div>' + s + lg;
    }
  });

  /* ---------- Long section ---------- */
  spec({
    id: 'long-section', name: 'Long section', icon: 'tuflow-long-section-mono', jsx: 'LongSection',
    ref: 'Long section — components.md §5.2', frame: 'fluid',
    controls: [
      { id: 'units', label: 'Units', type: 'range', min: 3, max: 16, def: 9 },
      { id: 'banks', label: 'Banks', type: 'toggle', def: true },
      { id: 'water', label: 'Water surface', type: 'toggle', def: true }
    ],
    gen: function (r, o) {
      var pre = prefix(r.pick(RIVERS)), ch = 0, z = r.range(7, 14), slope = r.range(0.0004, 0.0016), depth = r.range(1.5, 3), units = [];
      for (var i = 0; i < o.units; i++) {
        if (i) ch += r.range(120, 320);
        var bed = z - slope * ch + r.range(-0.25, 0.25); depth = Math.max(0.6, depth + r.range(-0.35, 0.35));
        units.push({ id: pre + String(10 + i * 2).padStart(3, '0'), chainage: Math.round(ch * 10) / 10, bed: r3(bed), bank: r3(bed + depth + r.range(0.3, 1.4)), wsl: r3(bed + depth) });
      }
      return { reach: pre, units: units, unit: 'mAOD' };
    },
    render: function (d, o) {
      var W = 720, H = 260, L = 52, R = 24, T = 28, B = 40, us = d.units, C1 = Math.max(1, us[us.length - 1].chainage);
      var vals = []; us.forEach(function (u) { vals.push(u.bed); if (o.banks) vals.push(u.bank); if (o.water) vals.push(u.wsl); });
      var y0 = Math.floor(Math.min.apply(null, vals) - 1), y1 = Math.ceil(Math.max.apply(null, vals) + 0.5);
      var X = function (c) { return L + c / C1 * (W - L - R); }, Y = function (v) { return T + (1 - (v - y0) / (y1 - y0)) * (H - T - B); };
      var path = function (k) { return us.map(function (u, i) { return (i ? 'L' : 'M') + X(u.chainage).toFixed(1) + ' ' + Y(u[k]).toFixed(1); }).join(''); };
      var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Long section">';
      var step = (y1 - y0) > 8 ? 2 : 1;
      for (var v = y0; v <= y1; v += step) s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/><text x="' + (L - 8) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + v.toFixed(1) + '</text>';
      s += '<text x="' + (L - 8) + '" y="' + (T - 12) + '" text-anchor="end">mAOD</text>';
      var tk = C1 > 3000 ? 1000 : C1 > 1200 ? 500 : 200;
      for (var c = 0; c <= C1; c += tk) s += '<text x="' + X(c).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + thou(c) + '</text>';
      s += '<text x="' + (W - R) + '" y="' + (H - 22) + '" text-anchor="end">chainage m</text>';
      if (o.water) { var wpath = path('wsl') + us.slice().reverse().map(function (u) { return 'L' + X(u.chainage).toFixed(1) + ' ' + Y(u.bed).toFixed(1); }).join('') + 'Z'; s += '<path class="ls-water" d="' + wpath + '"/><path class="ls-wsl" d="' + path('wsl') + '"/>'; }
      if (o.banks) s += '<path class="ls-bank" d="' + path('bank') + '"/>';
      s += '<path class="ls-bed" d="' + path('bed') + '"/>';
      us.forEach(function (u) { s += '<line class="ls-tick" x1="' + X(u.chainage).toFixed(1) + '" x2="' + X(u.chainage).toFixed(1) + '" y1="' + Y(u.bed).toFixed(1) + '" y2="' + (Y(u.bed) + 6).toFixed(1) + '"/><text class="ls-unit" x="' + X(u.chainage).toFixed(1) + '" y="' + (Y(u.bed) + 18).toFixed(1) + '" text-anchor="middle">' + u.id + '<title>' + u.id + ' · ch ' + u.chainage.toFixed(1) + ' m · bed ' + u.bed.toFixed(3) + ' · WSL ' + u.wsl.toFixed(3) + ' mAOD</title></text>'; });
      return s + '</svg>';
    }
  });

  /* ---------- Results grid ---------- */
  var RAMPS = {
    depth: { tok: '--results-depth-', unit: 'm', bins: [0.15, 0.3, 0.6, 1.2], labels: ['0.00–0.15', '0.15–0.30', '0.30–0.60', '0.60–1.20', '> 1.20'], title: 'Max depth' },
    velocity: { tok: '--results-velocity-', unit: 'm/s', bins: [0.5, 1, 1.5, 2], labels: ['0.0–0.5', '0.5–1.0', '1.0–1.5', '1.5–2.0', '> 2.0'], title: 'Max velocity' },
    diff: { tok: '--results-diff-', unit: 'm', bins: [-0.3, -0.15, -0.06, -0.02, 0.02, 0.06, 0.15, 0.3], labels: ['< −0.30', '−0.30', '−0.15', '−0.06', '±0.02', '+0.06', '+0.15', '+0.30', '> +0.30'], title: 'Depth difference B − A' }
  };
  function binOf(v, bins) { var i = 0; while (i < bins.length && v >= bins[i]) i++; return i + 1; }
  spec({
    id: 'results-grid', name: 'Results grid', icon: '2D-results-mono', jsx: 'ResultsGrid',
    ref: 'Results layers + typed absence — components.md §5.3, SKILL.md §2.8', frame: 'fluid', canvas: true,
    controls: [
      { id: 'cols', label: 'Columns', type: 'range', min: 16, max: 64, def: 40 },
      { id: 'ramp', label: 'Ramp', type: 'select', options: ['depth', 'velocity', 'diff'], def: 'depth' },
      { id: 'absence', label: 'Typed absence', type: 'toggle', def: true }
    ],
    gen: function (r, o) {
      var C = o.cols, Rn = Math.max(8, Math.round(C * 0.5));
      var amp = r.range(Rn * 0.1, Rn * 0.3), freq = r.range(4, 9), ph = r.range(0, 6.28), width = r.range(Rn * 0.12, Rn * 0.28), peak = r.range(0.8, 2.4), vk = r.range(0.7, 1.3);
      var inact = o.absence ? { col: r.int(0, C - 6), row: r.bool() ? 0 : Rn - 4, w: r.int(4, Math.max(5, (C / 4) | 0)), h: r.int(3, Math.max(4, (Rn / 3) | 0)) } : null;
      var cells = [], wet = [];
      for (var y = 0; y < Rn; y++) {
        var row = [];
        for (var x = 0; x < C; x++) {
          if (inact && x >= inact.col && x < inact.col + inact.w && y >= inact.row && y < inact.row + inact.h) { row.push('inactive'); continue; }
          var cy = Rn / 2 + amp * Math.sin(x / freq + ph), depth = peak * Math.exp(-Math.pow(Math.abs(y + 0.5 - cy) / width, 2)) - 0.08 + r.range(-0.04, 0.04);
          if (depth <= 0) { row.push(0); continue; }
          var v = o.ramp === 'depth' ? depth : o.ramp === 'velocity' ? depth * vk * r.range(0.7, 1.3) : 0.5 * Math.sin(x / 5 + ph) * Math.cos(y / 4) * Math.min(1, depth * 2);
          row.push(r3(v)); wet.push([y, x]);
        }
        cells.push(row);
      }
      if (o.absence && wet.length > 10) {
        for (var m = r.int(2, 6); m > 0; m--) { var p = r.pick(wet); cells[p[0]][p[1]] = 'missing'; }
        for (var u = r.int(1, 3); u > 0; u--) { var q = r.pick(wet); cells[q[0]][q[1]] = 'unstable'; }
      }
      var stats = { wet: 0, dry: 0, inactive: 0, missing: 0, unstable: 0, max: 0 };
      cells.forEach(function (row) { row.forEach(function (c) { if (typeof c === 'number') { if (c === 0) stats.dry++; else { stats.wet++; stats.max = Math.max(stats.max, Math.abs(c)); } } else stats[c]++; }); });
      stats.max = r3(stats.max);
      return { cols: C, rows: Rn, ramp: o.ramp, unit: RAMPS[o.ramp].unit, cellSize: '10 m', inactiveArea: inact, stats: stats, cells: cells };
    },
    render: function (d, o, ctx) {
      var rp = RAMPS[d.ramp], S = 10, W = d.cols * S, H = d.rows * S, hid = 'pgc-hatch-' + ctx.uid;
      var s = '<svg class="pgc-grid" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + rp.title + ' grid"><defs><pattern id="' + hid + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" class="pgc-hatch"/></pattern></defs>';
      s += '<rect class="pgc-base" width="' + W + '" height="' + H + '"/>';
      for (var gx = 0; gx <= d.cols; gx += 5) s += '<line class="pgc-gridline" x1="' + gx * S + '" x2="' + gx * S + '" y1="0" y2="' + H + '"/>';
      for (var gy = 0; gy <= d.rows; gy += 5) s += '<line class="pgc-gridline" y1="' + gy * S + '" y2="' + gy * S + '" x1="0" x2="' + W + '"/>';
      d.cells.forEach(function (row, y) {
        row.forEach(function (c, x) {
          var at = 'x="' + x * S + '" y="' + y * S + '" width="' + (S - 1) + '" height="' + (S - 1) + '"', rc = 'r' + y + ' c' + x + ' · ';
          if (c === 'inactive') return;
          if (c === 'missing') { s += '<rect class="pgc-cell pgc-cell--missing" ' + at + '><title>' + rc + 'Missing · result not received</title></rect>'; return; }
          if (c === 'unstable') { s += '<rect class="pgc-cell pgc-cell--unstable" ' + at + '><title>' + rc + 'Unstable · solver diverged; not plotted</title></rect>'; return; }
          if (c === 0) { s += '<rect class="pgc-cell pgc-cell--dry" ' + at + '><title>' + rc + 'Dry · 0.000 ' + d.unit + '</title></rect>'; return; }
          var k = binOf(c, rp.bins);
          if (d.ramp === 'diff' && k === 5) { s += '<rect class="pgc-cell pgc-cell--dry" ' + at + '><title>' + rc + 'No change · ' + c.toFixed(3) + ' ' + d.unit + '</title></rect>'; return; }
          s += '<rect class="pgc-cell" ' + at + ' style="fill:var(' + rp.tok + k + ')"><title>' + rc + c.toFixed(3) + ' ' + d.unit + '</title></rect>';
        });
      });
      var ia = d.inactiveArea;
      if (ia) s += '<rect class="pgc-inactive" x="' + ia.col * S + '" y="' + ia.row * S + '" width="' + ia.w * S + '" height="' + ia.h * S + '" style="fill:url(#' + hid + ')"><title>Inactive · not simulated in this area</title></rect>';
      s += '</svg>';
      var n = rp.labels.length;
      var lg = '<div class="pgc-legend"><span class="label-s">' + rp.title + ' <span class="mono muted">' + d.unit + '</span></span>' +
        rp.labels.map(function (l, i) { var tr = d.ramp === 'diff' && i === 4; return '<span class="legend__row"><span class="legend__chip' + (tr ? ' pgc-chip-none' : '') + '"' + (tr ? '' : ' style="background:var(' + rp.tok + (i + 1) + ')"') + '></span>' + l + '</span>'; }).join('') +
        (o.absence ? '<span class="legend__row"><span class="legend__chip pgc-chip-inactive"></span>Inactive</span><span class="legend__row"><span class="legend__chip pgc-chip-missing"></span>Missing</span><span class="legend__row"><span class="legend__chip pgc-chip-unstable"></span>Unstable</span>' : '') + '</div>';
      void n;
      return s + lg;
    }
  });

  /* ---------- Flood IQ proposal ---------- */
  var PARAMS = [['Manning\'s n', '', 3, 0.025, 0.06], ['Bank level', 'mAOD', 2, 8, 14], ['Spill coefficient', '', 2, 1.2, 1.7], ['Weir crest', 'mAOD', 3, 6, 12], ['Bridge loss k', '', 2, 0.2, 1.5]];
  spec({
    id: 'iq-proposal', name: 'Flood IQ proposal', icon: 'message', jsx: 'FloodIqProposal',
    ref: 'Flood IQ panel — components.md §6, SKILL.md §2.10', frame: '360',
    controls: [
      { id: 'changes', label: 'Changes', type: 'range', min: 1, max: 8, def: 3 },
      { id: 'reasoning', label: 'Reasoning', type: 'toggle', def: true },
      { id: 'cost', label: 'Credit cost', type: 'toggle', def: false },
      { id: 'state', label: 'State', type: 'select', options: ['pending', 'accepted', 'rejected'], def: 'pending' }
    ],
    gen: function (r, o) {
      var p = r.pick(PARAMS), pre = prefix(r.pick(RIVERS)), start = r.int(5, 40), changes = [];
      for (var i = 0; i < o.changes; i++) {
        var from = r.range(p[3], p[4]), to = from * r.range(1.05, 1.25);
        changes.push({ unit: pre + String((start + i) * 2).padStart(3, '0'), parameter: p[0], unitOfMeasure: p[1], from: +from.toFixed(p[2]), to: +to.toFixed(p[2]) });
      }
      return {
        ask: 'Check ' + p[0].toLowerCase() + ' on the ' + r.pick(PLACES) + ' reach against the survey.',
        reply: changes.length + ' unit' + (changes.length > 1 ? 's look' : ' looks') + ' low for the channel description. I\'d raise ' + (changes.length > 1 ? 'them' : 'it') + ' as below.',
        reasoning: 'Compared survey photos and channel descriptions for ' + changes[0].unit + (changes.length > 1 ? '–' + changes[changes.length - 1].unit : '') + '. Peak stage is sensitive to this parameter (+' + r.range(0.03, 0.15).toFixed(2) + ' m per step).',
        decimals: p[2], credits: r.int(10, 120), at: hhmm(NOW_MIN), state: o.state, changes: changes
      };
    },
    render: function (d, o) {
      var rows = d.changes.map(function (c) { return '<div><span>' + c.unit + '</span><span>' + (c.unitOfMeasure || '') + '</span><span><span class="from">' + c.from.toFixed(d.decimals) + '</span> → <span class="to">' + c.to.toFixed(d.decimals) + '</span></span></div>'; }).join('');
      var cls = d.state === 'accepted' ? ' is-accepted' : d.state === 'rejected' ? ' is-rejected' : '';
      return '<div class="iq__msgs" style="padding:0">' +
        '<div class="msg msg--me">' + esc(d.ask) + '</div>' +
        '<div class="msg msg--agent"><div class="msg__who"><img class="agent-mark" src="flood-intelligence-design-skill/flood-intelligence-design/assets/logos/flood-iq.svg" alt="Flood IQ" width="16" height="16">Flood IQ<span class="cap">' + d.at + '</span></div>' + esc(d.reply) +
        (o.reasoning ? '<details><summary>Reasoning</summary><p>' + esc(d.reasoning) + '</p></details>' : '') +
        '<div class="proposal' + cls + '"><div class="proposal__h">' + esc(d.changes[0].parameter) + '<span class="cap">' + d.changes.length + ' unit' + (d.changes.length > 1 ? 's' : '') + '</span></div>' +
        '<div class="proposal__rows">' + rows + '</div>' +
        '<div class="proposal__f"><button class="btn btn--ghost btn--sm" data-act="preview">' + ico('show-selected') + 'Preview</button><span class="spacer"></span><button class="btn btn--secondary btn--sm" data-act="reject">Reject</button><button class="btn btn--primary btn--sm" data-act="accept">Accept</button></div>' +
        '<div class="proposal__done">' + ico('check') + '<span>Accepted · <img class="agent-mark" src="flood-intelligence-design-skill/flood-intelligence-design/assets/logos/flood-iq.svg" alt="Flood IQ" width="16" height="16"> by Flood IQ · <span class="mono">' + d.at + '</span></span><span style="flex:1"></span><button class="btn btn--ghost btn--sm" data-act="undo">' + ico('undo') + 'Undo</button></div></div>' +
        (o.cost ? '<div class="cost">' + ico('stopwatch') + '<span>Re-run to confirm</span><span class="mono">≈ ' + d.credits + ' credits</span></div>' : '') +
        '</div></div>';
    },
    after: function (el) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-act]'); if (!b) return;
        var p = $('.proposal', el), a = b.dataset.act;
        if (a === 'accept') { p.classList.add('is-accepted'); p.classList.remove('is-rejected'); }
        if (a === 'reject') p.classList.add('is-rejected');
        if (a === 'undo') p.classList.remove('is-accepted');
      });
    }
  });

  /* ==================================================================
     State + URL
     ================================================================== */
  var FRAMES = [['240', 'Panel 240'], ['360', '360'], ['560', '560'], ['fluid', 'Fluid']];
  var THEMES = [['page', 'Page'], ['dark', 'Dark'], ['light', 'Light'], ['both', 'Both']];
  var st = { touched: false, spec: SPECS[0], seed: 2026, opts: {}, frame: null, theme: 'page', inspect: false, tab: 'html', pinned: null, data: null, an: null };
  var uidN = 0;

  function defaults(s) { var o = {}; s.controls.forEach(function (c) { o[c.id] = c.def; }); return o; }
  function readURL() {
    var q = new URLSearchParams(location.search);
    var s = SPECS.filter(function (x) { return x.id === q.get('pg'); })[0];
    if (!s) return false;
    st.spec = s; st.opts = defaults(s);
    s.controls.forEach(function (c) {
      var v = q.get('c_' + c.id); if (v == null) return;
      if (c.type === 'range') { var n = +v; if (!isNaN(n)) st.opts[c.id] = Math.max(c.min, Math.min(c.max, n)); }
      else if (c.type === 'toggle') st.opts[c.id] = v === '1';
      else if (c.options.indexOf(v) > -1) st.opts[c.id] = v;
    });
    if (q.get('seed') && !isNaN(+q.get('seed'))) st.seed = +q.get('seed');
    if (FRAMES.some(function (f) { return f[0] === q.get('fw'); })) st.frame = q.get('fw');
    if (THEMES.some(function (t) { return t[0] === q.get('pt'); })) st.theme = q.get('pt');
    if (/^(html|react|css|tokens|data)$/.test(q.get('tab') || '')) st.tab = q.get('tab');
    return true;
  }
  function linkURL(forShare) {
    var q = new URLSearchParams(location.search);
    ['pg', 'seed', 'fw', 'pt', 'tab'].forEach(function (k) { q.delete(k); });
    if (st.tab !== 'html') q.set('tab', st.tab);
    Array.from(q.keys()).forEach(function (k) { if (k.indexOf('c_') === 0) q.delete(k); });
    q.set('pg', st.spec.id); q.set('seed', st.seed);
    if (st.frame !== st.spec.frame) q.set('fw', st.frame);
    if (st.theme !== 'page') q.set('pt', st.theme);
    st.spec.controls.forEach(function (c) { if (st.opts[c.id] !== c.def) q.set('c_' + c.id, c.type === 'toggle' ? (st.opts[c.id] ? '1' : '0') : st.opts[c.id]); });
    return location.pathname + '?' + q.toString() + (forShare ? '#playground' : location.hash);
  }
  // Only mirror playground state into the address bar once the user has used the playground,
  // and never change the current #section, so reloads and TOC links are not hijacked.
  function syncURL() { if (st.touched) history.replaceState(null, '', linkURL(false)); }

  /* ==================================================================
     Build chrome
     ================================================================== */
  host.innerHTML =
    '<nav class="pg-list" aria-label="Playground components"><div class="toc__title">Components</div>' +
      SPECS.map(function (s) { return '<button type="button" class="pg-item" data-id="' + s.id + '">' + ico(s.icon) + '<span>' + s.name + '</span></button>'; }).join('') +
      '<div class="pg-list__note cap">Same seed + controls = same data. Copy link to share an exact state.</div></nav>' +
    '<div class="pg-main">' +
      '<div class="pg-bar">' +
        '<div class="pg-bar__title"><span id="pgName"></span><span class="cap" id="pgRef"></span></div>' +
        '<div class="pg-seed"><label class="cap" for="pgSeed">Seed</label><div class="input-wrap"><input id="pgSeed" class="mono" type="number" min="0" step="1" inputmode="numeric"></div>' +
          '<button class="btn btn--secondary btn--sm" id="pgRoll" title="New random seed  R">' + ico('refresh') + 'Randomise</button></div>' +
        '<div class="seg" role="group" aria-label="Frame width" id="pgFrame">' + FRAMES.map(function (f) { return '<button type="button" data-v="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' +
        '<div class="seg" role="group" aria-label="Stage theme" id="pgTheme">' + THEMES.map(function (t) { return '<button type="button" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
        '<button class="btn btn--ghost btn--sm" id="pgInspect" aria-pressed="false" title="Hover the stage to see each element\'s tokens; click to pin">' + ico('point-query') + 'Inspect</button>' +
        '<button class="btn btn--ghost btn--sm" id="pgLink">' + ico('share') + 'Copy link</button>' +
      '</div>' +
      '<div class="pg-controls" id="pgControls"></div>' +
      '<div class="pg-stages" id="pgStages"></div>' +
      '<div class="pg-lint" id="pgLint"></div>' +
      '<div class="pg-insp-bar">' +
        '<div class="pg-tabs" role="tablist" id="pgTabs">' +
          [['html', 'HTML'], ['react', 'React'], ['css', 'CSS'], ['tokens', 'Tokens'], ['data', 'Data']].map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '">' + t[1] + ' <span class="n" data-n="' + t[0] + '"></span></button>'; }).join('') +
        '</div>' +
        '<div class="pg-filter" id="pgFilter" hidden>Pinned <code id="pgPinned"></code><button class="btn btn--ghost btn--sm" id="pgUnpin">' + ico('cancel') + 'Clear</button></div>' +
        '<span style="flex:1"></span><button class="btn btn--ghost btn--sm" id="pgCopy">' + ico('copy') + 'Copy</button>' +
      '</div>' +
      '<div class="pg-panel" id="pgPanel" role="tabpanel"></div>' +
    '</div>';

  var elStages = $('#pgStages'), elPanel = $('#pgPanel');

  function renderControls() {
    $('#pgControls').innerHTML = st.spec.controls.map(function (c) {
      var v = st.opts[c.id];
      if (c.type === 'range') return '<label class="pg-ctl">' + c.label + '<input type="range" data-c="' + c.id + '" min="' + c.min + '" max="' + c.max + '" value="' + v + '"><span class="v">' + v + '</span></label>';
      if (c.type === 'toggle') return '<label class="pg-ctl"><span class="switch"><input type="checkbox" data-c="' + c.id + '"' + (v ? ' checked' : '') + '><span></span></span>' + c.label + '</label>';
      return '<label class="pg-ctl">' + c.label + '<select class="input" data-c="' + c.id + '" style="width:auto">' + c.options.map(function (op) { return '<option' + (op === v ? ' selected' : '') + '>' + op + '</option>'; }).join('') + '</select></label>';
    }).join('');
  }
  $('#pgControls').addEventListener('input', function (e) {
    var el = e.target, id = el.dataset.c; if (!id) return;
    var c = st.spec.controls.filter(function (x) { return x.id === id; })[0];
    st.opts[id] = c.type === 'range' ? +el.value : c.type === 'toggle' ? el.checked : el.value;
    if (c.type === 'range') el.nextElementSibling.textContent = el.value;
    render();
  });

  function setSegs() {
    $$('#pgFrame button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === st.frame)); });
    $$('#pgTheme button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === st.theme)); });
    $$('.pg-item', host).forEach(function (b) { b.setAttribute('aria-current', String(b.dataset.id === st.spec.id)); });
    $$('#pgTabs button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === st.tab)); });
    $('#pgInspect').setAttribute('aria-pressed', String(st.inspect));
    elStages.classList.toggle('is-inspect', st.inspect);
  }

  function selectSpec(s, keepOpts) {
    st.spec = s; if (!keepOpts) { st.opts = defaults(s); st.frame = s.frame; }
    if (!st.frame) st.frame = s.frame;
    $('#pgName').textContent = s.name; $('#pgRef').textContent = s.ref;
    renderControls(); render();
  }

  /* ==================================================================
     Render stage
     ================================================================== */
  function render() {
    st.pinned = null;
    $('#pgSeed').value = st.seed;
    st.data = st.spec.gen(RNG(st.seed), st.opts);
    var modes = st.theme === 'both' ? ['dark', 'light'] : [st.theme];
    var w = st.frame === 'fluid' ? '100%' : st.frame + 'px';
    elStages.classList.toggle('is-both', modes.length > 1);
    elStages.innerHTML = modes.map(function (m) {
      var html = st.spec.render(st.data, st.opts, { uid: ++uidN });
      return '<div class="pg-stage-wrap"><div class="pg-stage__label">' + (m === 'page' ? 'Page theme · ' + FI.theme() : m) + ' · ' + (st.frame === 'fluid' ? 'fluid' : st.frame + 'px') + '</div>' +
        '<div class="pg-stage' + (st.spec.canvas ? ' pg-stage--canvas' : '') + '"' + (m !== 'page' ? ' data-theme="' + m + '"' : '') + '><div class="pg-frame" style="width:' + w + '">' + html + '</div></div></div>';
    }).join('') + '<div class="pg-ov" id="pgOv"></div>';
    FI.hydrate(elStages);
    if (st.spec.after) $$('.pg-frame', elStages).forEach(function (f) { st.spec.after(f, st.data); });
    st.an = analyse($('.pg-frame', elStages));
    setSegs(); renderLint(); renderTab();
    syncURL();
  }

  /* ==================================================================
     Analysis: rules, tokens, lint
     ================================================================== */
  var RULES = null, VAR_RE = /var\((--[\w-]+)/g;
  var PSEUDO = /::?(?:hover|active|focus|focus-visible|focus-within|checked|disabled|indeterminate|before|after|placeholder|backdrop|first-child|last-child|empty|-webkit-[\w-]+)(?![\w-])/g;
  function splitTop(s, sep) {
    var out = [], depth = 0, q = null, cur = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (q) { if (ch === q) q = null; cur += ch; continue; }
      if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
      if (ch === '(') depth++; if (ch === ')') depth--;
      if (ch === sep && depth === 0) { out.push(cur); cur = ''; continue; }
      cur += ch;
    }
    if (cur.trim()) out.push(cur);
    return out.map(function (x) { return x.trim(); }).filter(Boolean);
  }
  function ensureRules() {
    if (RULES) return;
    RULES = []; var idx = 0;
    function walk(list, media, href) {
      Array.prototype.forEach.call(list, function (r) {
        if (r.selectorText) {
          var text = r.cssText, body = text.slice(text.indexOf('{') + 1, text.lastIndexOf('}'));
          var vars = []; var m; VAR_RE.lastIndex = 0; while ((m = VAR_RE.exec(body))) if (vars.indexOf(m[1]) < 0) vars.push(m[1]);
          RULES.push({ idx: idx++, rule: r, sel: r.selectorText, media: media, src: href, body: body, vars: vars,
            parts: splitTop(r.selectorText, ',').filter(function (p) { return p.indexOf('.') > -1; }).map(function (p) { return p.replace(PSEUDO, '') || '*'; }) });
        } else if (r.cssRules && r.media) walk(r.cssRules, r.media.mediaText, href);
      });
    }
    Array.prototype.forEach.call(document.styleSheets, function (sh) {
      if (sh.href && /tokens\.css|fonts\.googleapis/.test(sh.href)) return;
      var list; try { list = sh.cssRules; } catch (e) { return; }
      walk(list, null, sh.href ? sh.href.replace(location.origin, '').replace(/^\//, '').split('?')[0] : 'inline <style>');
    });
  }
  var matchCache = new Map();
  function keyOf(el) {
    var k = '', n = el, d = 0;
    while (n && n.nodeType === 1 && !(n.classList && n.classList.contains('pg-frame')) && d < 14) { k += n.localName + '.' + (n.getAttribute('class') || '') + '[' + (n.getAttribute('aria-selected') || '') + (n.getAttribute('type') || '') + ']>'; n = n.parentElement; d++; }
    var p = el.previousElementSibling;
    return k + '|' + (p ? p.localName + '.' + (p.getAttribute('class') || '') : '');
  }
  function matchRules(el) {
    ensureRules();
    var key = keyOf(el);
    if (matchCache.has(key)) return matchCache.get(key);
    var out = RULES.filter(function (R) { return R.parts.some(function (p) { try { return el.matches(p); } catch (e) { return false; } }); });
    matchCache.set(key, out);
    return out;
  }
  function attrVars(el) {
    var out = [];
    Array.prototype.forEach.call(el.attributes, function (a) { if (a.name.indexOf('data-') === 0) return; var m; VAR_RE.lastIndex = 0; while ((m = VAR_RE.exec(a.value))) out.push(m[1]); });
    return out;
  }
  function hardColours(text) {
    var out = []; if (!text) return out;
    text = text.replace(/url\([^)]*\)/g, '');
    splitTop(text, ';').forEach(function (decl) {
      var i = decl.indexOf(':'); if (i < 0) return;
      var val = decl.slice(i + 1), m, re = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\([^)]*\)|\b(?:white|black)\b(?!-)/g;
      while ((m = re.exec(val))) out.push(decl.slice(0, i).trim() + ': ' + m[0]);
    });
    return out;
  }
  function describe(el) {
    var cls = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
    return el.localName + (cls.length ? '.' + cls.join('.') : '');
  }
  function analyse(root) {
    var els = $$('*', root), tokens = new Map(), elTok = new Map(), used = new Set(), hard = [], locals = new Set();
    function add(n, el, R) { var t = tokens.get(n); if (!t) { t = { name: n, els: new Set(), rules: new Set(), inline: 0 }; tokens.set(n, t); } t.els.add(el); if (R) t.rules.add(R); else t.inline++; }
    els.forEach(function (el) {
      var set = new Set();
      matchRules(el).forEach(function (R) { used.add(R); R.vars.forEach(function (n) { set.add(n); add(n, el, R); }); });
      attrVars(el).forEach(function (n) { set.add(n); add(n, el, null); });
      if (!el.closest('.ico')) { var hs = hardColours(el.getAttribute('style')); Array.prototype.forEach.call(el.attributes, function (a) { if (/^(fill|stroke|color|stop-color)$/.test(a.name) && /^#|rgb/.test(a.value)) hs.push(a.name + '="' + a.value + '"'); }); if (hs.length) hard.push({ where: describe(el) + ' (inline)', values: hs }); }
      elTok.set(el, set);
    });
    used.forEach(function (R) { var hs = hardColours(R.body); if (hs.length) hard.push({ where: R.sel, values: hs }); });
    var known = Object.keys(FI.decl.dark).length > 0;
    if (known) tokens.forEach(function (t, n) { if (!(n in FI.decl.dark)) { locals.add(n); tokens.delete(n); } });
    return { root: root, els: els, tokens: tokens, elTok: elTok, rules: Array.from(used).sort(function (a, b) { return a.idx - b.idx; }), hard: hard, locals: locals };
  }
  function layer(n) {
    if (/^--(ui|brand|dataviz)-/.test(n)) return ['1a', 'Primitive', 'error'];
    if (/^--(neutral|blue|green|yellow|orange|red|purple)-\d+$/.test(n)) return ['1c', 'Moded', 'warning'];
    if (/^--(spacing|radius|fs|fw|lh|font|shell|motion)-/.test(n)) return ['1b', 'Non-colour', 'neutral'];
    return ['2', 'Semantic', 'success'];
  }
  function chain(n, th) {
    var seq = [n], v = FI.decl[th][n], guard = 0;
    while (v && guard++ < 8) { var m = v.match(/^var\((--[\w-]+)\)$/); if (!m) break; seq.push(m[1]); v = FI.decl[th][m[1]]; }
    return { seq: seq, literal: v || '' };
  }
  var probes = {};
  function probe(th) {
    if (!probes[th]) { probes[th] = document.createElement('div'); probes[th].setAttribute('data-theme', th); probes[th].className = 'pg-probe'; document.body.appendChild(probes[th]); }
    return probes[th];
  }
  function valueIn(n, th) { return getComputedStyle(probe(th)).getPropertyValue(n).trim(); }
  function isColour(v) { var x = FI.norm(v); return /^#|^rgba?\(|^transparent$/.test(x); }

  /* APCA scan of rendered HTML text in a stage (SVG chart text is covered by token audit). */
  function effectiveBg(el) {
    var layers = [], n = el;
    while (n && n.nodeType === 1) {
      var c = FI.rgba(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
      if (n.classList.contains('pg-stage')) break;
      n = n.parentElement;
    }
    var bg = [255, 255, 255, 1];
    if (layers.length && layers[layers.length - 1][3] >= 1) bg = layers.pop();
    for (var i = layers.length - 1; i >= 0; i--) bg = FI.over(layers[i], bg);
    return bg;
  }
  function apcaScan(frame) {
    var res = [];
    $$('*', frame).forEach(function (el) {
      if (el.namespaceURI === SVGNS || el.closest('.ico')) return;
      var own = Array.prototype.some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
      if (!own) return;
      var cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || !el.getClientRects().length) return;
      var bg = effectiveBg(el), fg = FI.over(FI.rgba(cs.color), bg);
      var lc = FI.apcaLc(fg, bg), a = Math.abs(lc), size = parseFloat(cs.fontSize), wt = parseInt(cs.fontWeight, 10) || 400;
      var disabled = !!el.closest(':disabled, .abs');
      var target = disabled ? 30 : size >= 24 || (size >= 18 && wt >= 600) ? 45 : size >= 16 ? 60 : 75;
      var l1 = FI.lum(fg), l2 = FI.lum(bg), ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      res.push({ el: el, lc: lc, abs: a, target: target, ratio: ratio, wcagNeed: disabled ? null : (size >= 24 || (size >= 18.66 && wt >= 700) ? 3 : 4.5), size: size });
    });
    return res;
  }
  function renderLint() {
    var an = st.an, prim = 0, moded = 0, sem = 0, non = 0;
    var apcaParts = $$('.pg-stage', elStages).map(function (stage) {
      var th = stage.getAttribute('data-theme') || FI.theme();
      var res = apcaScan($('.pg-frame', stage));
      var below = res.filter(function (r) { return r.abs < r.target; }).sort(function (a, b) { return (a.abs - a.target) - (b.abs - b.target); });
      var wcagBelow = res.filter(function (r) { return r.wcagNeed && r.ratio < r.wcagNeed; });
      var minLc = res.reduce(function (m, r) { return Math.min(m, r.abs); }, 999);
      return { th: th, n: res.length, below: below, wcagBelow: wcagBelow, minLc: res.length ? minLc : null };
    });
    st.apca = apcaParts;
    an.tokens.forEach(function (t, n) { var l = layer(n)[0]; if (l === '1a') prim++; else if (l === '1c') moded++; else if (l === '1b') non++; else sem++; });
    var pf = function (ok, txt, warn) { return '<span class="pf ' + (ok ? 'pf--pass' : warn ? 'pf--large' : 'pf--fail') + '">' + ico(ok ? 'check' : warn ? 'warning' : 'cancel', 'ico--12') + txt + '</span>'; };
    var apcaHTML = '<span class="label-s">APCA</span>' + apcaParts.map(function (p) {
      if (!p.n) return '<span class="cap">' + p.th + ': no HTML text</span>';
      var ok = !p.below.length, w = p.below[0];
      var txt = p.th + ': ' + (ok ? p.n + ' text elements meet Lc targets' : p.below.length + ' below target — worst Lc ' + w.abs.toFixed(0) + ' / ' + w.target + ' on ' + describe(w.el));
      var wc = p.wcagBelow.length ? ' <span class="cap">· WCAG 2: ' + p.wcagBelow.length + ' under AA</span>' : ' <span class="cap">· WCAG 2 AA ✓</span>';
      return '<span class="pf ' + (ok ? 'pf--pass' : 'pf--fail') + ' pg-apca" data-th="' + p.th + '">' + ico(ok ? 'check' : 'cancel', 'ico--12') + esc(txt) + '</span>' + wc;
    }).join('<span class="tk-p">|</span>');
    $('#pgLint').innerHTML = apcaHTML + '<span style="flex-basis:100%;height:0"></span>' +
      '<span class="label-s">Token lint</span>' +
      pf(prim === 0, prim === 0 ? 'No primitives in component' : prim + ' primitive token' + (prim > 1 ? 's' : '') + ' used') +
      pf(an.hard.length === 0, an.hard.length === 0 ? 'No hard-coded colours' : an.hard.length + ' hard-coded colour' + (an.hard.length > 1 ? 's' : '')) +
      pf(moded === 0, moded === 0 ? 'No moded ramps in component' : moded + ' moded ramp' + (moded > 1 ? 's' : '') + ' in component (semantic only)') +
      '<span class="cap"><span class="mono">' + sem + '</span> semantic · <span class="mono">' + non + '</span> non-colour · <span class="mono">' + an.locals.size + '</span> component-local · <span class="mono">' + an.rules.length + '</span> CSS rules · <span class="mono">' + an.els.length + '</span> elements</span>';
    FI.hydrate($('#pgLint'));
    $('[data-n="tokens"]').textContent = an.tokens.size; $('[data-n="css"]').textContent = an.rules.length;
  }

  /* ==================================================================
     Code views
     ================================================================== */
  function seg(c, t, tok) { return [c, t, tok]; }
  function linesToHTML(lines) {
    return lines.map(function (l) {
      return l.map(function (s) { var t = esc(s[1]); if (!s[0]) return t; return '<span class="tk-' + s[0] + '"' + (s[2] ? ' data-token="' + s[2] + '" title="Show ' + s[2] + ' in Tokens"' : '') + '>' + t + '</span>'; }).join('');
    }).join('\n');
  }
  function linesToText(lines) { return lines.map(function (l) { return l.map(function (s) { return s[1]; }).join(''); }).join('\n'); }
  function strSegs(v, cls) {
    var out = [], last = 0, m; VAR_RE.lastIndex = 0;
    while ((m = VAR_RE.exec(v))) { if (m.index > last) out.push(seg(cls, v.slice(last, m.index))); out.push(seg(cls, 'var(')); out.push(seg('var', m[1], m[1])); last = m.index + m[0].length; }
    if (last < v.length) out.push(seg(cls, v.slice(last)));
    return out;
  }
  var VOID = { input: 1, br: 1, hr: 1, img: 1, meta: 1, link: 1 };
  var JSX_MAP = { 'class': 'className', 'for': 'htmlFor', tabindex: 'tabIndex', colspan: 'colSpan', rowspan: 'rowSpan', readonly: 'readOnly', checked: 'defaultChecked', value: 'defaultValue', inputmode: 'inputMode' };
  function camel(s) { return s.replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); }); }
  function attrList(el) {
    return Array.prototype.filter.call(el.attributes, function (a) { return !/^data-(done|g)$/.test(a.name); });
  }
  function trimVal(n, v) { return (/^(d|points)$/.test(n) && v.length > 60) ? v.slice(0, 56) + '…' : v; }
  function openSegs(el, jsx, selfClose) {
    var tag = el.localName, out = [seg('p', '<'), seg('tag', tag)];
    attrList(el).forEach(function (a) {
      var n = a.name, v = trimVal(n, a.value);
      out.push(seg('', ' '));
      if (!jsx) { out.push(seg('attr', n)); if (v !== '' || !/^(checked|disabled|hidden|open|selected)$/.test(n)) { out.push(seg('p', '="')); out = out.concat(strSegs(v, 'str')); out.push(seg('p', '"')); } return; }
      var jn = JSX_MAP[n] || (/^(aria|data)-/.test(n) ? n : n.indexOf('-') > -1 ? camel(n) : n);
      out.push(seg('attr', jn));
      if (v === '' && /^(checked|disabled|hidden|open|selected)$/.test(n)) return;
      if (n === 'style') {
        out.push(seg('p', '={{ '));
        splitTop(v, ';').forEach(function (d, i) {
          var k = d.slice(0, d.indexOf(':')).trim(), val = d.slice(d.indexOf(':') + 1).trim();
          if (i) out.push(seg('p', ', '));
          out.push(seg('attr', k.indexOf('--') === 0 ? '"' + k + '"' : camel(k))); out.push(seg('p', ': "')); out = out.concat(strSegs(val, 'str')); out.push(seg('p', '"'));
        });
        out.push(seg('p', ' }}')); return;
      }
      if (/^-?\d+(\.\d+)?$/.test(v) && el.namespaceURI === SVGNS) { out.push(seg('p', '={')); out.push(seg('num', v)); out.push(seg('p', '}')); return; }
      out.push(seg('p', '="')); out = out.concat(strSegs(v, 'str')); out.push(seg('p', '"'));
    });
    out.push(seg('p', selfClose ? ' />' : '>'));
    return out;
  }
  function closeSegs(tag) { return [seg('p', '</'), seg('tag', tag), seg('p', '>')]; }
  function fmt(node, depth, out, jsx) {
    var pad = seg('', '  '.repeat(depth));
    if (node.nodeType === 3) { var t = node.textContent.replace(/\s+/g, ' ').trim(); if (t) out.push([pad, seg('txt', jsx ? t.replace(/[{}]/g, function (c) { return "{'" + c + "'}"; }) : t)]); return; }
    if (node.nodeType !== 1) return;
    var el = node, tag = el.localName;
    if (el.classList.contains('ico')) {
      if (jsx) { var size = (el.className.match(/ico--(\d+)/) || [0, '16'])[1]; out.push([pad, seg('p', '<'), seg('tag', 'FloodIcon'), seg('', ' '), seg('attr', 'name'), seg('p', '="'), seg('str', el.dataset.i), seg('p', '" '), seg('attr', 'size'), seg('p', '={'), seg('num', size), seg('p', '} />')]); }
      else out.push([pad].concat(openSegs(el, false), closeSegs('i')));
      return;
    }
    var kids = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 1 || (n.nodeType === 3 && n.textContent.trim()); });
    var svg = el.namespaceURI === SVGNS;
    if (!kids.length) {
      if (jsx || svg) out.push([pad].concat(openSegs(el, jsx, true)));
      else if (VOID[tag]) out.push([pad].concat(openSegs(el, false)));
      else out.push([pad].concat(openSegs(el, false), closeSegs(tag)));
      return;
    }
    var onlyText = kids.every(function (n) { return n.nodeType === 3; });
    if (onlyText) {
      var txt = kids.map(function (n) { return n.textContent; }).join('').replace(/\s+/g, ' ').trim();
      if (txt.length <= 72) { out.push([pad].concat(openSegs(el, jsx), [seg('txt', jsx ? txt.replace(/[{}]/g, function (c) { return "{'" + c + "'}"; }) : txt)], closeSegs(tag))); return; }
    }
    out.push([pad].concat(openSegs(el, jsx)));
    var i = 0;
    while (i < kids.length) {
      var k = kids[i];
      if (k.nodeType === 1) {
        var sig = k.localName + '|' + (k.getAttribute('class') || ''), j = i;
        while (j + 1 < kids.length && kids[j + 1].nodeType === 1 && sig === kids[j + 1].localName + '|' + (kids[j + 1].getAttribute('class') || '')) j++;
        var n = j - i + 1;
        if (n > 6) {
          fmt(kids[i], depth + 1, out, jsx); fmt(kids[i + 1], depth + 1, out, jsx); fmt(kids[i + 2], depth + 1, out, jsx);
          var label = '… ' + (n - 4) + ' more <' + k.localName + (k.getAttribute('class') ? '.' + k.getAttribute('class').split(/\s+/)[0] : '') + '>';
          out.push([seg('', '  '.repeat(depth + 1)), seg('com', jsx ? '{/* ' + label + ' */}' : '<!-- ' + label + ' -->')]);
          fmt(kids[j], depth + 1, out, jsx); i = j + 1; continue;
        }
      }
      fmt(k, depth + 1, out, jsx); i++;
    }
    out.push([pad].concat(closeSegs(tag)));
  }
  function codeHTML(root) {
    var out = [[seg('com', '<!-- ' + st.spec.name + ' · seed ' + st.seed + ' · needs tokens.css + site/site.css' + (st.spec.id === 'results-grid' || st.spec.id === 'gauge-list' || st.spec.id === 'alert-list' || st.spec.id === 'run-status' ? ' + site/playground.css' : '') + ' -->')]];
    Array.prototype.forEach.call(root.childNodes, function (n) { fmt(n, 0, out, false); });
    return out;
  }
  function codeJSX(root) {
    var kids = Array.prototype.filter.call(root.childNodes, function (n) { return n.nodeType === 1; });
    var out = [
      [seg('kw', 'import'), seg('', ' { '), seg('txt', 'FloodIcon'), seg('', ' } '), seg('kw', 'from'), seg('', ' '), seg('str', "'flood-icons-fi/react'"), seg('', ';')],
      [seg('kw', 'import'), seg('', ' '), seg('str', "'./tokens.css'"), seg('', ';  '), seg('com', '// flood-intelligence-design/assets/tokens.css')],
      [],
      [seg('com', '// Snapshot of seed ' + st.seed + '. Replace literals with props; keep the class names and tokens.')],
      [seg('kw', 'export function'), seg('', ' '), seg('tag', st.spec.jsx), seg('', '() {')],
      [seg('', '  '), seg('kw', 'return'), seg('', ' (')]
    ];
    var depth = 2;
    if (kids.length > 1) { out.push([seg('', '    '), seg('p', '<>')]); depth = 3; }
    kids.forEach(function (n) { fmt(n, depth, out, true); });
    if (kids.length > 1) out.push([seg('', '    '), seg('p', '</>')]);
    out.push([seg('', '  );')], [seg('', '}')]);
    return out;
  }
  function codeCSS(rules) {
    var out = [[seg('com', '/* ' + rules.length + ' rule' + (rules.length === 1 ? '' : 's') + ' matched' + (st.pinned ? ' for ' + describe(st.pinned) : ' by this component') + '. Values reference tokens only. */')], []];
    var lastSrc = null, lastMedia = null;
    rules.forEach(function (R) {
      if (R.src !== lastSrc) { if (lastMedia) { out.push([seg('p', '}')]); lastMedia = null; } out.push([seg('com', '/* ' + R.src + ' */')]); lastSrc = R.src; }
      if (R.media !== lastMedia) { if (lastMedia) out.push([seg('p', '}')]); if (R.media) out.push([seg('at', '@media ' + R.media), seg('p', ' {')]); lastMedia = R.media; }
      var ind = R.media ? '  ' : '';
      var sels = splitTop(R.sel, ',');
      sels.forEach(function (s, i) { out.push([seg('', ind), seg('sel', s), seg('p', i < sels.length - 1 ? ',' : ' {')]); });
      splitTop(R.body, ';').forEach(function (d) {
        var k = d.indexOf(':'); var prop = d.slice(0, k).trim(), val = d.slice(k + 1).trim();
        out.push([seg('', ind + '  '), seg('prop', prop), seg('p', ': ')].concat(strSegs(val, 'val'), [seg('p', ';')]));
      });
      out.push([seg('', ind), seg('p', '}')]);
    });
    if (lastMedia) out.push([seg('p', '}')]);
    return out;
  }
  function codeJSON(v) {
    var out = [];
    function prim(x) { return seg(typeof x === 'string' ? 'str' : 'num', JSON.stringify(x)); }
    function inlineArr(a) {
      var shown = a.slice(0, 12).map(function (x) { return Array.isArray(x) ? '[' + x.map(function (y) { return JSON.stringify(y); }).join(', ') + ']' : JSON.stringify(x); });
      var segs = [seg('p', '[')];
      shown.forEach(function (s, i) { if (i) segs.push(seg('p', ', ')); segs.push(seg('num', s)); });
      if (a.length > 12) segs.push(seg('com', ', … +' + (a.length - 12)));
      segs.push(seg('p', ']')); return segs;
    }
    function walk(x, depth, pre, comma) {
      var pad = seg('', '  '.repeat(depth)), tail = comma ? [seg('p', ',')] : [];
      if (x === null || typeof x !== 'object') { out.push([pad].concat(pre, [prim(x)], tail)); return; }
      if (Array.isArray(x)) {
        var flat = x.every(function (y) { return y === null || typeof y !== 'object' || (Array.isArray(y) && y.every(function (z) { return z === null || typeof z !== 'object'; })); });
        if (flat) { out.push([pad].concat(pre, inlineArr(x), tail)); return; }
        out.push([pad].concat(pre, [seg('p', '[')]));
        var lim = Math.min(x.length, 20);
        for (var i = 0; i < lim; i++) walk(x[i], depth + 1, [], i < x.length - 1);
        if (x.length > lim) out.push([seg('', '  '.repeat(depth + 1)), seg('com', '… +' + (x.length - lim) + ' more')]);
        out.push([pad, seg('p', ']')].concat(tail)); return;
      }
      var keys = Object.keys(x);
      out.push([pad].concat(pre, [seg('p', '{')]));
      keys.forEach(function (k, i) { walk(x[k], depth + 1, [seg('attr', JSON.stringify(k)), seg('p', ': ')], i < keys.length - 1); });
      out.push([pad, seg('p', '}')].concat(tail));
    }
    walk(v, 0, [], false);
    return out;
  }

  /* ==================================================================
     Tokens view
     ================================================================== */
  function tokenRows() {
    var an = st.an, names;
    if (st.pinned) {
      var set = new Set(); matchRules(st.pinned).forEach(function (R) { R.vars.forEach(function (n) { set.add(n); }); }); attrVars(st.pinned).forEach(function (n) { set.add(n); });
      names = Array.from(set).filter(function (n) { return !an.locals.has(n) && (Object.keys(FI.decl.dark).length === 0 || n in FI.decl.dark); });
    } else names = Array.from(an.tokens.keys());
    var order = { '1a': 0, '2': 1, '1c': 2, '1b': 3 };
    names.sort(function (a, b) { return order[layer(a)[0]] - order[layer(b)[0]] || a.localeCompare(b); });
    return names;
  }
  function renderTokens() {
    var names = tokenRows(), an = st.an, th = FI.theme();
    if (!names.length) { elPanel.innerHTML = '<p class="prose prose--s" style="padding:16px">No tokens referenced' + (st.pinned ? ' by this element\'s own rules (it may inherit from its parent).' : '.') + '</p>'; return; }
    var rows = names.map(function (n) {
      var L = layer(n), dv = valueIn(n, 'dark'), lv = valueIn(n, 'light'), col = isColour(dv) || isColour(lv);
      var cell = function (v, t) { return '<td class="mono pg-val">' + (col ? '<span class="pg-chip" data-theme="' + t + '"><span style="background:var(' + n + ')"></span></span>' : '') + esc(col ? FI.norm(v) : v) + '</td>'; };
      var cd = chain(n, 'dark'), cl = chain(n, 'light');
      var fmtChain = function (c) { return c.seq.slice(1).map(function (x) { return '<span class="tk-var" data-token="' + x + '">' + x + '</span>'; }).join(' → ') + (c.literal && c.seq.length > 1 ? ' → ' : '') + (c.literal && !/^var\(/.test(c.literal) ? esc(c.literal.length > 40 ? c.literal.slice(0, 38) + '…' : c.literal) : ''); };
      var same = cd.seq.join() === cl.seq.join() && cd.literal === cl.literal;
      var chainHTML = !Object.keys(FI.decl.dark).length ? '<span class="cap">(serve over http to see alias chains)</span>'
        : same ? fmtChain(cd) : '<div><span class="cap">dark</span> ' + fmtChain(cd) + '</div><div><span class="cap">light</span> ' + fmtChain(cl) + '</div>';
      var t = an.tokens.get(n), uses = t ? t.els.size : 0;
      return '<tr id="pgtok' + n + '" data-token="' + n + '"><td class="mono">' + n + '</td><td><span class="badge badge--' + L[2] + '">' + L[0] + ' ' + L[1] + '</span></td>' + cell(dv, 'dark') + cell(lv, 'light') + '<td class="pg-chain">' + chainHTML + '</td><td class="num">' + uses + '</td></tr>';
    }).join('');
    var hard = an.hard.length ? '<div class="note note--error" style="margin:12px">' + ico('run-failed') + '<div class="note__body"><div class="note__title">Hard-coded colours</div><div class="note__text">' + an.hard.map(function (h) { return '<code>' + esc(h.where) + '</code> ' + esc(h.values.join(', ')); }).join('<br>') + '</div></div></div>' : '';
    var locals = an.locals.size ? '<p class="cap" style="padding:8px 12px">Component-local variables (set from tokens inside rules): ' + Array.from(an.locals).map(function (x) { return '<code>' + x + '</code>'; }).join(' ') + '</p>' : '';
    elPanel.innerHTML = hard + '<table class="tbl pg-tok"><thead><tr><th>Token</th><th>Layer</th><th>Dark</th><th>Light</th><th>Resolves to</th><th class="num" title="Elements in the stage that reference it">Uses</th></tr></thead><tbody>' + rows + '</tbody></table>' + locals +
      '<p class="cap" style="padding:0 12px 12px">Hover a row to outline every element that uses the token. Click to copy <code>var(--…)</code>.</p>';
    FI.hydrate(elPanel);
  }

  /* ==================================================================
     Inspector tabs
     ================================================================== */
  var lastLines = null;
  function renderTab() {
    $$('#pgTabs button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === st.tab)); });
    $('#pgFilter').hidden = !st.pinned; if (st.pinned) $('#pgPinned').textContent = describe(st.pinned);
    var root = $('.pg-frame', elStages);
    lastLines = null;
    if (st.tab === 'tokens') { renderTokens(); return; }
    if (st.tab === 'html') lastLines = codeHTML(st.pinned || root);
    if (st.tab === 'react') lastLines = codeJSX(st.pinned ? { childNodes: [st.pinned] } : root);
    if (st.tab === 'css') lastLines = codeCSS(st.pinned ? matchRules(st.pinned).slice().sort(function (a, b) { return a.idx - b.idx; }) : st.an.rules);
    if (st.tab === 'data') lastLines = codeJSON(st.data);
    if (st.pinned && st.tab === 'html') lastLines = [[seg('com', '<!-- pinned: ' + describe(st.pinned) + ' -->')]].concat(lastLines.slice(1));
    elPanel.innerHTML = '<pre class="pg-code"><code>' + linesToHTML(lastLines) + '</code></pre>';
  }
  $('#pgTabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; st.tab = b.dataset.tab; renderTab(); syncURL(); });
  $('#pgUnpin').addEventListener('click', function () { st.pinned = null; clearOv(); renderTab(); });
  $('#pgCopy').addEventListener('click', function () {
    if (st.tab === 'data') { FI.copy(JSON.stringify(st.data, null, 2)); return; }
    if (st.tab === 'tokens') { FI.copy(tokenRows().map(function (n) { return n + ': ' + valueIn(n, 'dark') + ' / ' + valueIn(n, 'light'); }).join('\n')); return; }
    if (lastLines) FI.copy(linesToText(lastLines));
  });
  // Clicking a token in code jumps to it in the Tokens tab.
  elPanel.addEventListener('click', function (e) {
    var v = e.target.closest('.tk-var[data-token]');
    if (v) { var n = v.dataset.token; st.tab = 'tokens'; renderTab(); var row = document.getElementById('pgtok' + n); if (row) { row.scrollIntoView({ block: 'center' }); row.classList.add('is-flash'); setTimeout(function () { row.classList.remove('is-flash'); }, 1200); } return; }
    var tr = e.target.closest('.pg-tok tbody tr'); if (tr) FI.copy('var(' + tr.dataset.token + ')');
  });
  elPanel.addEventListener('mouseover', function (e) {
    var tr = e.target.closest('.pg-tok tbody tr'); if (!tr) return;
    var t = st.an.tokens.get(tr.dataset.token); if (!t) { clearOv(); return; }
    showBoxes(Array.from(t.els).filter(function (el) { return !el.closest('.ico') || el.classList.contains('ico'); }).slice(0, 200), null);
  });
  elPanel.addEventListener('mouseleave', clearOv);
  // Hover an APCA result to outline the text that misses its Lc target.
  $('#pgLint').addEventListener('mouseover', function (e) {
    var b = e.target.closest('.pg-apca'); if (!b || !st.apca) return;
    var p = st.apca.filter(function (x) { return x.th === b.dataset.th; })[0];
    if (p && p.below.length) showBoxes(p.below.map(function (r) { return r.el; }), 'Lc ' + p.below[0].abs.toFixed(0) + ' < ' + p.below[0].target);
  });
  $('#pgLint').addEventListener('mouseleave', clearOv);

  /* ==================================================================
     Overlay + inspect
     ================================================================== */
  function clearOv() { var o = $('#pgOv'); if (o) o.innerHTML = ''; }
  function showBoxes(els, label) {
    var ov = $('#pgOv'); if (!ov) return;
    var cr = elStages.getBoundingClientRect();
    ov.innerHTML = els.map(function (el, i) {
      var r = el.getBoundingClientRect(); if (!r.width && !r.height) return '';
      return '<div class="pg-box" style="left:' + (r.left - cr.left + elStages.scrollLeft) + 'px;top:' + (r.top - cr.top + elStages.scrollTop) + 'px;width:' + r.width + 'px;height:' + r.height + 'px">' + (label && i === 0 ? '<span class="pg-box__tag">' + esc(label) + '</span>' : '') + '</div>';
    }).join('');
  }
  function inspectTarget(e) {
    var el = e.target; if (!el.closest || !el.closest('.pg-frame')) return null;
    if (el.classList && el.classList.contains('pg-frame')) return null;
    return el.closest('.ico') || el;
  }
  elStages.addEventListener('mousemove', function (e) {
    if (!st.inspect) return;
    var el = inspectTarget(e); if (!el) { clearOv(); return; }
    var n = new Set(); matchRules(el).forEach(function (R) { R.vars.forEach(function (x) { n.add(x); }); }); attrVars(el).forEach(function (x) { n.add(x); });
    showBoxes([el], describe(el) + ' · ' + n.size + ' tokens');
  });
  elStages.addEventListener('mouseleave', function () { if (st.inspect) clearOv(); });
  elStages.addEventListener('click', function (e) {
    if (!st.inspect) return;
    e.preventDefault(); e.stopPropagation();
    var el = inspectTarget(e); if (!el) return;
    st.pinned = el; if (st.tab === 'data') st.tab = 'tokens';
    renderTab();
  }, true);

  /* ==================================================================
     Wire chrome
     ================================================================== */
  $$('.pg-item', host).forEach(function (b) { b.addEventListener('click', function () { selectSpec(SPECS.filter(function (s) { return s.id === b.dataset.id; })[0]); }); });
  $('#pgSeed').addEventListener('change', function (e) { var v = parseInt(e.target.value, 10); if (!isNaN(v)) { st.seed = Math.abs(v); render(); } });
  $('#pgRoll').addEventListener('click', function () { st.seed = Math.floor(Math.random() * 99999); render(); });
  $('#pgFrame').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { st.frame = b.dataset.v; render(); } });
  $('#pgTheme').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { st.theme = b.dataset.v; render(); } });
  $('#pgInspect').addEventListener('click', function () { st.inspect = !st.inspect; if (!st.inspect) clearOv(); setSegs(); });
  $('#pgLink').addEventListener('click', function () { FI.copy(location.origin + linkURL(true)); });
  ['click', 'input', 'change', 'keydown'].forEach(function (ev) { host.addEventListener(ev, function () { st.touched = true; }, true); });
  host.addEventListener('keydown', function (e) {
    if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { st.seed = Math.floor(Math.random() * 99999); render(); }
    if (e.key === 'Escape' && st.pinned) { st.pinned = null; clearOv(); renderTab(); }
  });

  // Re-render tokens and labels when the page theme changes or tokens.css finishes parsing.
  FI.onTheme(function () { if (!st.an) return; matchCache.clear(); st.an = analyse($('.pg-frame', elStages)); renderLint(); renderTab(); $$('.pg-stage__label', elStages).forEach(function (l) { if (/^Page/.test(l.textContent)) l.textContent = l.textContent.replace(/^Page theme · \w+/, 'Page theme · ' + FI.theme()); }); });

  var fromURL = readURL();
  st.touched = fromURL;
  selectSpec(st.spec, fromURL);
  // Scroll to the playground only when the link is a playground link without another #section.
  if (fromURL && (!location.hash || location.hash === '#playground')) setTimeout(function () { var s = document.getElementById('playground'); if (s) s.scrollIntoView(); }, 50);
})();
