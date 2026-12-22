(function () {
  'use strict';

  var KEY = 'ros:v1', PREFS = 'ros:prefs', LIVEKEY = 'ros:live';
  var CUES = [['mic', 'Mic'], ['slides', 'Slides'], ['video', 'Video'], ['light', 'Lighting'], ['audio', 'Audio']];
  var FIELDS = ['title', 'dur', 'fixed', 'who', 'loc', 'owner', 'mic', 'slides', 'video', 'light', 'audio', 'notes'];
  var VIEWS = {
    full: ['n', 'time', 'dur', 'title', 'who', 'loc', 'mic', 'slides', 'video', 'light', 'audio', 'notes', 'owner'],
    av: ['n', 'time', 'dur', 'title', 'loc', 'mic', 'slides', 'video', 'light', 'audio', 'owner'],
    presenter: ['n', 'time', 'dur', 'title', 'who', 'loc', 'notes'],
    simple: ['n', 'time', 'dur', 'title', 'who', 'owner']
  };
  var COLNAMES = { n: '#', time: 'Time', dur: 'Dur', title: 'Segment', who: 'On stage', loc: 'Location', mic: 'Mic', slides: 'Slides',
    video: 'Video', light: 'Lighting', audio: 'Audio', notes: 'Notes', owner: 'Owner' };

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  // ---------- time helpers ----------
  function toSec(hhmm) {
    if (!hhmm) return null;
    var m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(hhmm).trim());
    if (!m) return null;
    return (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0));
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clock(sec) {
    sec = ((Math.round(sec) % 86400) + 86400) % 86400;
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    var tail = s ? ':' + pad(s) : '';
    if (prefs.h12) {
      var ap = h < 12 ? 'am' : 'pm', hh = h % 12 || 12;
      return hh + ':' + pad(m) + tail + ap;
    }
    return pad(h) + ':' + pad(m) + tail;
  }
  // Duration in, seconds out. "5" = 5 min, "2:30" = 2m30s, "1:05:00" = h:m:s, "1h", "90s"
  function parseDur(v) {
    v = String(v == null ? '' : v).trim().toLowerCase().replace(',', '.');
    if (!v) return 0;
    var m;
    if ((m = /^(\d+):(\d{1,2}):(\d{1,2})$/.exec(v))) return +m[1] * 3600 + +m[2] * 60 + +m[3];
    if ((m = /^(\d+):(\d{1,2})$/.exec(v))) return +m[1] * 60 + +m[2];
    if ((m = /^(\d*\.?\d+)\s*h(?:rs?|ours?)?$/.exec(v))) return Math.round(+m[1] * 3600);
    if ((m = /^(\d*\.?\d+)\s*s(?:ec)?$/.exec(v))) return Math.round(+m[1]);
    if ((m = /^(\d*\.?\d+)\s*m?(?:in)?$/.exec(v))) return Math.round(+m[1] * 60);
    return null;
  }
  function durText(sec) {
    sec = Math.max(0, Math.round(sec));
    if (sec % 60) return Math.floor(sec / 60) + ':' + pad(sec % 60);
    return String(sec / 60);
  }
  function span(sec, long) {
    sec = Math.round(Math.abs(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    if (long) {
      var out = [];
      if (h) out.push(h + ' h');
      if (m || (!h && !s)) out.push(m + ' min');
      if (s) out.push(s + ' s');
      return out.join(' ');
    }
    return (h ? h + ':' + pad(m) : m) + ':' + pad(s);
  }

  // ---------- state ----------
  var uid = 0;
  function nid() { uid++; return 'r' + Date.now().toString(36) + uid; }
  function blankRow(type) {
    return { id: nid(), type: type || 'seg', title: type === 'buf' ? 'Buffer' : '', dur: type === 'buf' ? 300 : 600, fixed: '',
      who: '', loc: '', mic: '', slides: '', video: '', light: '', audio: '', notes: '', owner: '' };
  }
  function clean(s) {
    var e = (s && s.event) || {};
    var ev = {};
    ['name', 'date', 'venue', 'call', 'doors', 'start', 'end', 'contacts'].forEach(function (k) { ev[k] = typeof e[k] === 'string' ? e[k].slice(0, 2000) : ''; });
    if (!toSec(ev.start)) ev.start = '09:00';
    var rows = Array.isArray(s && s.rows) ? s.rows.slice(0, 500) : [];
    rows = rows.map(function (r) {
      var o = blankRow(r && r.type === 'buf' ? 'buf' : 'seg');
      FIELDS.forEach(function (k) { if (r && typeof r[k] === 'string') o[k] = r[k].slice(0, 2000); });
      var d = r && (typeof r.dur === 'number' ? r.dur : parseDur(r.dur));
      o.dur = d != null && isFinite(d) ? Math.max(0, Math.min(86400, Math.round(d))) : 0;
      if (!toSec(o.fixed) && o.fixed !== '00:00') o.fixed = '';
      return o;
    });
    return { v: 1, event: ev, rows: rows };
  }
  function fromTemplate(key) {
    var t = window.ROS_TEMPLATES[key];
    return clean(JSON.parse(JSON.stringify(t)));
  }

  var state, prefs = { h12: false, compact: false, view: 'full', who: '' };
  try { Object.assign(prefs, JSON.parse(store(PREFS) || '{}')); } catch (e) {}
  if (store(PREFS) == null) {
    try { prefs.h12 = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12 === true; } catch (e) {}
  }
  try { var saved = store(KEY); state = saved ? clean(JSON.parse(saved)) : null; } catch (e) { state = null; }
  if (!state) state = fromTemplate('conference');

  var saveT;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      store(KEY, JSON.stringify(state));
      var s = $('#saved'); if (s) { s.textContent = 'Saved in this browser'; }
    }, 250);
  }
  function savePrefs() { store(PREFS, JSON.stringify(prefs)); }

  var undoStack = [];
  function snap() { undoStack.push(JSON.stringify(state)); if (undoStack.length > 60) undoStack.shift(); $('#undo').disabled = false; }
  function undo() {
    if (!undoStack.length) return;
    state = clean(JSON.parse(undoStack.pop()));
    $('#undo').disabled = !undoStack.length;
    renderAll(); save(); toast('Undone');
  }

  // ---------- schedule ----------
  function computed() {
    var base = toSec(state.event.start) || 0, t = base, out = [];
    state.rows.forEach(function (r) {
      var start = t, gap = 0, f = toSec(r.fixed);
      if (r.fixed && f != null) {
        while (f < base - 6 * 3600) f += 86400;
        gap = f - t; start = f;
      }
      var end = start + r.dur;
      out.push({ start: start, end: end, gap: gap, anchored: !!r.fixed });
      t = end;
    });
    var hard = toSec(state.event.end);
    if (hard != null) { while (hard <= base) hard += 86400; }
    return { base: base, end: t, total: t - base, hard: hard, rows: out };
  }

  // ---------- editor rendering ----------
  var ICON = {
    grip: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="5" cy="3" r="1.4"/><circle cx="11" cy="3" r="1.4"/><circle cx="5" cy="8" r="1.4"/><circle cx="11" cy="8" r="1.4"/><circle cx="5" cy="13" r="1.4"/><circle cx="11" cy="13" r="1.4"/></svg>',
    plus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
    dup: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="1.5" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M11 3H3.5A1.5 1.5 0 0 0 2 4.5V11" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
    buf: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2h8M4 14h8M5 2c0 4 6 4 6 6s-6 2-6 6M11 2c0 4-6 4-6 6s6 2 6 6" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
    del: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2" fill="none"/></svg>'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function field(r, k, label, cls, kind) {
    var id = r.id + '-' + k;
    var val = k === 'dur' ? durText(r.dur) : r[k];
    var input;
    if (kind === 'area') input = '<textarea id="' + id + '" data-k="' + k + '" rows="1">' + esc(val) + '</textarea>';
    else if (kind === 'time') input = '<input id="' + id + '" data-k="' + k + '" type="time" value="' + esc(val) + '">';
    else if (kind === 'dur') input = '<input id="' + id + '" data-k="dur" inputmode="decimal" autocomplete="off" value="' + esc(val) + '" aria-describedby="durhelp">';
    else input = '<input id="' + id + '" data-k="' + k + '" autocomplete="off" value="' + esc(val) + '">';
    return '<div class="f ' + cls + '"><label class="lbl" for="' + id + '">' + label + '</label>' + input + '</div>';
  }

  function rowHTML(r, i) {
    var buf = r.type === 'buf';
    var h = '<li class="row' + (buf ? ' buf' : '') + '" data-id="' + r.id + '">';
    h += '<div class="r-main">';
    h += '<button type="button" class="handle" aria-label="Move row ' + (i + 1) + '. Drag, or use the up and down arrow keys" title="Drag to reorder (or focus and press arrow keys)">' + ICON.grip + '</button>';
    h += '<span class="r-num" aria-hidden="true">' + (i + 1) + '</span>';
    h += '<div class="r-time" aria-live="off"><span class="t-start"></span><span class="t-end"></span><span class="t-flag"></span></div>';
    h += field(r, 'title', buf ? 'Buffer' : 'Segment', 'f-title');
    h += field(r, 'dur', 'Min', 'f-dur', 'dur');
    h += field(r, 'fixed', 'Fixed start', 'f-fixed', 'time');
    if (!buf) {
      h += field(r, 'who', 'On stage / presenter', 'f-who');
      h += field(r, 'loc', 'Location', 'f-loc');
      h += field(r, 'owner', 'Owner', 'f-owner');
    }
    h += '<div class="r-actions">' +
      '<button type="button" class="ib" data-act="insert" title="Insert segment below" aria-label="Insert segment below row ' + (i + 1) + '">' + ICON.plus + '</button>' +
      '<button type="button" class="ib" data-act="buffer" title="Insert buffer below" aria-label="Insert buffer below row ' + (i + 1) + '">' + ICON.buf + '</button>' +
      '<button type="button" class="ib" data-act="dup" title="Duplicate" aria-label="Duplicate row ' + (i + 1) + '">' + ICON.dup + '</button>' +
      '<button type="button" class="ib del" data-act="del" title="Delete" aria-label="Delete row ' + (i + 1) + '">' + ICON.del + '</button>' +
      '</div></div>';
    if (!buf) {
      h += '<div class="r-cues">';
      CUES.forEach(function (c) { h += field(r, c[0], c[1], 'f-cue f-' + c[0]); });
      h += field(r, 'notes', 'Notes', 'f-notes', 'area');
      h += '</div>';
    } else {
      h += '<div class="r-cues">' + field(r, 'notes', 'Notes', 'f-notes', 'area') + '</div>';
    }
    return h + '</li>';
  }

  var list = $('#rows');
  function renderRows() {
    list.innerHTML = state.rows.map(rowHTML).join('');
    $('#empty').hidden = state.rows.length > 0;
    $$('textarea', list).forEach(autosize);
    updateTimes();
  }

  function updateTimes() {
    var c = computed();
    $$('.row', list).forEach(function (li, i) {
      var x = c.rows[i]; if (!x) return;
      $('.t-start', li).textContent = clock(x.start);
      $('.t-end', li).textContent = '–' + clock(x.end);
      var flag = $('.t-flag', li), msg = '', cls = '';
      if (x.anchored && x.gap > 0) { msg = span(x.gap, true) + ' gap before'; cls = 'gap'; }
      else if (x.anchored && x.gap < 0) { msg = 'overlaps by ' + span(-x.gap, true); cls = 'bad'; }
      if (c.hard != null && x.end > c.hard) { msg = (msg ? msg + ' · ' : '') + 'past hard out'; cls = 'bad'; }
      flag.textContent = msg; flag.className = 't-flag ' + cls;
      li.classList.toggle('over', c.hard != null && x.end > c.hard);
      li.classList.toggle('anch', x.anchored);
    });
    var st = $('#status');
    var parts = ['<span><b>Start</b> ' + clock(c.base) + '</span>', '<span><b>Ends</b> ' + clock(c.end) + '</span>',
      '<span><b>Runtime</b> ' + span(c.total, true) + '</span>', '<span><b>Rows</b> ' + state.rows.length + '</span>'];
    var cls = 'ok';
    if (c.hard != null) {
      var diff = c.hard - c.end;
      parts.push('<span><b>Hard out</b> ' + clock(c.hard) + '</span>');
      if (diff >= 0) parts.push('<span class="pill ok">' + span(diff, true) + ' to spare</span>');
      else { parts.push('<span class="pill bad">Over by ' + span(-diff, true) + '</span>'); cls = 'bad'; }
    }
    var overlaps = c.rows.filter(function (x) { return x.anchored && x.gap < 0; }).length;
    if (overlaps) parts.push('<span class="pill warn">' + overlaps + ' fixed time' + (overlaps > 1 ? 's' : '') + ' overlapping</span>');
    st.innerHTML = parts.join('');
    st.className = 'status ' + cls;
    renderSheet();
  }

  function autosize(t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 2, 220) + 'px'; }

  function idx(li) { return state.rows.findIndex(function (r) { return r.id === li.dataset.id; }); }

  list.addEventListener('input', function (e) {
    var el = e.target, k = el.dataset.k; if (!k) return;
    var li = el.closest('.row'), r = state.rows[idx(li)]; if (!r) return;
    if (k === 'dur') {
      var d = parseDur(el.value);
      el.classList.toggle('invalid', d == null);
      el.setAttribute('aria-invalid', d == null ? 'true' : 'false');
      if (d == null) return;
      r.dur = Math.min(d, 86400);
    } else r[k] = el.value;
    if (el.tagName === 'TEXTAREA') autosize(el);
    if (k === 'dur' || k === 'fixed') updateTimes(); else renderSheet();
    save();
  });
  list.addEventListener('change', function (e) {
    var el = e.target;
    if (el.dataset.k === 'dur') { var r = state.rows[idx(el.closest('.row'))]; if (r && parseDur(el.value) != null) el.value = durText(r.dur); }
  });

  list.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var li = b.closest('.row'), i = idx(li), act = b.dataset.act;
    snap();
    if (act === 'del') {
      var gone = state.rows.splice(i, 1)[0];
      renderRows(); save();
      toast('Deleted “' + (gone.title || 'row') + '”', true);
      var next = $$('.row', list)[Math.min(i, state.rows.length - 1)];
      if (next) $('[data-k="title"]', next).focus(); else $('#addSeg').focus();
      return;
    }
    var nr;
    if (act === 'dup') { nr = JSON.parse(JSON.stringify(state.rows[i])); nr.id = nid(); nr.fixed = ''; }
    else nr = blankRow(act === 'buffer' ? 'buf' : 'seg');
    state.rows.splice(i + 1, 0, nr);
    renderRows(); save();
    $('[data-k="title"]', $$('.row', list)[i + 1]).focus();
  });

  function addRow(type) {
    snap();
    state.rows.push(blankRow(type));
    renderRows(); save();
    var last = $$('.row', list).pop(); $('[data-k="title"]', last).focus();
  }
  $('#addSeg').addEventListener('click', function () { addRow('seg'); });
  $('#addBuf').addEventListener('click', function () { addRow('buf'); });

  // ---------- reorder: pointer drag + keyboard ----------
  function move(from, to) {
    if (to < 0 || to >= state.rows.length || from === to) return false;
    var r = state.rows.splice(from, 1)[0];
    state.rows.splice(to, 0, r);
    return true;
  }
  list.addEventListener('keydown', function (e) {
    var h = e.target.closest('.handle'); if (!h) return;
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    var i = idx(h.closest('.row')), to = i + (e.key === 'ArrowUp' ? -1 : 1);
    snap();
    if (move(i, to)) {
      renderRows(); save();
      $('.handle', $$('.row', list)[to]).focus();
      announce('Moved to position ' + (to + 1) + ' of ' + state.rows.length);
    } else undoStack.pop();
  });

  var drag = null;
  list.addEventListener('pointerdown', function (e) {
    var h = e.target.closest('.handle'); if (!h || e.button > 0) return;
    e.preventDefault();
    var li = h.closest('.row');
    var rects = $$('.row', list).map(function (x) { var b = x.getBoundingClientRect(); return { top: b.top, mid: b.top + b.height / 2, bottom: b.bottom }; });
    drag = { li: li, from: idx(li), y0: e.clientY, rects: rects, to: idx(li), id: e.pointerId, h: h, moved: false };
    try { h.setPointerCapture(e.pointerId); } catch (err) {}
    li.classList.add('dragging');
  });
  list.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dy = e.clientY - drag.y0;
    if (Math.abs(dy) > 3) drag.moved = true;
    drag.li.style.transform = 'translateY(' + dy + 'px)';
    var y = e.clientY, to = 0;
    drag.rects.forEach(function (r, i) { if (i !== drag.from && r.mid < y) to++; });
    drag.to = to;
    var line = $('#dropline'), lr = list.getBoundingClientRect();
    var ref = to > drag.from ? drag.rects[to].bottom : drag.rects[to].top;
    line.style.top = (ref - lr.top - 2) + 'px';
    line.hidden = to === drag.from;
    autoScroll(e.clientY);
  });
  function endDrag() {
    if (!drag) return;
    var d = drag; drag = null;
    d.li.classList.remove('dragging'); d.li.style.transform = '';
    $('#dropline').hidden = true;
    if (d.moved && d.to !== d.from) {
      snap(); move(d.from, d.to); renderRows(); save();
      announce('Moved to position ' + (d.to + 1));
    }
  }
  list.addEventListener('pointerup', endDrag);
  list.addEventListener('pointercancel', endDrag);
  function autoScroll(y) {
    var edge = 60;
    if (y < edge) window.scrollBy(0, -12); else if (y > window.innerHeight - edge) window.scrollBy(0, 12);
  }

  // ---------- event header ----------
  function renderEvent() {
    $$('[data-ev]').forEach(function (el) { el.value = state.event[el.dataset.ev] || ''; });
  }
  $('#event').addEventListener('input', function (e) {
    var k = e.target.dataset.ev; if (!k) return;
    state.event[k] = e.target.value;
    if (k === 'start' && !toSec(e.target.value)) return;
    updateTimes(); save();
  });

  // ---------- prefs ----------
  $('#h12').checked = !!prefs.h12;
  $('#compact').checked = !!prefs.compact;
  document.body.classList.toggle('compact', !!prefs.compact);
  $('#h12').addEventListener('change', function () { prefs.h12 = this.checked; savePrefs(); updateTimes(); });
  $('#compact').addEventListener('change', function () { prefs.compact = this.checked; savePrefs(); document.body.classList.toggle('compact', this.checked); });

  // ---------- templates ----------
  var tsel = $('#template');
  Object.keys(window.ROS_TEMPLATES).forEach(function (k) {
    var o = document.createElement('option'); o.value = k; o.textContent = window.ROS_TEMPLATES[k].label; tsel.appendChild(o);
  });
  $('#loadTemplate').addEventListener('click', function () {
    var k = tsel.value; if (!k) { tsel.focus(); return; }
    snap();
    if (k === 'blank') state = clean({ event: { start: '09:00' }, rows: [blankRow('seg')] });
    else state = fromTemplate(k);
    renderAll(); save();
    toast('Loaded ' + (k === 'blank' ? 'a blank sheet' : window.ROS_TEMPLATES[k].label), true);
  });

  // ---------- sheet (print + role views) ----------
  function cellVal(r, x, k, i) {
    if (k === 'n') return String(i + 1);
    if (k === 'time') return clock(x.start) + '–' + clock(x.end);
    if (k === 'dur') return durText(r.dur);
    return r[k] || '';
  }
  function whoMatch(r, name) {
    if (!name) return true;
    return (r.who || '').toLowerCase().indexOf(name.toLowerCase()) > -1;
  }
  function presenters() {
    var set = {};
    state.rows.forEach(function (r) {
      (r.who || '').split(/,|\+|&|\/|\band\b/i).forEach(function (p) {
        p = p.trim(); var k = p.toLowerCase();
        if (p && p.length < 60 && k !== 'everyone' && !set[k]) set[k] = p;
      });
    });
    return Object.keys(set).map(function (k) { return set[k]; }).sort(function (a, b) { return a.localeCompare(b); });
  }
  function renderSheet() {
    var view = VIEWS[prefs.view] ? prefs.view : 'full';
    $('#view').value = view;
    var wsel = $('#whoFilter'), names = presenters();
    var curr = prefs.who && names.indexOf(prefs.who) > -1 ? prefs.who : '';
    wsel.innerHTML = '<option value="">All presenters</option>' + names.map(function (n) { return '<option' + (n === curr ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('');
    $('#whoWrap').hidden = view !== 'presenter';
    var who = view === 'presenter' ? curr : '';
    var cols = VIEWS[view], c = computed(), ev = state.event;

    var head = '<div class="sh-head"><div><p class="sh-kicker">Run of show' + (view !== 'full' ? ' · ' + esc($('#view').selectedOptions[0].textContent) : '') + (who ? ' · ' + esc(who) : '') + '</p>' +
      '<h3 class="sh-title">' + esc(ev.name || 'Untitled event') + '</h3>' +
      '<p class="sh-meta">' + [ev.date ? niceDate(ev.date) : '', ev.venue].filter(Boolean).map(esc).join(' · ') + '</p>' +
      '<p class="sh-meta">' + [['Call', ev.call], ['Doors', ev.doors], ['Show', ev.start], ['Hard out', ev.end]].filter(function (p) { return toSec(p[1]) != null; })
        .map(function (p) { return '<b>' + p[0] + '</b> ' + clock(toSec(p[1])); }).join(' &nbsp; ') +
      ' &nbsp; <b>Runtime</b> ' + span(c.total, true) + '</p></div>' +
      (ev.contacts ? '<div class="sh-contacts">' + esc(ev.contacts).replace(/\n/g, '<br>') + '</div>' : '') + '</div>';

    var t = '<table class="sheet-t v-' + view + '"><thead><tr>' + cols.map(function (k) { return '<th scope="col" class="c-' + k + '">' + COLNAMES[k] + '</th>'; }).join('') + '</tr></thead><tbody>';
    var shown = 0;
    state.rows.forEach(function (r, i) {
      var x = c.rows[i];
      if (who && r.type !== 'buf' && !whoMatch(r, who)) return;
      if (who && r.type === 'buf') return;
      shown++;
      var over = c.hard != null && x.end > c.hard;
      if (r.type === 'buf') {
        t += '<tr class="s-buf' + (over ? ' s-over' : '') + '"><td class="c-n">' + (i + 1) + '</td><td class="c-time">' + cellVal(r, x, 'time', i) + '</td><td class="c-dur">' + durText(r.dur) +
          '</td><td colspan="' + (cols.length - 3) + '">' + esc(r.title || 'Buffer') + (r.notes ? ' · ' + esc(r.notes) : '') + '</td></tr>';
        return;
      }
      t += '<tr class="' + (over ? 's-over' : '') + '">' + cols.map(function (k) {
        var v = esc(cellVal(r, x, k, i));
        if (k === 'time' && x.anchored) v += ' <span class="s-pin" title="Fixed start">fixed</span>';
        return '<td class="c-' + k + '">' + v.replace(/\n/g, '<br>') + '</td>';
      }).join('') + '</tr>';
    });
    if (!shown) t += '<tr><td colspan="' + cols.length + '" class="s-none">Nothing in this view yet.</td></tr>';
    t += '</tbody></table>';
    $('#sheet').innerHTML = head + t + '<p class="sh-foot">Printed ' + esc(new Date().toLocaleString()) + ' · times are planned, check with the show caller for changes</p>';
  }
  function niceDate(d) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); if (!m) return d;
    try { return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return d; }
  }
  $('#view').addEventListener('change', function () { prefs.view = this.value; savePrefs(); renderSheet(); });
  $('#whoFilter').addEventListener('change', function () { prefs.who = this.value; savePrefs(); renderSheet(); });
  $('#print').addEventListener('click', function () { renderSheet(); window.print(); });
  $('#print2').addEventListener('click', function () { renderSheet(); window.print(); });

  // ---------- export / import ----------
  var CSVH = ['#', 'Type', 'Start', 'End', 'Duration', 'Fixed start', 'Segment', 'On stage', 'Location', 'Mic', 'Slides', 'Video', 'Lighting', 'Audio', 'Notes', 'Owner'];
  function csvCell(v) {
    v = String(v == null ? '' : v);
    if (/^[=+@\t\r]/.test(v)) v = "'" + v;
    return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function toCSV() {
    var c = computed(), h12 = prefs.h12; prefs.h12 = false;
    var lines = [CSVH.join(',')];
    state.rows.forEach(function (r, i) {
      var x = c.rows[i];
      lines.push([i + 1, r.type === 'buf' ? 'Buffer' : 'Segment', clock(x.start), clock(x.end), durText(r.dur), r.fixed, r.title, r.who, r.loc,
        r.mic, r.slides, r.video, r.light, r.audio, r.notes, r.owner].map(csvCell).join(','));
    });
    prefs.h12 = h12;
    return lines.join('\r\n') + '\r\n';
  }
  function parseCSV(text) {
    var rows = [], row = [], cell = '', q = false, i = 0;
    text = text.replace(/^﻿/, '');
    for (; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim(); }); });
  }
  var HMAP = { type: 'type', duration: 'dur', 'dur': 'dur', minutes: 'dur', 'fixed start': 'fixed', fixed: 'fixed', segment: 'title', title: 'title',
    'on stage': 'who', presenter: 'who', talent: 'who', location: 'loc', mic: 'mic', slides: 'slides', video: 'video', lighting: 'light',
    light: 'light', audio: 'audio', notes: 'notes', owner: 'owner' };
  function fromCSV(text) {
    var rows = parseCSV(text); if (rows.length < 2) throw new Error('No rows found');
    var head = rows[0].map(function (h) { return HMAP[h.trim().toLowerCase()] || null; });
    if (head.indexOf('title') < 0) throw new Error('Needs a "Segment" column');
    return rows.slice(1).map(function (cells) {
      var o = {};
      head.forEach(function (k, i) {
        if (!k) return;
        var v = (cells[i] || '').trim();
        if (/^'[=+@]/.test(v)) v = v.slice(1);
        if (k === 'type') o.type = /buf/i.test(v) ? 'buf' : 'seg';
        else o[k] = v;
      });
      return o;
    });
  }
  function download(name, text, type) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function slug() { return (state.event.name || 'run-of-show').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'run-of-show'; }
  $('#csv').addEventListener('click', function () { download(slug() + '.csv', '﻿' + toCSV(), 'text/csv;charset=utf-8'); });
  $('#json').addEventListener('click', function () {
    var out = clean(state); out.rows.forEach(function (r) { delete r.id; });
    download(slug() + '.json', JSON.stringify(out, null, 2), 'application/json');
  });
  $('#import').addEventListener('click', function () { $('#file').click(); });
  $('#file').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      try {
        var text = String(rd.result), next;
        if (/\.json$/i.test(f.name) || /^\s*\{/.test(text)) next = clean(JSON.parse(text));
        else next = clean({ event: state.event, rows: fromCSV(text) });
        if (!next.rows.length) throw new Error('No rows found');
        snap(); state = next; renderAll(); save();
        toast('Imported ' + next.rows.length + ' rows from ' + f.name, true);
      } catch (err) { toast('Could not import that file: ' + err.message); }
    };
    rd.readAsText(f);
    this.value = '';
  });

  function toText() {
    var c = computed(), ev = state.event, L = [];
    L.push('RUN OF SHOW: ' + (ev.name || 'Untitled event'));
    var meta = [ev.date ? niceDate(ev.date) : '', ev.venue].filter(Boolean).join(' · ');
    if (meta) L.push(meta);
    L.push([['Call', ev.call], ['Doors', ev.doors], ['Show', ev.start], ['Hard out', ev.end]].filter(function (p) { return toSec(p[1]) != null; })
      .map(function (p) { return p[0] + ' ' + clock(toSec(p[1])); }).join(' · ') + ' · Runtime ' + span(c.total, true));
    if (ev.contacts) L.push('', ev.contacts);
    L.push('');
    state.rows.forEach(function (r, i) {
      var x = c.rows[i];
      var head = (i + 1) + '. ' + clock(x.start) + '–' + clock(x.end) + ' (' + durText(r.dur) + ' min)' + (r.fixed ? ' [fixed]' : '') + '  ' +
        (r.type === 'buf' ? '-- ' + (r.title || 'Buffer') + ' --' : r.title || '(untitled)');
      L.push(head);
      var a = [['On stage', r.who], ['Location', r.loc], ['Owner', r.owner]].filter(function (p) { return p[1]; }).map(function (p) { return p[0] + ': ' + p[1]; });
      if (a.length) L.push('   ' + a.join(' | '));
      var cu = CUES.filter(function (q) { return r[q[0]]; }).map(function (q) { return q[1] + ': ' + r[q[0]]; });
      if (cu.length) L.push('   ' + cu.join(' | '));
      if (r.notes) L.push('   Notes: ' + r.notes.replace(/\n/g, ' / '));
    });
    if (c.hard != null) {
      var d = c.hard - c.end;
      L.push('', d >= 0 ? 'Ends ' + clock(c.end) + ', ' + span(d, true) + ' before hard out.' : 'Ends ' + clock(c.end) + ', OVER hard out by ' + span(-d, true) + '.');
    }
    return L.join('\n');
  }
  function copy(text, msg) {
    var done = function () { toast(msg); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed. Select and copy manually.'); }
      ta.remove();
    }
  }
  $('#copyText').addEventListener('click', function () { copy(toText(), 'Copied as plain text'); });

  // ---------- share link (deflate-raw in the hash) ----------
  function b64u(bytes) {
    var s = ''; bytes = new Uint8Array(bytes);
    for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function compact(st) {
    var keys = ['type', 'title', 'dur', 'fixed', 'who', 'loc', 'owner', 'mic', 'slides', 'video', 'light', 'audio', 'notes'];
    return { v: 1, e: st.event, k: keys, r: st.rows.map(function (r) { return keys.map(function (k) { return r[k]; }); }) };
  }
  function expand(o) {
    if (o.r && o.k) return { event: o.e, rows: o.r.map(function (a) { var r = {}; o.k.forEach(function (k, i) { r[k] = a[i]; }); return r; }) };
    return o;
  }
  async function pack(obj) {
    var bytes = new TextEncoder().encode(JSON.stringify(compact(obj)));
    if (window.CompressionStream) {
      try {
        var stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
        return 'z' + b64u(await new Response(stream).arrayBuffer());
      } catch (e) {}
    }
    return 'j' + b64u(bytes);
  }
  async function unpack(s) {
    var kind = s[0], bytes = unb64u(s.slice(1));
    if (kind === 'z') {
      var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      bytes = new Uint8Array(await new Response(stream).arrayBuffer());
    }
    return clean(expand(JSON.parse(new TextDecoder().decode(bytes))));
  }
  $('#share').addEventListener('click', async function () {
    var h = await pack(state);
    var url = location.origin + location.pathname + '#s=' + h;
    copy(url, 'Share link copied (' + Math.round(url.length / 100) / 10 + 'k characters). Everything is inside the link.');
  });
  async function loadHash() {
    var m = /#s=([A-Za-z0-9_-]+)/.exec(location.hash); if (!m) return;
    try {
      var next = await unpack(m[1]);
      snap(); state = next; renderAll(); save();
      toast('Opened a shared run of show. Your previous one is one Undo away.', true);
    } catch (e) { toast('That share link looks broken or cut off.'); }
    history.replaceState(null, '', location.pathname + location.search);
  }

  // ---------- toast + announce ----------
  var toastT;
  function toast(msg, withUndo) {
    var t = $('#toast');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (withUndo && undoStack.length ? '<button type="button" class="link" id="toastUndo">Undo</button>' : '');
    t.hidden = false;
    var u = $('#toastUndo'); if (u) u.onclick = function () { undo(); };
    clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 5000);
  }
  function announce(msg) { $('#sr').textContent = msg; }

  $('#undo').addEventListener('click', undo);
  $('#clear').addEventListener('click', function () {
    if (!confirm('Start a new, empty run of show? (Undo will bring this one back.)')) return;
    snap(); state = clean({ event: { start: '09:00' }, rows: [blankRow('seg')] }); renderAll(); save();
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !live.on) {
      e.preventDefault(); undo();
    }
  });

  // ---------- live mode ----------
  var live = { on: false, mode: 'manual', idx: -1, startedAt: 0, act: [], timer: null, lock: null };
  try { Object.assign(live, JSON.parse(store(LIVEKEY) || '{}'), { on: false, timer: null, lock: null }); } catch (e) {}
  function saveLive() { store(LIVEKEY, JSON.stringify({ mode: live.mode, idx: live.idx, startedAt: live.startedAt, act: live.act })); }
  var L = $('#live');

  function openLive() {
    if (!state.rows.length) { toast('Add a segment first'); return; }
    live.on = true; L.hidden = false; document.body.classList.add('live-open');
    if (live.idx >= state.rows.length) { live.idx = -1; live.act = []; }
    $('#lvMode').value = live.mode;
    tick(); live.timer = setInterval(tick, 250);
    requestLock();
    $('#lvGo').focus();
  }
  function closeLive() {
    live.on = false; L.hidden = true; document.body.classList.remove('live-open');
    clearInterval(live.timer);
    if (live.lock) { try { live.lock.release(); } catch (e) {} live.lock = null; }
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    $('#goLive').focus();
  }
  async function requestLock() {
    try { if (navigator.wakeLock) live.lock = await navigator.wakeLock.request('screen'); } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () { if (live.on && document.visibilityState === 'visible') requestLock(); });

  function eventEpoch(sec) {
    var d = new Date(), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(state.event.date || '');
    var base = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return base.getTime() + sec * 1000;
  }
  function go(dir) {
    var now = Date.now(), n = state.rows.length;
    if (dir > 0) {
      if (live.idx >= n) return;
      if (live.idx >= 0) live.act[live.idx] = Math.round((now - live.startedAt) / 1000);
      live.idx++;
      live.startedAt = now;
    } else {
      if (live.idx < 0) return;
      live.idx--;
      live.act.length = Math.max(0, live.idx);
      live.startedAt = now;
    }
    saveLive(); tick();
  }
  function resetLive() {
    if (!confirm('Reset live mode back to standby?')) return;
    live.idx = -1; live.act = []; live.startedAt = 0; saveLive(); tick();
  }

  function cd(sec) {
    var neg = sec < 0; sec = Math.abs(Math.round(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return (neg ? '+' : '') + (h ? h + ':' + pad(m) : m) + ':' + pad(s);
  }
  function cueChips(r) {
    if (!r || r.type === 'buf') return '';
    return CUES.filter(function (c) { return r[c[0]]; }).map(function (c) { return '<span class="chip"><b>' + c[1] + '</b> ' + esc(r[c[0]]) + '</span>'; }).join('');
  }

  function tick() {
    var c = computed(), rows = state.rows, n = rows.length, now = Date.now();
    var nowDate = new Date();
    var hh = nowDate.getHours();
    $('#lvClock').textContent = (prefs.h12 ? (hh % 12 || 12) : pad(hh)) + ':' + pad(nowDate.getMinutes()) + ':' + pad(nowDate.getSeconds()) + (prefs.h12 ? (hh < 12 ? 'am' : 'pm') : '');
    $('#lvEvent').textContent = state.event.name || 'Run of show';
    var cur = -1, remain = 0, elapsed = 0, label = '', drift = null, nextI = 0;

    if (live.mode === 'clock') {
      var t = (now - eventEpoch(0)) / 1000;
      if (t < c.base) { remain = c.base - t; label = 'Until show start'; }
      else {
        cur = n;
        for (var i = 0; i < n; i++) {
          if (t >= c.rows[i].start && t < c.rows[i].end) { cur = i; break; }
          if (t < c.rows[i].start) { cur = -1; nextI = i; remain = c.rows[i].start - t; label = 'Gap. Next starts in'; break; }
        }
        if (cur >= 0 && cur < n) { remain = c.rows[cur].end - t; elapsed = t - c.rows[cur].start; }
      }
    } else {
      cur = live.idx;
      if (cur >= 0 && cur < n) {
        elapsed = (now - live.startedAt) / 1000; remain = rows[cur].dur - elapsed;
        drift = 0;
        for (var j = 0; j < cur; j++) if (live.act[j] != null) drift += live.act[j] - rows[j].dur;
        drift += Math.max(0, elapsed - rows[cur].dur);
      } else if (cur < 0) { label = 'Standby'; }
    }
    if (cur >= 0) nextI = cur + 1;

    var curR = cur >= 0 && cur < n ? rows[cur] : null, nextR = nextI < n ? rows[nextI] : null;

    $('#lvState').textContent = curR ? 'Now · ' + (cur + 1) + ' of ' + n : (cur >= n ? 'Show complete' : (label || 'Standby'));
    $('#lvTitle').textContent = curR ? (curR.title || (curR.type === 'buf' ? 'Buffer' : 'Untitled')) : (cur >= n ? 'That’s a wrap' : (live.mode === 'manual' ? 'Press GO to start' : 'Waiting'));
    $('#lvWho').textContent = curR ? [curR.who, curR.loc].filter(Boolean).join(' · ') : '';
    $('#lvCues').innerHTML = cueChips(curR);
    $('#lvNotes').textContent = curR && curR.notes ? curR.notes : '';

    var cdEl = $('#lvCount');
    if (curR) {
      cdEl.textContent = cd(remain);
      cdEl.className = 'lv-count' + (remain <= 0 ? ' over' : remain <= 60 ? ' warn' : '');
      var p = curR.dur ? Math.min(1, elapsed / curR.dur) : 1;
      $('#lvBar').style.width = (p * 100).toFixed(1) + '%';
      $('#lvBar').className = 'lv-bar' + (remain <= 0 ? ' over' : remain <= 60 ? ' warn' : '');
      $('#lvPlan').textContent = 'Planned ' + clock(c.rows[cur].start) + '–' + clock(c.rows[cur].end) + ' · ' + durText(curR.dur) + ' min';
    } else {
      cdEl.textContent = (live.mode === 'clock' && cur < 0) ? cd(remain) : '--:--';
      cdEl.className = 'lv-count idle';
      $('#lvBar').style.width = cur >= n ? '100%' : '0%';
      $('#lvBar').className = 'lv-bar';
      $('#lvPlan').textContent = cur < 0 ? 'Show start ' + clock(c.base) : 'Planned end ' + clock(c.end);
    }

    var dEl = $('#lvDrift');
    if (drift != null) {
      dEl.textContent = drift > 0 ? 'Running ' + span(drift) + ' over' : drift < 0 ? span(drift) + ' ahead of plan' : 'On time';
      dEl.className = 'lv-drift' + (drift > 60 ? ' over' : drift > 0 ? ' warn' : ' ok');
    } else { dEl.textContent = live.mode === 'clock' ? 'Following the clock' : ''; dEl.className = 'lv-drift'; }

    if (nextR) {
      $('#lvNext').innerHTML = '<span class="lv-k">Next · ' + (nextI + 1) + '</span><span class="lv-nt">' + esc(nextR.title || (nextR.type === 'buf' ? 'Buffer' : 'Untitled')) + '</span>' +
        '<span class="lv-nm">' + esc([durText(nextR.dur) + ' min', nextR.who, nextR.loc].filter(Boolean).join(' · ')) + '</span>' +
        '<span class="lv-cues">' + cueChips(nextR) + '</span>';
    } else $('#lvNext').innerHTML = '<span class="lv-k">Next</span><span class="lv-nt">' + (cur >= n ? '' : 'End of show') + '</span>';

    var manual = live.mode === 'manual';
    $('#lvGo').hidden = !manual; $('#lvPrev').hidden = !manual; $('#lvReset').hidden = !manual;
    $('#lvGo').textContent = cur < 0 ? 'GO: start show' : (cur >= n - 1 ? (cur >= n ? 'Done' : 'GO: end show') : 'GO: next');
    $('#lvGo').disabled = manual && cur >= n;
    $('#lvPrev').disabled = cur < 0;
  }

  $('#goLive').addEventListener('click', openLive);
  $('#lvExit').addEventListener('click', closeLive);
  $('#lvGo').addEventListener('click', function () { go(1); });
  $('#lvPrev').addEventListener('click', function () { go(-1); });
  $('#lvReset').addEventListener('click', resetLive);
  $('#lvMode').addEventListener('change', function () { live.mode = this.value; saveLive(); tick(); });
  $('#lvFull').addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    else if (L.requestFullscreen) L.requestFullscreen().catch(function () { toast('Fullscreen is not available here'); });
  });
  L.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'SELECT') return;
    if (e.key === 'Escape' && !document.fullscreenElement) { e.preventDefault(); closeLive(); }
    else if (live.mode === 'manual' && (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && e.target.tagName !== 'BUTTON'))) { e.preventDefault(); go(1); }
    else if (live.mode === 'manual' && (e.key === 'ArrowLeft' || e.key === 'PageUp')) { e.preventDefault(); go(-1); }
    else if (e.key === 'Tab') {
      var f = $$('button:not([hidden]):not([disabled]), select', L), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // ---------- boot ----------
  function renderAll() { renderEvent(); renderRows(); }
  renderAll();
  loadHash();
  window.addEventListener('hashchange', loadHash);
  window.addEventListener('beforeprint', renderSheet);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
