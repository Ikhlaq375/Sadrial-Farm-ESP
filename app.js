/* Sadrial Farm PWA — application logic (plain JS, no build step). */
(function () {
  'use strict';

  var C = window.SadrialCore;
  var APP_VERSION = '1.0.0';
  var FARM_KEY_STORAGE = 'sadrial.farmKey';
  var THEME_CACHE_KEY = 'sadrial.themeCache';
  var EVENTS_KEY_PREFIX = 'sadrial.events.';
  var MAX_EVENTS = 40;
  var ACCENT_PRESETS = ['#22c55e', '#14b8a6', '#0ea5e9', '#f59e0b', '#8b5cf6'];
  var CONTROL_ICONS = ['light', 'fan', 'heater', 'pump', 'led', 'bolt', 'sun', 'gauge', 'switch', 'toggle'];
  var SENSOR_ICONS = ['thermometer', 'droplet', 'waves', 'sprout', 'gauge', 'sun', 'cloud', 'fan', 'bolt', 'clock'];
  var RANGES = {
    '1h': { minutes: 60, label: 'Last hour' },
    '6h': { minutes: 360, label: 'Last 6 hours' },
    '24h': { minutes: 1440, label: 'Last 24 hours' },
    '7d': { minutes: 10080, label: 'Last 7 days' }
  };

  /* ---------- inline SVG icons (static, trusted markup) ---------- */
  var ICONS = {
    logo: '<path d="M5 19c-.5-7.5 4.5-13 14-14 .3 8.5-4.5 13.6-12.5 13.6"/><path d="M5 19c2.6-3.8 5.8-6.6 10-8.6"/><path d="M8.4 14.8c.3 1.6.2 2.9-.2 4"/>',
    light: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
    fan: '<circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 2-7 4.5-7 2 0 3 2 2 4S14 10 12 10z"/><path d="M14 12c4 0 7 2 7 4.5 0 2-2 3-4 2S14 14 14 12z"/><path d="M12 14c0 4-2 7-4.5 7-2 0-3-2-2-4S10 14 12 14z"/><path d="M10 12c-4 0-7-2-7-4.5 0-2 2-3 4-2S10 10 10 12z"/>',
    heater: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.5 1 2.2 2 2.5C10.5 8 11 5 12 3z"/>',
    pump: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9.3 14.8c.9.8 1.8 1.1 2.7 1.1s1.8-.3 2.7-1.1"/>',
    led: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"/>',
    thermometer: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v7"/>',
    droplet: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    waves: '<path d="M2 8c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2"/><path d="M2 13c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2"/><path d="M2 18c2 0 2 2 4 2s2-2 4-2 2 2 4 2 2-2 4-2 2 2 4 2"/>',
    sprout: '<path d="M7 21h10"/><path d="M12 21v-9"/><path d="M12 12c0-4-3-6.5-8-6.5 0 4.5 3 6.5 8 6.5z"/><path d="M12 10c0-3.2 2.3-5.5 7-5.5 0 3.7-2.7 5.5-7 5.5z"/>',
    gauge: '<path d="M12 14l4.2-4.2"/><path d="M3.5 18a9 9 0 1 1 17 0"/><circle cx="12" cy="14" r="1.4"/>',
    bolt: '<path d="M13 2 3.5 14H10l-1 8 9.5-12H12l1-8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    cloud: '<path d="M17.5 19a4.5 4.5 0 0 0 .2-9A6 6 0 0 0 6 11.5 4 4 0 0 0 6.5 19z"/>',
    cloudOff: '<path d="M3 3l18 18"/><path d="M8 8a6 6 0 0 0-2 11.5h9"/><path d="M17 17a4.5 4.5 0 0 0-1.5-8.7A6 6 0 0 0 8.3 6.6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/>',
    chart: '<path d="M3.5 3.5v17h17"/><path d="M7.5 15.5l4-4.2 3.2 2.8 5-6"/>',
    bell: '<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    sliders: '<path d="M4 7h8M16 7h4M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="14" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    wifi: '<path d="M2.5 8.8a15 15 0 0 1 19 0"/><path d="M5.8 12.2a10 10 0 0 1 12.4 0"/><path d="M9.1 15.6a5 5 0 0 1 5.8 0"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/>',
    wifiOff: '<path d="M3 3l18 18"/><path d="M8.5 5.3A15 15 0 0 1 21.5 8.8"/><path d="M5.8 12.2a10 10 0 0 1 3.5-1.9"/><path d="M12.2 10.2a10 10 0 0 1 6 2"/><path d="M9.1 15.6a5 5 0 0 1 5.8 0"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/>',
    download: '<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.5C3.8 8.4 2 12 2 12s4 7 10 7c1.7 0 3.2-.5 4.6-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-4.5"/><path d="M12 8h.01"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    monitor: '<rect x="2.5" y="3.5" width="19" height="13.5" rx="2"/><path d="M8 21h8M12 17v4"/>',
    power: '<path d="M18.4 6.6a9 9 0 1 1-12.8 0"/><path d="M12 2.5v9.5"/>',
    shieldCheck: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    play: '<path d="M7 4.5v15l12-7.5-12-7.5z"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/>'
  };

  function icon(name, cls) {
    var inner = ICONS[name] || ICONS.gauge;
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg>';
  }

  /* ---------- DOM helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  /* ---------- app state ---------- */
  var S = {
    farmKey: null, base: null, db: null, refs: [],
    firebaseConnected: false, everConnected: false, browserOnline: navigator.onLine,
    serverOffset: 0, authError: null,
    config: null, configLoaded: false, seedTried: false,
    state: {}, ack: {}, device: null, live: {}, alertsActive: {},
    pending: {}, events: [], prevAlertIds: null, prevEspOnline: null,
    alerts: [], status: null,
    tab: 'controls',
    history: { sensorId: null, range: '6h', points: [], stats: null, loading: false, error: null, reqId: 0 },
    settings: null,
    settingsTouched: false
  };

  function serverNow() { return Date.now() + (S.serverOffset || 0); }
  function baseRef(path) { return S.base ? S.base.child(path) : null; }

  /* ---------- theme ---------- */
  function luminance(hex) {
    var r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function resolvedTheme(theme) {
    if (theme === 'light' || theme === 'dark') return theme;
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
  }

  function applyTheme(ui, cache) {
    ui = ui || { theme: 'dark', accent: '#22c55e' };
    var theme = resolvedTheme(ui.theme);
    var accent = /^#[0-9a-fA-F]{6}$/.test(ui.accent || '') ? ui.accent.toLowerCase() : '#22c55e';
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--accent-ink', luminance(accent) > 0.52 ? '#04160c' : '#ffffff');
    var meta = $('#metaTheme');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#eef4f0' : '#08120e');
    if (cache !== false) {
      try { localStorage.setItem(THEME_CACHE_KEY, JSON.stringify({ theme: ui.theme, accent: accent })); } catch (e) { /* ignore */ }
    }
    if (S.history) drawChart();
  }

  /* ---------- toasts ---------- */
  function toast(message, type) {
    var box = $('#toasts');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.innerHTML = icon(type === 'success' ? 'check' : type === 'error' ? 'alert' : type === 'warn' ? 'alert' : 'info') + '<span>' + esc(message) + '</span>';
    box.appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 3200);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3600);
  }

  /* ---------- event log (local to this phone) ---------- */
  function eventsKey() { return EVENTS_KEY_PREFIX + (S.farmKey || 'none'); }
  function loadEvents() {
    try {
      var arr = JSON.parse(localStorage.getItem(eventsKey()) || '[]');
      S.events = Array.isArray(arr) ? arr.filter(function (e) { return e && typeof e.msg === 'string'; }).slice(0, MAX_EVENTS) : [];
    } catch (e) { S.events = []; }
  }
  function saveEvents() {
    try { localStorage.setItem(eventsKey(), JSON.stringify(S.events.slice(0, MAX_EVENTS))); } catch (e) { /* ignore */ }
  }
  function logEvent(msg, severity, ts) {
    S.events.unshift({ t: ts || serverNow(), msg: String(msg), sev: severity || 'info' });
    if (S.events.length > MAX_EVENTS) S.events.length = MAX_EVENTS;
    saveEvents();
    if (S.tab === 'alerts') renderAlerts();
  }

  /* ---------- static icons ---------- */
  function paintStaticIcons() {
    $$('[data-icon]').forEach(function (el) {
      var name = el.getAttribute('data-icon');
      if (!el.firstChild) el.innerHTML = icon(name);
    });
    var tv = $('#toggleKeyVis'); if (tv) tv.innerHTML = icon('eye');
    var rf = $('#btnRefresh'); if (rf) rf.innerHTML = icon('refresh');
    var sv = $('#setupVersion'); if (sv) sv.textContent = APP_VERSION;
  }

  /* ======================================================================
     Connection / Firebase
     ====================================================================== */

  function resetFarmState() {
    S.state = {}; S.ack = {}; S.device = null; S.live = {}; S.alertsActive = {};
    S.pending = {}; S.prevAlertIds = null; S.prevEspOnline = null; S.alerts = []; S.status = null;
    S.config = null; S.configLoaded = false; S.seedTried = false;
    S.settings = null; S.settingsTouched = false;
    S.history.sensorId = null; S.history.range = '6h'; S.history.points = []; S.history.stats = null;
    S.history.loading = false; S.history.error = null; S.history.loadedKey = ''; S.history.reqId++;
    S.everConnected = false; S.firebaseConnected = false;
    S.authError = null; S.lastLoggedCode = null; S.pruneTried = false;
  }

  function detachListeners() {
    S.refs.forEach(function (item) {
      try { item.ref.off(item.event, item.cb); } catch (e) { /* ignore */ }
    });
    S.refs = [];
  }

  function listen(ref, event, cb, errCb) {
    var wrapped = function (snap) { cb(snap); };
    S.refs.push({ ref: ref, event: event, cb: wrapped });
    if (errCb) ref.on(event, wrapped, errCb); else ref.on(event, wrapped);
  }

  function handleAuthError() {
    if (S.authError) return;
    S.authError = 'denied';
    var oldKey = S.farmKey;
    try { localStorage.removeItem(FARM_KEY_STORAGE); } catch (e) { /* ignore */ }
    detachListeners();
    S.farmKey = null; S.base = null;
    showSetup('This farm key was not accepted. Check the key with your farm owner and try again.', oldKey || '');
  }

  function makeErrorHandler(label) {
    return function (err) {
      if (err && err.code === 'PERMISSION_DENIED') { handleAuthError(); return; }
      console.warn('[Sadrial] listener error on ' + label + ':', err && err.message ? err.message : err);
    };
  }

  function connectToFarm(key) {
    resetFarmState();
    S.farmKey = key;
    S.config = C.defaultConfig();
    try { localStorage.setItem(FARM_KEY_STORAGE, key); } catch (e) { /* ignore */ }
    loadEvents();
    try {
      if (!window.firebase) throw new Error('Firebase SDK not loaded');
      if (!firebase.apps || !firebase.apps.length) firebase.initializeApp(window.SADRIAL_FIREBASE_CONFIG);
      S.db = firebase.database();
      S.base = S.db.ref('farms/' + key);
    } catch (err) {
      S.authError = 'init';
      showSetup('Could not start the cloud connection: ' + (err && err.message ? err.message : 'unknown error'), key);
      return;
    }
    showMain();
    bindFarmListeners();
    renderAll();
  }

  function bindFarmListeners() {
    detachListeners();
    var root = S.db.ref();

    listen(root.child('.info/connected'), 'value', function (snap) {
      var connected = snap.val() === true;
      S.firebaseConnected = connected;
      if (connected) S.everConnected = true;
      refreshStatus();
      renderChrome();
    });

    listen(root.child('.info/serverTimeOffset'), 'value', function (snap) {
      S.serverOffset = Number(snap.val()) || 0;
    });

    listen(S.base.child('config'), 'value', function (snap) {
      var raw = snap.val();
      if (raw == null) {
        S.configLoaded = false;
        if (!S.seedTried) {
          S.seedTried = true;
          seedDefaultConfig();
        }
        S.config = C.defaultConfig();
      } else {
        S.config = C.normalizeConfig(raw);
        S.configLoaded = true;
        applyTheme(S.config.ui);
      }
      onConfigChanged();
    }, makeErrorHandler('config'));

    listen(S.base.child('state'), 'value', function (snap) {
      var prev = S.state;
      S.state = snap.val() || {};
      afterStateUpdate(prev);
    }, makeErrorHandler('state'));

    listen(S.base.child('ack'), 'value', function (snap) {
      S.ack = snap.val() || {};
      afterAckUpdate();
    }, makeErrorHandler('ack'));

    listen(S.base.child('device'), 'value', function (snap) {
      S.device = snap.val() || null;
      afterDeviceUpdate();
    }, makeErrorHandler('device'));

    listen(S.base.child('telemetry/live'), 'value', function (snap) {
      S.live = snap.val() || {};
      afterLiveUpdate();
    }, makeErrorHandler('telemetry'));

    listen(S.base.child('alerts/active'), 'value', function (snap) {
      S.alertsActive = snap.val() || {};
      afterAlertsUpdate();
    }, makeErrorHandler('alerts'));
  }

  function seedDefaultConfig() {
    if (!S.base) return;
    S.base.child('config').set(C.defaultConfig()).then(function () {
      logEvent('Default settings created for this farm', 'info');
    }).catch(function (err) {
      console.warn('[Sadrial] could not create default config:', err && err.message);
    });
  }

  /* ======================================================================
     Data change handlers
     ====================================================================== */

  function onConfigChanged() {
    if (S.settings && !S.settingsTouched) buildSettingsDraft();
    if (S.tab === 'settings') renderSettings();
    if (!S.history.sensorId || !S.config.sensors[S.history.sensorId]) {
      var list = C.sortSensors(S.config.sensors).filter(function (s) { return s.visible; });
      S.history.sensorId = list.length ? list[0].id : (Object.keys(S.config.sensors)[0] || null);
    }
    renderAll();
  }

  function confirmPendingFromState(target) {
    var p = S.pending[target];
    var st = S.state[target];
    var a = S.ack[target];
    if (!p || !st || !a) return;
    // Confirm only when state value matches AND ack cmdId matches AND ack is APPLIED.
    if (st.state === p.action && a.cmd === p.cmdId && a.state === 'APPLIED') {
      delete S.pending[target];
      /* Clear desired command after confirmation so it doesn't accumulate */
      if (S.base) {
        S.base.child('desired/' + target).set(null).catch(function () { /* ignore */ });
      }
      logEvent('Command ' + p.action + ' on ' + targetLabel(target) + ' confirmed by the controller', 'info');
    }
  }

  function findPumpControlId() {
    if (!S.config || !S.config.controls) return null;
    var ids = Object.keys(S.config.controls);
    for (var i = 0; i < ids.length; i++) {
      var c = S.config.controls[ids[i]];
      if (c && c.type === 'pump') return ids[i];
    }
    return null;
  }

  function afterStateUpdate(prev) {
    var now = serverNow();
    C.TARGETS.forEach(function (t) {
      confirmPendingFromState(t);
      var oldSt = prev && prev[t], newSt = S.state[t];
      if (newSt && typeof newSt === 'object' && newSt.state === 'ON' && newSt.source !== 'timeout') {
        if (!(oldSt && oldSt.state === 'ON' && oldSt.cmd === newSt.cmd)) { /* state turned on */ }
      }
    });
    // Pump timeout auto-off event
    var pumpId = findPumpControlId();
    var oldPump = prev && prev[pumpId], newPump = S.state[pumpId];
    if (newPump && newPump.state === 'OFF' && newPump.source === 'timeout' && (!oldPump || oldPump.ts !== newPump.ts)) {
      logEvent('Water pump auto-stopped after the 5-minute safety limit', 'critical', now);
    }
    refreshStatus();
    renderControls();
    renderChrome();
    if (S.tab === 'alerts') renderAlerts();
  }

  function afterAckUpdate() {
    var changed = false;
    Object.keys(S.pending).forEach(function (target) {
      var p = S.pending[target];
      var ack = S.ack[target];
      if (!p || !ack || ack.cmd !== p.cmdId) return;
      if (ack.state === 'REJECTED') {
        if (p.status !== 'REJECTED') {
          p.status = 'REJECTED';
          p.reason = ack.reason || '';
          p.resolvedAt = Date.now();
          changed = true;
          logEvent('Command ' + p.action + ' on ' + targetLabel(target) + ' rejected: ' + C.rejectReasonText(ack.reason, p.action), 'warning');
        }
      } else if (ack.state === 'APPLIED') {
        var st = S.state[target];
        if (st && st.state === p.action) {
          delete S.pending[target];
          changed = true;
        } else {
          p.awaitState = true;
        }
      }
    });
    if (changed) {
      renderControls();
      if (S.tab === 'alerts') renderAlerts();
    }
    renderChrome();
  }

  function afterDeviceUpdate() {
    refreshStatus();
    renderChrome();
    if (S.tab === 'controls') { renderControls(); renderSensors(); }
    if (S.tab === 'alerts') renderAlerts();
    updateDiagnostics();
    if (S.configLoaded) pruneHistoryIfNeeded();
  }

  function afterLiveUpdate() {
    refreshStatus();
    renderSensors();
    if (S.tab === 'alerts') renderAlerts();
    updateDiagnostics();
  }

  function afterAlertsUpdate() {
    refreshStatus();
    if (S.tab === 'alerts') renderAlerts();
    renderChrome();
  }

  function targetLabel(target) {
    var r = S.config && S.config.controls && S.config.controls[target];
    return r && r.label ? r.label : target;
  }

  /* Refresh the derived status + alerts and log newly appearing alerts. */
  function refreshStatus() {
    var now = serverNow();
    S.status = C.getStatus({
      browserOnline: S.browserOnline, firebaseConnected: S.firebaseConnected,
      authError: S.authError, device: S.device, now: now, everConnected: S.everConnected
    });
    S.alerts = C.computeAlerts({
      status: S.status, device: S.device, live: S.live,
      sensorsCfg: (S.config && S.config.sensors) || {}, dbAlerts: S.alertsActive, now: now, everConnected: S.everConnected
    });
    if (S.farmKey && S.prevAlertIds) {
      S.alerts.forEach(function (a) {
        if (!S.prevAlertIds[a.id] && a.source !== 'system') {
          logEvent(a.title + ' — ' + a.message, a.severity, a.ts);
        }
      });
    }
    S.prevAlertIds = {};
    S.alerts.forEach(function (a) { S.prevAlertIds[a.id] = true; });

    if (S.farmKey) {
      var prevCode = S.lastLoggedCode;
      var code = S.status.code;
      if (prevCode && prevCode !== code) {
        if (code === 'online' && (prevCode === 'esp-offline' || prevCode === 'no-device')) {
          logEvent('Controller came online', 'info');
        } else if (code === 'esp-offline' && prevCode === 'online') {
          logEvent('Controller went offline — heartbeat stopped', 'critical');
        }
      }
      S.lastLoggedCode = code;
    }
  }

  /* ======================================================================
     Screens + rendering
     ====================================================================== */

  function showSetup(errorMsg, prefillKey) {
    $('#bootSplash').classList.add('hide');
    $('#mainScreen').hidden = true;
    $('#setupScreen').hidden = false;
    var err = $('#setupError');
    if (errorMsg) { err.textContent = errorMsg; err.hidden = false; } else { err.hidden = true; err.textContent = ''; }
    var input = $('#farmKeyInput');
    if (typeof prefillKey === 'string') input.value = prefillKey;
    var btn = $('#setupConnectBtn');
    btn.disabled = false; btn.textContent = 'Connect to farm';
    setTimeout(function () { try { input.focus(); } catch (e) { /* ignore */ } }, 60);
  }

  function showMain() {
    $('#bootSplash').classList.add('hide');
    $('#setupScreen').hidden = true;
    $('#mainScreen').hidden = false;
  }

  function renderAll() {
    if (!S.farmKey) return;
    refreshStatus();
    renderChrome();
    if (S.tab === 'controls') { renderControls(); renderSensors(); }
    else if (S.tab === 'history') { renderHistoryPanel(); }
    else if (S.tab === 'alerts') { renderAlerts(); }
    else if (S.tab === 'settings') { renderSettings(); }
  }

  function renderChrome() {
    if (!S.farmKey) return;
    var st = S.status || C.getStatus({ browserOnline: S.browserOnline, firebaseConnected: S.firebaseConnected, authError: S.authError, device: S.device, now: serverNow(), everConnected: S.everConnected });
    var pill = $('#connPill');
    var pillClass = st.level === 'warning' ? 'warning' : st.level === 'online' ? 'online' : st.level === 'offline' || st.level === 'error' ? 'offline' : 'connecting';
    if (pill) pill.innerHTML = '<span class="dot"></span>' + esc(st.label);

    var banner = $('#banner');
    var html = '';
    var bannerCls = '';
    var now = serverNow();
    var localUrl = S.device && S.device.ip && S.device.ip !== '0.0.0.0' ? 'http://' + S.device.ip + '/' : null;
    if (st.code === 'phone-offline') {
      bannerCls = 'danger';
      html = bannerHtml('wifiOff', 'danger', 'Phone is offline', 'Controls are locked until this phone reconnects to the internet.');
    } else if (st.code === 'cloud-offline') {
      bannerCls = 'danger';
      html = bannerHtml('cloudOff', 'danger', S.everConnected ? 'Connection to the cloud was lost' : 'Connecting to the cloud…',
        S.everConnected ? 'Controls are locked while the app cannot reach the farm database. Reconnecting automatically.' : 'Checking your farm key and loading the latest data.');
    } else if (st.code === 'no-device') {
      bannerCls = 'info';
      html = bannerHtml('clock', 'info', 'Waiting for the controller', 'No heartbeat has been received yet. Controls unlock as soon as the ESP8266 checks in.');
    } else if (st.code === 'esp-offline') {
      bannerCls = 'danger';
      var age = S.device && C.isFiniteNumber(S.device.lastSeen) ? Math.max(0, now - S.device.lastSeen) : 0;
      var extra = localUrl ? ' On the farm WiFi, open ' + localUrl + ' to control locally.' : '';
      html = bannerHtml('alert', 'danger', 'Controller offline', 'No heartbeat for ' + C.formatDuration(age) + '. Controls are locked.' + extra);
    }
    banner.hidden = !html;
    banner.className = 'banner ' + (html ? bannerCls : '');
    if (html) {
      if (banner.dataset.key !== html) {
        banner.innerHTML = html;
        banner.dataset.key = html;
      }
    } else {
      banner.dataset.key = '';
    }

    var mask = $('#farmKeyMask');
    if (mask) mask.textContent = 'Private farm · key ' + C.maskFarmKey(S.farmKey || '');

    var badge = $('#alertsBadge');
    var activeCount = S.alerts.filter(function (a) { return a.severity !== 'info'; }).length;
    if (badge) {
      badge.hidden = activeCount === 0;
      badge.textContent = activeCount > 9 ? '9+' : String(activeCount);
    }

    $$('.nav-btn').forEach(function (b) {
      var on = b.getAttribute('data-tab') === S.tab;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    ['controls', 'history', 'alerts', 'settings'].forEach(function (tab) {
      var panel = $('#panel-' + tab);
      if (panel) panel.hidden = tab !== S.tab;
    });
  }

  function bannerHtml(iconName, cls, title, detail) {
    return '<span class="bic">' + icon(iconName) + '</span><div><strong>' + esc(title) + '</strong><small>' + esc(detail) + '</small></div>';
  }

  /* ---------- controls + sensors ---------- */

  function renderControls() {
    var grid = $('#controlsGrid');
    if (!grid || !S.config) return;
    var now = serverNow();
    var st = S.status || { canControl: false, code: 'cloud-offline', age: null };
    var canControl = !!st.canControl;
    var list = C.sortControls(S.config.controls).filter(function (r) { return r.visible; });

    if (!list.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1">' + icon('sliders') + '<strong>All controls are hidden</strong><span>Show controls again in Settings.</span></div>';
    } else {
      grid.innerHTML = list.map(function (r) { return controlCardHtml(r, now, canControl); }).join('');
    }

    var summary = $('#deviceSummary');
    if (summary) {
      if (st.code === 'online') summary.textContent = 'Controller online · checked ' + C.relativeTime(S.device.lastSeen, now);
      else if (st.code === 'esp-offline') summary.textContent = 'Controller offline';
      else if (st.code === 'no-device') summary.textContent = 'Controller not seen yet';
      else if (st.code === 'cloud-offline') summary.textContent = 'Cloud offline';
      else if (st.code === 'phone-offline') summary.textContent = 'Phone offline';
      else summary.textContent = st.label;
    }

    var notice = $('#pumpNotice');
    if (notice) {
      notice.hidden = false;
      notice.innerHTML = icon('shield') + '<div><strong>Pump safety:</strong> the water pump turns off automatically after 5 minutes, rejects ON commands older than 30 seconds, and never restarts by itself after a power loss.</div>';
    }
  }

  function controlCardHtml(r, now, canControl) {
    var pumpId = findPumpControlId();
    var target = r.id;
    var confirmed = S.state[target];
    var on = !!(confirmed && confirmed.state === 'ON');
    var p = S.pending[target];
    var isPending = !!(p && p.status === 'PENDING');
    var isNotConfirmed = !!(p && p.status === 'NOT_CONFIRMED');
    var isRejected = !!(p && p.status === 'REJECTED');
    var classes = ['control-card'];
    if (on) classes.push('is-on');
    if (isPending) classes.push('is-pending');
    if (isRejected || isNotConfirmed) classes.push('is-error');
    if (!canControl) classes.push('is-locked');

    var statusHtml = '';
    var subHtml = '';
    if (isPending) {
      statusHtml = '<div class="cc-status st-pending"><span class="spinner"></span>' + (p.awaitState ? 'Confirming ' : 'Sending ') + esc(p.action) + '…</div>';
      subHtml = '<div class="cc-sub">Waiting for the controller to confirm.</div>';
    } else if (isNotConfirmed) {
      statusHtml = '<div class="cc-status st-error">' + icon('alert') + 'Not confirmed</div>';
      subHtml = '<div class="cc-sub error">No reply from the controller within ' + Math.round(C.PENDING_TIMEOUT_MS / 1000) + ' seconds.</div>';
    } else if (isRejected) {
      statusHtml = '<div class="cc-status st-error">' + icon('x') + 'Rejected</div>';
      subHtml = '<div class="cc-sub error">' + esc(C.rejectReasonText(p.reason, p.action)) + '</div>';
    } else if (confirmed && confirmed.state) {
      statusHtml = on
        ? '<div class="cc-status st-on">' + icon('power') + 'ON</div>'
        : '<div class="cc-status st-off">' + icon('power') + 'OFF</div>';
      var sourceNames = { app: 'app', local: 'local switch', boot: 'boot', timeout: 'safety timer' };
      var sourceName = sourceNames[confirmed.source] || confirmed.source || 'controller';
      if (target === pumpId && confirmed.source === 'timeout' && !on) {
        subHtml = '<div class="cc-sub error">Stopped by the 5-minute safety timer</div>';
      } else {
        subHtml = '<div class="cc-sub">Confirmed ' + C.relativeTime(confirmed.ts, now) + ' · ' + esc(sourceName) + '</div>';
      }
    } else {
      statusHtml = '<div class="cc-status st-unknown">' + icon('clock') + 'Waiting</div>';
      subHtml = '<div class="cc-sub">No confirmed state from the controller yet.</div>';
    }

    if (!canControl && !isPending && !isNotConfirmed && !isRejected) {
      var lockText = stLockText(S.status);
      if (lockText) subHtml = '<div class="cc-sub">' + icon('lock') + ' ' + esc(lockText) + '</div>';
    }

    var pumpId = findPumpControlId();
    var extra = '';
    if (target === pumpId) {
      var ps = C.pumpStatus(confirmed, now, S.config.pump.maxRuntimeSec);
      if (ps.on) {
        var pct = Math.max(0, Math.min(100, (ps.remainingMs / ps.totalMs) * 100));
        var urgent = ps.remainingMs <= 60000;
        extra = '<div class="pump-timer">' +
          '<div class="pump-timer-row"><span>Auto-off in</span><span class="pump-count' + (urgent ? ' urgent' : '') + '" data-pump-count>' + C.mmss(ps.remainingMs) + '</span></div>' +
          '<div class="pump-bar"><div class="pump-bar-fill' + (urgent ? ' urgent' : '') + '" data-pump-fill style="width:' + pct.toFixed(1) + '%"></div></div>' +
          '</div>';
      } else if (S.alertsActive && S.alertsActive.pump_timeout) {
        extra = '<div class="pump-alert-chip">' + icon('alert') + 'Stopped by safety timer</div>';
      }
    }

    var disabled = !canControl || isPending;
    var switchHtml = '<button type="button" class="switch' + (on ? ' on' : '') + (isPending ? ' busy' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + esc(r.label) + ' ' + (on ? 'turn off' : 'turn on') + '" data-action="toggle" data-target="' + target + '"' + (disabled ? ' disabled' : '') + '><span class="knob"></span></button>';

    var actions = '';
    if (isNotConfirmed || isRejected) {
      actions = '<div class="cc-actions"><button type="button" class="btn small primary" data-action="retry" data-target="' + target + '"' + (canControl ? '' : ' disabled') + '>' + icon('refresh') + 'Retry</button></div>';
    }

    return '<article class="' + classes.join(' ') + '" data-card="' + target + '">' +
      '<div class="cc-top"><span class="cc-icon">' + icon(r.icon) + '</span>' + switchHtml + '</div>' +
      '<div class="cc-label">' + esc(r.label) + '</div>' +
      '<div class="cc-bottom">' + statusHtml + subHtml + extra + actions + '</div>' +
      '</article>';
  }

  function stLockText(st) {
    if (!st) return 'Controls locked';
    if (st.code === 'esp-offline') return 'Locked — controller offline';
    if (st.code === 'no-device') return 'Locked — controller not seen yet';
    if (st.code === 'cloud-offline') return 'Locked — cloud offline';
    if (st.code === 'phone-offline') return 'Locked — phone offline';
    return '';
  }

  function renderSensors() {
    var grid = $('#sensorsGrid');
    if (!grid || !S.config) return;
    var now = serverNow();
    var list = C.sortSensors(S.config.sensors).filter(function (s) { return s.visible; });
    if (!list.length) {
      grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1">' + icon('gauge') + '<strong>No sensors shown</strong><span>Enable sensors in Settings to see live values here.</span></div>';
      var metaEmpty = $('#sensorsMeta'); if (metaEmpty) metaEmpty.textContent = 'None visible';
      return;
    }
    var latestTs = 0;
    grid.innerHTML = list.map(function (s) {
      var d = S.live[s.id];
      var hasVal = !!(d && C.isFiniteNumber(d.v));
      var age = hasVal && C.isFiniteNumber(d.ts) ? now - d.ts : null;
      if (hasVal && C.isFiniteNumber(d.ts) && d.ts > latestTs) latestTs = d.ts;
      var stale = hasVal && age !== null && age > C.SENSOR_STALE_MS;
      var lowAlert = hasVal && C.isFiniteNumber(s.low) && d.v < s.low;
      var highAlert = hasVal && C.isFiniteNumber(s.high) && d.v > s.high;
      var classes = ['sensor-card'];
      if (lowAlert) classes.push('alert-low');
      if (highAlert) classes.push('alert-high');
      if (stale) classes.push('stale');
      if (!hasVal) classes.push('no-data');
      var badge = '';
      if (highAlert) badge = '<span class="sc-badge bad">High</span>';
      else if (lowAlert) badge = '<span class="sc-badge bad">Low</span>';
      else if (hasVal && stale) badge = '<span class="sc-badge warn">Stale</span>';
      else if (hasVal) badge = s.type === 'simulated' ? '<span class="sc-badge">Simulated</span>' : '<span class="sc-badge">Live</span>';
      else badge = '<span class="sc-badge">No data</span>';
      var updated = hasVal
        ? (age !== null ? 'Updated ' + C.relativeTime(d.ts, now) : 'Updated')
        : 'No readings yet';
      var limits = [];
      if (C.isFiniteNumber(s.low)) limits.push('Low ' + C.formatValue(s.low));
      if (C.isFiniteNumber(s.high)) limits.push('High ' + C.formatValue(s.high));
      return '<article class="' + classes.join(' ') + '">' +
        '<div class="sc-top"><span class="sc-icon">' + icon(s.icon) + '</span>' + badge + '</div>' +
        '<div class="sc-label">' + esc(s.label) + '</div>' +
        '<div class="sc-value-row"><span class="sc-value">' + (hasVal ? C.formatValue(d.v) : '—') + '</span>' + (s.unit ? '<span class="sc-unit">' + esc(s.unit) + '</span>' : '') + '</div>' +
        '<div class="sc-foot"><span>' + esc(updated) + '</span>' + (limits.length ? '<span class="sc-limits">' + esc(limits.join(' · ')) + '</span>' : '') + '</div>' +
        '</article>';
    }).join('');
    var meta = $('#sensorsMeta');
    if (meta) meta.textContent = latestTs ? 'Updated ' + C.relativeTime(latestTs, now) : 'Waiting for readings';
    updateDiagnostics();
  }

  function updatePumpCountdown() {
    var now = serverNow();
    var pumpId = findPumpControlId();
    var ps = C.pumpStatus(S.state[pumpId], now, (S.config && S.config.pump && S.config.pump.maxRuntimeSec) || C.PUMP_MAX_SEC);
    if (!ps.on) return;
    var count = document.querySelector('[data-pump-count]');
    var fill = document.querySelector('[data-pump-fill]');
    if (count) {
      count.textContent = C.mmss(ps.remainingMs);
      count.classList.toggle('urgent', ps.remainingMs <= 60000);
    }
    if (fill) {
      fill.style.width = Math.max(0, Math.min(100, (ps.remainingMs / ps.totalMs) * 100)).toFixed(1) + '%';
      fill.classList.toggle('urgent', ps.remainingMs <= 60000);
    }
  }

  /* ---------- alerts ---------- */

  function renderAlerts() {
    var active = $('#activeAlerts');
    if (!active) return;
    var now = serverNow();
    var list = S.alerts || [];
    var meta = $('#alertsMeta');
    if (meta) meta.textContent = list.length ? list.length + ' active' : 'All clear';
    if (!list.length) {
      active.innerHTML = '<div class="empty-state">' + icon('shieldCheck') + '<strong>All clear</strong><span>No active alerts. Pump, sensor and connection problems will appear here.</span></div>';
    } else {
      var srcNames = { db: 'controller alert', sensor: 'sensor', system: 'connection' };
      active.innerHTML = list.map(function (a) {
        var ic = a.severity === 'info' ? 'info' : 'alert';
        return '<div class="alert-item ' + a.severity + '">' +
          '<div class="alert-ic">' + icon(ic) + '</div>' +
          '<div class="alert-body">' +
          '<div class="alert-title">' + esc(a.title) + '</div>' +
          '<div class="alert-msg">' + esc(a.message) + '</div>' +
          '<div class="alert-time">' + icon('clock') + esc(C.relativeTime(a.ts, now)) + ' · ' + esc(srcNames[a.source] || a.source) + '</div>' +
          '</div></div>';
      }).join('');
    }

    var logBox = $('#eventLog');
    if (logBox) {
      if (!S.events.length) {
        logBox.innerHTML = '<div class="empty-state">' + icon('history') + '<strong>No recent events</strong><span>Command results, pump safety stops and connection changes will be listed here on this phone.</span></div>';
      } else {
        logBox.innerHTML = S.events.map(function (e) {
          return '<div class="event-item"><span class="event-dot ' + esc(e.sev || 'info') + '"></span>' +
            '<div class="event-body"><div class="event-msg">' + esc(e.msg) + '</div>' +
            '<div class="event-time">' + esc(C.formatDateTime(e.t)) + ' · ' + esc(C.relativeTime(e.t, now)) + '</div></div></div>';
        }).join('');
      }
    }
  }

  /* ---------- history ---------- */

  function historyCacheKey() {
    var h = S.history;
    return [h.sensorId, h.range, Math.floor(serverNow() / 60000)].join('|');
  }

  function renderHistoryPanel() {
    if (!S.config) return;
    var h = S.history;
    var sensors = C.sortSensors(S.config.sensors).filter(function (s) { return s.visible; });
    if (!h.sensorId || !S.config.sensors[h.sensorId]) {
      h.sensorId = sensors.length ? sensors[0].id : null;
    }
    var sensorBox = $('#historySensors');
    if (sensorBox) {
      if (!sensors.length) {
        sensorBox.innerHTML = '<span class="section-meta">No visible sensors in Settings.</span>';
      } else {
        sensorBox.innerHTML = sensors.map(function (s) {
          return '<button type="button" class="chip' + (s.id === h.sensorId ? ' active' : '') + '" data-history-sensor="' + esc(s.id) + '">' + icon(s.icon) + esc(s.label) + '</button>';
        }).join('');
      }
    }
    $$('#historyRanges .chip').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-range') === h.range);
    });
    var sensor = h.sensorId && S.config.sensors[h.sensorId] ? C.sortSensors(S.config.sensors).filter(function (s) { return s.id === h.sensorId; })[0] : null;
    var unit = sensor && sensor.unit ? ' ' + sensor.unit : '';
    var title = $('#chartTitle'); if (title) title.textContent = sensor ? sensor.label : 'History';
    var latest = $('#chartLatest');
    var stats = h.stats;
    if (latest) latest.innerHTML = stats && stats.latest !== null ? esc(C.formatValue(stats.latest)) + '<small>' + esc(unit) + '</small>' : '—';
    var statsBox = $('#chartStats');
    if (statsBox) {
      if (stats && stats.count) {
        statsBox.innerHTML =
          statHtml('Min', C.formatValue(stats.min) + unit) +
          statHtml('Avg', C.formatValue(stats.avg) + unit) +
          statHtml('Max', C.formatValue(stats.max) + unit) +
          statHtml('Samples', String(stats.count));
      } else statsBox.innerHTML = '';
    }
    var loading = $('#chartLoading'), empty = $('#chartEmpty');
    if (loading) loading.hidden = !h.loading;
    if (empty) {
      if (h.loading) { empty.hidden = true; }
      else if (h.error) { empty.hidden = false; empty.textContent = h.error; }
      else if (!h.sensorId) { empty.hidden = false; empty.textContent = 'No visible sensors to chart.'; }
      else if (!h.points.length) { empty.hidden = false; empty.textContent = 'No history in this range yet. The controller records a snapshot every minute.'; }
      else empty.hidden = true;
    }
    var foot = $('#chartFoot');
    if (foot) {
      foot.textContent = h.points.length
        ? RANGES[h.range].label + ' · ' + h.points.length + ' minute samples · local time · kept 30 days'
        : 'History is stored for 30 days and pruned automatically.';
    }
    drawChart();
  }

  function statHtml(label, value) {
    return '<div class="chart-stat"><span>' + esc(label) + '</span><b>' + esc(value) + '</b></div>';
  }

  function loadHistory(force) {
    var h = S.history;
    if (!S.base || !h.sensorId) { renderHistoryPanel(); return; }
    var key = historyCacheKey();
    if (!force && h.loadedKey === key) return;
    var reqId = ++h.reqId;
    h.loading = true; h.error = null;
    renderHistoryPanel();
    var keys = C.historyRangeKeys(serverNow(), RANGES[h.range].minutes);
    var sensorId = h.sensorId;
    var rangeAtRequest = h.range;
    S.base.child('telemetry/history').orderByKey().startAt(keys.startKey).endAt(keys.endKey).once('value')
      .then(function (snap) {
        if (reqId !== h.reqId) return;
        var series = C.buildHistorySeries(snap.val(), sensorId);
        if (h.sensorId === sensorId && h.range === rangeAtRequest) {
          h.points = series.points; h.stats = series.stats;
          h.loadedKey = historyCacheKey();
        }
        h.loading = false;
        renderHistoryPanel();
      })
      .catch(function (err) {
        if (reqId !== h.reqId) return;
        h.loading = false; h.points = []; h.stats = null;
        h.error = 'Could not load history' + (err && err.code === 'PERMISSION_DENIED' ? ': access denied.' : ': ' + (err && err.message ? err.message : 'connection problem.'));
        renderHistoryPanel();
      });
  }

  function axisTime(ts, rangeMinutes) {
    var d = new Date(ts);
    var hm = C.formatClock(ts);
    if (rangeMinutes > 1440) return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm;
    return hm;
  }

  function drawChart() {
    var canvas = $('#historyChart');
    if (!canvas) return;
    var wrap = canvas.parentElement;
    var rect = wrap.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var W = Math.round(rect.width), H = Math.round(rect.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var pts = S.history.points || [];
    var css = getComputedStyle(document.documentElement);
    var accent = (css.getPropertyValue('--accent') || '#22c55e').trim() || '#22c55e';
    var colMuted = (css.getPropertyValue('--muted') || '#8fa89b').trim();
    var colGrid = (css.getPropertyValue('--border') || 'rgba(255,255,255,.1)').trim();
    var colSurface = (css.getPropertyValue('--surface') || '#0e1f18').trim();
    if (!pts.length) return;

    var rangeMin = RANGES[S.history.range].minutes;
    var end = Math.floor(serverNow() / 60000) * 60000;
    var start = end - rangeMin * 60000;
    var padL = 42, padR = 12, padT = 14, padB = 26;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var vals = pts.map(function (p) { return p.v; });
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    if (mx - mn < 1e-9) {
      var padV = Math.max(Math.abs(mx) * 0.1, 1);
      mn -= padV; mx += padV;
    } else {
      var pad2 = (mx - mn) * 0.12;
      mn -= pad2; mx += pad2;
    }
    function px(t) { return padL + ((t - start) / (end - start)) * plotW; }
    function py(v) { return padT + (1 - (v - mn) / (mx - mn)) * plotH; }

    // grid + y labels
    ctx.font = '11px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 1;
    var rows = 4;
    for (var i = 0; i <= rows; i++) {
      var gy = padT + (plotH * i) / rows;
      var gv = mx - ((mx - mn) * i) / rows;
      ctx.strokeStyle = colGrid;
      ctx.beginPath(); ctx.moveTo(padL, Math.round(gy) + 0.5); ctx.lineTo(W - padR, Math.round(gy) + 0.5); ctx.stroke();
      ctx.fillStyle = colMuted;
      ctx.textAlign = 'right';
      ctx.fillText(C.formatValue(gv), padL - 7, gy);
    }

    // x labels
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = colMuted;
    var xTicks = rangeMin >= 1440 ? 3 : 4;
    for (var k = 0; k <= xTicks; k++) {
      var tx = start + ((end - start) * k) / xTicks;
      var label = axisTime(tx, rangeMin);
      if (k === 0) { ctx.textAlign = 'left'; ctx.fillText(label, padL, H - 7); }
      else if (k === xTicks) { ctx.textAlign = 'right'; ctx.fillText(label, W - padR, H - 7); }
      else { ctx.textAlign = 'center'; ctx.fillText(label, px(tx), H - 7); }
    }

    // clip plot area
    ctx.save();
    ctx.beginPath(); ctx.rect(padL, padT - 2, plotW, plotH + 4); ctx.clip();

    // area fill
    var grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, hexToRgba(accent, 0.30));
    grad.addColorStop(1, hexToRgba(accent, 0.0));
    ctx.beginPath();
    ctx.moveTo(px(pts[0].t), padT + plotH);
    pts.forEach(function (p) { ctx.lineTo(px(p.t), py(p.v)); });
    ctx.lineTo(px(pts[pts.length - 1].t), padT + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // line
    ctx.beginPath();
    pts.forEach(function (p, idx) { if (idx === 0) ctx.moveTo(px(p.t), py(p.v)); else ctx.lineTo(px(p.t), py(p.v)); });
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // dots for sparse series
    if (pts.length <= 48) {
      pts.forEach(function (p) {
        ctx.beginPath(); ctx.arc(px(p.t), py(p.v), 3, 0, Math.PI * 2);
        ctx.fillStyle = accent; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = colSurface; ctx.stroke();
      });
    }

    // highlight latest point
    var last = pts[pts.length - 1];
    var lx = px(last.t), ly = py(last.v);
    ctx.beginPath(); ctx.arc(lx, ly, 5.5, 0, Math.PI * 2); ctx.fillStyle = accent; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = colSurface; ctx.stroke();
    ctx.restore();
  }

  function hexToRgba(hex, alpha) {
    var m = /^#([0-9a-fA-F]{6})$/.exec(hex || '');
    if (!m) return 'rgba(34,197,94,' + alpha + ')';
    var n = parseInt(m[1], 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  function pruneHistoryIfNeeded() {
    if (!S.base || !S.farmKey || S.pruneTried) return;
    var key = 'sadrial.prune.' + S.farmKey;
    var last = 0;
    try { last = Number(localStorage.getItem(key) || 0); } catch (e) { last = 0; }
    if (Date.now() - last < 12 * 3600 * 1000) return;
    S.pruneTried = true;
    try { localStorage.setItem(key, String(Date.now())); } catch (e) { /* ignore */ }
    var cutoff = C.pruneCutoffKey(serverNow());
    var historyRef = S.base.child('telemetry/history');
    var removed = 0;
    var MAX_PAGES = 25, PAGE = 200;
    function nextPage(page) {
      if (page >= MAX_PAGES) return Promise.resolve();
      return historyRef.orderByKey().endAt(cutoff).limitToFirst(PAGE).once('value').then(function (snap) {
        var val = snap.val();
        if (!val || typeof val !== 'object') return;
        var keys = Object.keys(val).filter(function (k) { return /^[0-9]{13}$/.test(k) && k <= cutoff; });
        if (!keys.length) return;
        return Promise.all(keys.map(function (k) { return historyRef.child(k).remove(); })).then(function () {
          removed += keys.length;
          if (keys.length < PAGE) return;
          return nextPage(page + 1);
        });
      });
    }
    nextPage(0).then(function () {
      if (removed > 0) console.log('[Sadrial] removed ' + removed + ' history buckets older than 30 days');
    }).catch(function (err) {
      console.warn('[Sadrial] history prune skipped:', err && err.message ? err.message : err);
    });
  }

  function updateDiagnostics() {
    var grid = $('#diagGrid');
    if (!grid) return;
    var now = serverNow();
    var d = S.device || {};
    var st = S.status || {};
    var online = st.code === 'online';
    var rssi = C.isFiniteNumber(d.rssi) ? d.rssi : null;
    var rssiLabel = rssi === null ? '—' : rssi + ' dBm';
    var rssiCls = rssi === null ? '' : rssi >= -60 ? 'good' : rssi >= -72 ? 'warn' : 'bad';
    var heap = C.isFiniteNumber(d.heap) ? d.heap : null;
    var minHeap = C.isFiniteNumber(d.minHeap) ? d.minHeap : null;
    var heapCls = heap === null ? '' : heap >= 15000 ? 'good' : heap >= 10000 ? 'warn' : 'bad';
    var minCls = minHeap === null ? '' : minHeap >= 10000 ? 'good' : minHeap >= 6000 ? 'warn' : 'bad';
    var ip = d.ip && d.ip !== '0.0.0.0' ? d.ip : null;
    grid.innerHTML =
      diagItem('Controller', d.lastSeen ? (online ? 'Online' : 'Offline') : 'Not seen yet', d.lastSeen ? (online ? 'good' : 'bad') : 'warn') +
      diagItem('Last heartbeat', d.lastSeen ? C.relativeTime(d.lastSeen, now) : '—', online ? '' : 'warn') +
      diagItem('Device IP', ip || '—', '') +
      diagItem('WiFi signal', rssiLabel, rssiCls) +
      diagItem('Free heap', heap === null ? '—' : (heap / 1024).toFixed(1) + ' KB', heapCls) +
      diagItem('Lowest heap', minHeap === null ? '—' : (minHeap / 1024).toFixed(1) + ' KB', minCls) +
      diagItem('Firmware', d.fw || '—', '') +
      diagItem('Cloud link', S.firebaseConnected ? 'Connected' : 'Offline', S.firebaseConnected ? 'good' : 'bad') +
      diagItem('Local page', ip ? 'http://' + ip + '/' : '—', '');
  }

  function diagItem(label, value, cls) {
    return '<div class="diag-item' + (cls ? ' ' + cls : '') + '"><span>' + esc(label) + '</span><b>' + esc(value) + '</b></div>';
  }

  /* ---------- settings ---------- */

  function cloneJson(obj) { return JSON.parse(JSON.stringify(obj)); }

  function buildSettingsDraft() {
    var cfg = S.config || C.defaultConfig();
    S.settings = {
      controls: cloneJson(cfg.controls),
      sensors: cloneJson(cfg.sensors || {}),
      controlsDirty: false,
      sensorsDirty: false,
      controlsSaved: false,
      sensorsSaved: false,
      controlsError: '',
      sensorsError: '',
      showKey: false
    };
    S.settingsTouched = false;
  }

  function iconOptions(list, selected) {
    var opts = list.slice();
    if (selected && opts.indexOf(selected) === -1) opts.push(selected);
    return opts.map(function (v) {
      return '<option value="' + esc(v) + '"' + (v === selected ? ' selected' : '') + '>' + esc(v.charAt(0).toUpperCase() + v.slice(1)) + '</option>';
    }).join('');
  }

  function renderSettings() {
    var box = $('#settingsContent');
    if (!box || !S.config) return;
    if (!S.settings) buildSettingsDraft();
    var set = S.settings;
    var cfg = S.config;
    var ui = cfg.ui;
    var controlRows = C.sortControls(set.controls).map(function (r) {
      return '<div class="edit-row" data-control-id="' + r.id + '">' +
        '<span class="edit-ic" data-control-ic>' + icon(r.icon) + '</span>' +
        '<div class="edit-fields control-fields">' +
        '<label class="mini-label">Name<input class="input" data-rfield="label" maxlength="40" value="' + esc(r.label) + '" autocomplete="off"></label>' +
        '<label class="mini-label">Type<select class="input" data-rfield="type">' +
        '<option value="relay"' + (r.type === 'relay' ? ' selected' : '') + '>Relay</option>' +
        '<option value="led"' + (r.type === 'led' ? ' selected' : '') + '>LED</option>' +
        '<option value="switch"' + (r.type === 'switch' ? ' selected' : '') + '>Switch</option>' +
        '<option value="pump"' + (r.type === 'pump' ? ' selected' : '') + '>Pump</option>' +
        '</select></label>' +
        '<label class="mini-label">Pin<input class="input" type="number" inputmode="numeric" min="0" max="17" data-rfield="pin" value="' + esc(r.pin) + '"></label>' +
        '<label class="mini-label">Icon<select class="input" data-rfield="icon">' + iconOptions(CONTROL_ICONS, r.icon) + '</select></label>' +
        '<label class="mini-label">Order<input class="input" type="number" inputmode="numeric" min="1" max="100" data-rfield="order" value="' + esc(r.order) + '"></label>' +
        '<label class="check"><input type="checkbox" data-rfield="visible"' + (r.visible ? ' checked' : '') + '><span>Show</span></label>' +
        '</div>' +
        '<div class="edit-extra"><span class="id-tag">' + esc(r.id) + ' · GPIO' + r.pin + ' · ' + esc(r.type) + '</span>' +
        '<button type="button" class="icon-btn tiny danger" data-action="remove-control" data-id="' + esc(r.id) + '" aria-label="Remove ' + esc(r.label) + '" title="Remove control">' + icon('trash') + '</button>' +
        '</div>' +
        '</div>';
    }).join('');

    var sensorRows = C.sortSensors(set.sensors).map(function (s) {
      return '<div class="edit-row" data-sensor-id="' + esc(s.id) + '">' +
        '<span class="edit-ic" data-sensor-ic>' + icon(s.icon) + '</span>' +
        '<div class="edit-fields sensor-fields">' +
        '<label class="mini-label">Name<input class="input" data-sfield="label" maxlength="40" value="' + esc(s.label) + '" autocomplete="off"></label>' +
        '<label class="mini-label">Unit<input class="input" data-sfield="unit" maxlength="12" value="' + esc(s.unit) + '" autocomplete="off"></label>' +
        '<label class="mini-label">Icon<select class="input" data-sfield="icon">' + iconOptions(SENSOR_ICONS, s.icon) + '</select></label>' +
        '<label class="mini-label">Order<input class="input" type="number" inputmode="numeric" min="1" max="50" data-sfield="order" value="' + esc(s.order) + '"></label>' +
        '<label class="mini-label">Low<input class="input" type="number" inputmode="decimal" step="any" data-sfield="low" value="' + (s.low !== undefined && s.low !== null ? esc(s.low) : '') + '" placeholder="—"></label>' +
        '<label class="mini-label">High<input class="input" type="number" inputmode="decimal" step="any" data-sfield="high" value="' + (s.high !== undefined && s.high !== null ? esc(s.high) : '') + '" placeholder="—"></label>' +
        '</div>' +
        '<div class="edit-extra">' +
        '<label class="check"><input type="checkbox" data-sfield="visible"' + (s.visible ? ' checked' : '') + '><span>Show on dashboard</span></label>' +
        '<span class="id-tag">' + esc(s.id) + (s.type === 'simulated' ? ' · simulated' : s.type ? ' · ' + esc(s.type) : '') + '</span>' +
        '<button type="button" class="icon-btn tiny danger" data-action="remove-sensor" data-id="' + esc(s.id) + '" aria-label="Remove ' + esc(s.label) + '" title="Remove sensor">' + icon('trash') + '</button>' +
        '</div>' +
        '</div>';
    }).join('');

    var controlHint = set.controlsError ? '<span class="save-hint" id="controlHint">' + esc(set.controlsError) + '</span>'
      : set.controlsDirty ? '<span class="save-hint" id="controlHint">Unsaved changes</span>'
        : set.controlsSaved ? '<span class="save-hint ok" id="controlHint">Saved</span>' : '<span class="save-hint" id="controlHint"></span>';
    var sensorHint = set.sensorsError ? '<span class="save-hint" id="sensorHint">' + esc(set.sensorsError) + '</span>'
      : set.sensorsDirty ? '<span class="save-hint" id="sensorHint">Unsaved changes</span>'
        : set.sensorsSaved ? '<span class="save-hint ok" id="sensorHint">Saved</span>' : '<span class="save-hint" id="sensorHint"></span>';

    box.innerHTML =
      /* Appearance */
      '<div class="card settings-card">' +
      '<h3 class="card-title">Appearance</h3>' +
      '<p class="card-desc">Theme and accent color apply to every phone using this farm.</p>' +
      '<div class="appearance-row">' +
      '<div class="segmented" role="group" aria-label="Theme">' +
      themeBtn('dark', ui.theme, 'moon', 'Dark') + themeBtn('light', ui.theme, 'sun', 'Light') + themeBtn('system', ui.theme, 'monitor', 'System') +
      '</div>' +
      '<div class="swatches" role="group" aria-label="Accent color">' +
      ACCENT_PRESETS.map(function (c) {
        return '<button type="button" class="swatch' + (ui.accent.toLowerCase() === c ? ' active' : '') + '" style="--sw:' + c + '" data-accent="' + c + '" aria-label="Accent color ' + c + '"></button>';
      }).join('') +
      '<label class="swatch custom" title="Custom color" style="--sw:#64748b"><input type="color" id="accentCustom" value="' + esc(ui.accent) + '" aria-label="Custom accent color"></label>' +
      '</div>' +
      '</div>' +
      '</div>' +

      /* Controls */
      '<div class="card settings-card">' +
      '<h3 class="card-title">Controls</h3>' +
      '<p class="card-desc">Rename, reorder, pick an icon or hide dashboard controls. The physical wiring and safety rules never change.</p>' +
      '<div class="edit-list" id="editControls">' + controlRows + '</div>' +
      '<div class="set-actions"><button type="button" class="btn primary" id="btnSaveControls">Save controls</button>' + controlHint +
      (set.controlsDirty ? '<button type="button" class="btn ghost small" id="btnDiscardControls">Discard</button>' : '') + '</div>' +
      '</div>' +

      /* Add new control */
      '<div class="add-sensor">' +
      '<label class="mini-label">New control ID<input class="input" data-new="id" placeholder="e.g. relay5" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false"></label>' +
      '<label class="mini-label">Name<input class="input" data-new="label" placeholder="e.g. Garden Light" maxlength="40" autocomplete="off"></label>' +
      '<label class="mini-label">Type<select class="input" data-new="type">' +
      '<option value="relay">Relay</option>' +
      '<option value="led">LED</option>' +
      '<option value="switch">Switch</option>' +
      '<option value="pump">Pump</option>' +
      '</select></label>' +
      '<label class="mini-label">Pin<input class="input" data-new="pin" type="number" inputmode="numeric" min="0" max="17" placeholder="e.g. 14"></label>' +
      '<button type="button" class="btn" id="btnAddControl">' + icon('plus') + 'Add</button>' +
      '</div>' +

      /* Sensors */
      '<div class="card settings-card">' +
      '<h3 class="card-title">Sensors</h3>' +
      '<p class="card-desc">Sensor cards are generated from this list. Values appear when the controller sends them. The default sensors currently show simulated readings until real probes are connected.</p>' +
      '<div class="edit-list" id="editSensors">' + (sensorRows || '<div class="empty-state">' + icon('gauge') + '<strong>No sensors configured</strong><span>Add a sensor slot below or save with none.</span></div>') + '</div>' +
      '<div class="add-sensor">' +
      '<label class="mini-label">New sensor ID<input class="input" data-new="id" placeholder="e.g. co2" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false"></label>' +
      '<label class="mini-label">Name<input class="input" data-new="label" placeholder="CO₂ level" maxlength="40" autocomplete="off"></label>' +
      '<label class="mini-label">Unit<input class="input" data-new="unit" placeholder="ppm" maxlength="12" autocomplete="off"></label>' +
      '<button type="button" class="btn" id="btnAddSensor">' + icon('plus') + 'Add</button>' +
      '</div>' +
      '<div class="set-actions"><button type="button" class="btn primary" id="btnSaveSensors">Save sensors</button>' + sensorHint +
      (set.sensorsDirty ? '<button type="button" class="btn ghost small" id="btnDiscardSensors">Discard</button>' : '') + '</div>' +
      '</div>' +

      /* Pump safety */
      '<div class="card settings-card">' +
      '<h3 class="card-title">Pump safety</h3>' +
      '<div class="pump-facts">' +
      '<div class="pump-fact">' + icon('clock') + '<div><strong>Maximum continuous run: 5 minutes (300 seconds).</strong> The controller stops the pump by itself and raises an alert.</div></div>' +
      '<div class="pump-fact">' + icon('lock') + '<div><strong>Fixed limit.</strong> It cannot be disabled or extended from the app.</div></div>' +
      '<div class="pump-fact">' + icon('alert') + '<div><strong>Fresh commands only.</strong> Remote ON commands older than 30 seconds are rejected; OFF always works.</div></div>' +
      '<div class="pump-fact">' + icon('shieldCheck') + '<div><strong>Safe power loss.</strong> After a reboot every control starts OFF and the pump never restarts by itself.</div></div>' +
      '</div>' +
      '</div>' +

      /* Diagnostics */
      '<div class="card settings-card">' +
      '<h3 class="card-title">Controller diagnostics</h3>' +
      '<p class="card-desc">Live health data sent by the ESP8266 with every heartbeat.</p>' +
      '<div class="diag-grid" id="diagGrid"></div>' +
      '</div>' +

      /* Connection */
      '<div class="card settings-card">' +
      '<h3 class="card-title">Connection &amp; farm key</h3>' +
      '<p class="card-desc">Anyone with this key can control the farm. Share it only with trusted people.</p>' +
      '<div class="key-display"><code class="key-code" id="keyCode">' + esc(set.showKey ? S.farmKey : C.maskFarmKey(S.farmKey)) + '</code>' +
      '<button type="button" class="icon-btn soft" id="btnRevealKey" aria-label="' + (set.showKey ? 'Hide farm key' : 'Show farm key') + '" title="' + (set.showKey ? 'Hide key' : 'Show key') + '">' + icon(set.showKey ? 'eyeOff' : 'eye') + '</button>' +
      '<button type="button" class="icon-btn soft" id="btnCopyKey" aria-label="Copy farm key" title="Copy farm key">' + icon('copy') + '</button></div>' +
      '<p class="settings-note"><strong>Local fallback:</strong> ' + (S.device && S.device.ip && S.device.ip !== '0.0.0.0'
        ? 'on the farm WiFi open <b>http://' + esc(S.device.ip) + '/</b> in any browser to control the board without internet.'
        : 'the board IP address appears here once the controller checks in.') + '</p>' +
      '<div class="settings-actions-row">' +
      '<button type="button" class="btn" id="btnForceReconcile">' + icon('refresh') + 'Force Reconcile</button>' +
      '<button type="button" class="btn" id="btnSyncCloud">' + icon('refresh') + 'Sync from Cloud</button>' +
      '<button type="button" class="btn" id="btnResetConfig">' + icon('refresh') + 'Reset settings</button>' +
      '<button type="button" class="btn danger" id="btnChangeKey">' + icon('x') + 'Change farm key</button>' +
      '</div>' +
      '</div>' +

      /* Help Guide */
      '<div class="card settings-card">' +
      '<h3 class="card-title">Help Guide</h3>' +
      '<p class="card-desc">Step-by-step setup for your Sadrial Farm controller.</p>' +
      '<div class="help-steps">' +
      '<div class="help-step">' +
      '<div class="help-step-num">1</div>' +
      '<div class="help-step-content">' +
      '<strong>Hardware Wiring:</strong>' +
      '<ul>' +
      '<li><strong>D4 / GPIO2</strong> → Built-in LED (active LOW)</li>' +
      '<li><strong>D5 / GPIO14</strong> → Relay: Lights</li>' +
      '<li><strong>D6 / GPIO12</strong> → Relay: Fans</li>' +
      '<li><strong>D7 / GPIO13</strong> → Relay: Bruder Heater</li>' +
      '<li><strong>D8 / GPIO15</strong> → Relay: Water Pump</li>' +
      '<li><strong>D0 / GPIO16</strong> → DHT11 Sensor (Temp + Humidity)</li>' +
      '<li>Relay ON = HIGH, Relay OFF = LOW</li>' +
      '<li>LED ON = LOW, LED OFF = HIGH</li>' +
      '</ul>' +
      '</div>' +
      '</div>' +
      '<div class="help-step">' +
      '<div class="help-step-num">2</div>' +
      '<div class="help-step-content">' +
      '<strong>WiFi Setup:</strong>' +
      '<ul>' +
      '<li>Power on the ESP8266</li>' +
      '<li>Connect to WiFi AP: <strong>SadrialFarm-Setup</strong></li>' +
      '<li>Password: <strong>12345678</strong></li>' +
      '<li>Open: <strong>http://192.168.4.1</strong></li>' +
      '<li>Enter your home WiFi name and password</li>' +
      '<li>ESP will connect and get an IP address</li>' +
      '</ul>' +
      '</div>' +
      '</div>' +
      '<div class="help-step">' +
      '<div class="help-step-num">3</div>' +
      '<div class="help-step-content">' +
      '<strong>Install PWA:</strong>' +
      '<ul>' +
      '<li>Open this page in Android Chrome</li>' +
      '<li>Tap menu (⋮) → <strong>Install app</strong> or <strong>Add to Home screen</strong></li>' +
      '<li>The app installs as a standalone icon</li>' +
      '</ul>' +
      '</div>' +
      '</div>' +
      '<div class="help-step">' +
      '<div class="help-step-num">4</div>' +
      '<div class="help-step-content">' +
      '<strong>Connect to Farm:</strong>' +
      '<ul>' +
      '<li>Open the installed PWA</li>' +
      '<li>Enter farm key: <strong>sfk_eabbc8887acdb6334d5f9b6b00586365a4c4ba23</strong></li>' +
      '<li>Tap <strong>Connect to farm</strong></li>' +
      '<li>Controls and sensors will appear</li>' +
      '</ul>' +
      '</div>' +
      '</div>' +
      '<div class="help-step">' +
      '<div class="help-step-num">5</div>' +
      '<div class="help-step-content">' +
      '<strong>Sensors (DHT11 on D0):</strong>' +
      '<ul>' +
      '<li><strong>Temperature:</strong> shown in °C (Celsius)</li>' +
      '<li><strong>Humidity:</strong> shown in % (percentage)</li>' +
      '<li>Readings update every 20 seconds</li>' +
      '<li>If showing "No data", check DHT11 wiring on GPIO16</li>' +
      '</ul>' +
      '</div>' +
      '</div>' +
      '<div class="help-step">' +
      '<div class="help-step-num">6</div>' +
      '<div class="help-step-content">' +
      '<strong>Local Control (no internet):</strong>' +
      '<ul>' +
      '<li>Connect phone to same WiFi as ESP</li>' +
      '<li>Open: <strong>http://<ESP-IP>/</strong></li>' +
      '<li>Controls work without internet</li>' +
      '<li>ESP IP shown in Settings → Controller diagnostics</li>' +
      '</ul>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>' +

      /* About */
      '<div class="card settings-card">' +
      '<h3 class="card-title">About</h3>' +
      '<p class="settings-note"><strong>Sadrial Farm ' + APP_VERSION + '</strong> · private farm control for ESP8266. Runs on the Firebase Spark free plan: static PWA on Firebase Hosting and Realtime Database. No billing account is attached and no email login is needed for farm users.</p>' +
      '<p class="settings-note">Installed as a PWA from Chrome. If the cloud pauses, the app stays on your phone and the board keeps working locally, including its on-board web page.</p>' +
      '</div>';

    updateDiagnostics();
  }

  function themeBtn(value, current, ic, label) {
    return '<button type="button" class="seg-btn' + (current === value ? ' active' : '') + '" data-theme-opt="' + value + '" aria-pressed="' + (current === value ? 'true' : 'false') + '">' + icon(ic) + label + '</button>';
  }

  /* Copy current form values into the settings draft without re-rendering. */
  function readSettingsDom() {
    var set = S.settings;
    if (!set) return;
    $$('#editControls .edit-row').forEach(function (row) {
      var id = row.getAttribute('data-control-id');
      var r = set.controls[id];
      if (!r) return;
      var l = row.querySelector('[data-rfield="label"]'); if (l) r.label = l.value;
      var ic = row.querySelector('[data-rfield="icon"]'); if (ic) r.icon = ic.value;
      var o = row.querySelector('[data-rfield="order"]'); if (o) { var rn = Number(o.value); r.order = isFinite(rn) && o.value !== '' ? rn : NaN; }
      var v = row.querySelector('[data-rfield="visible"]'); if (v) r.visible = v.checked;
      var t = row.querySelector('[data-rfield="type"]'); if (t) r.type = t.value;
      var p = row.querySelector('[data-rfield="pin"]'); if (p) { var pn = Number(p.value); r.pin = isFinite(pn) && pn >= 0 && pn <= 17 ? pn : NaN; }
    });
    $$('#editSensors .edit-row').forEach(function (row) {
      var id = row.getAttribute('data-sensor-id');
      var s = set.sensors[id];
      if (!s) return;
      var l = row.querySelector('[data-sfield="label"]'); if (l) s.label = l.value;
      var u = row.querySelector('[data-sfield="unit"]'); if (u) s.unit = u.value;
      var ic = row.querySelector('[data-sfield="icon"]'); if (ic) s.icon = ic.value;
      var o = row.querySelector('[data-sfield="order"]'); if (o) { var sn = Number(o.value); s.order = isFinite(sn) && o.value !== '' ? sn : NaN; }
      var lo = row.querySelector('[data-sfield="low"]'); if (lo) s.low = lo.value;
      var hi = row.querySelector('[data-sfield="high"]'); if (hi) s.high = hi.value;
      var v = row.querySelector('[data-sfield="visible"]'); if (v) s.visible = v.checked;
    });
  }

  function markSettingsDirty(kind) {
    var set = S.settings;
    if (!set) return;
    S.settingsTouched = true;
    if (kind === 'controls') {
      set.controlsDirty = true; set.controlsSaved = false; set.controlsError = '';
      var hint = $('#controlHint');
      if (hint) { hint.textContent = 'Unsaved changes'; hint.classList.remove('ok'); }
      if (!set.discardShown) { /* Discard button appears on next render */ }
    } else {
      set.sensorsDirty = true; set.sensorsSaved = false; set.sensorsError = '';
      var sh = $('#sensorHint');
      if (sh) { sh.textContent = 'Unsaved changes'; sh.classList.remove('ok'); }
    }
  }

  /* Persist appearance immediately. */
  function saveUi(ui) {
    if (!S.base || !S.config) return;
    var prev = cloneJson(S.config.ui);
    var next = { theme: ui.theme, accent: ui.accent };
    S.config.ui = next;
    applyTheme(next);
    var cfg = C.buildConfigForSave({ controls: S.config.controls, sensors: S.config.sensors, pump: S.config.pump, ui: next });
    S.base.child('config').set(cfg).then(function () {
      // The listener will refresh S.config; re-render only if needed.
      if (S.tab === 'settings') {
        $$('#themeSeg .seg-btn, .segmented .seg-btn').forEach(function (b) {
          var active = b.getAttribute('data-theme-opt') === next.theme;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        $$('.swatch[data-accent]').forEach(function (s) { s.classList.toggle('active', s.getAttribute('data-accent') === next.accent); });
      }
    }).catch(function (err) {
      S.config.ui = prev;
      applyTheme(prev);
      toast('Could not save appearance: ' + (err && err.message ? err.message : 'connection problem'), 'error');
      if (S.tab === 'settings') renderSettings();
    });
  }

  function sectionErrorsToText(errors) {
    if (!errors || !errors.length) return 'Could not save settings.';
    return errors.length > 2 ? errors.slice(0, 2).join(' · ') + ' (+' + (errors.length - 2) + ' more)' : errors.join(' · ');
  }

  function saveControlsFromSettings() {
    var set = S.settings;
    if (!set || !S.base || !S.config) return;
    readSettingsDom();
    var cfg = C.buildConfigForSave({ controls: set.controls, sensors: S.config.sensors, pump: S.config.pump, ui: S.config.ui });
    var check = C.validateConfig(cfg);
    if (!check.ok) {
      set.controlsError = sectionErrorsToText(check.errors);
      toast(set.controlsError, 'error');
      renderSettings();
      return;
    }
    set.controlsError = '';
    var btn = $('#btnSaveControls'); if (btn) btn.disabled = true;
    S.base.child('config').set(cfg).then(function () {
      set.controls = cloneJson(cfg.controls);
      set.controlsDirty = false; set.controlsSaved = true;
      S.settingsTouched = !!set.sensorsDirty;
      logEvent('Control settings updated', 'info');
      toast('Controls saved', 'success');
      renderSettings();
    }).catch(function (err) {
      set.controlsError = 'Save failed: ' + (err && err.message ? err.message : 'connection problem');
      toast(set.controlsError, 'error');
      renderSettings();
    });
  }

  function saveSensorsFromSettings() {
    var set = S.settings;
    if (!set || !S.base || !S.config) return;
    readSettingsDom();
    var cfg = C.buildConfigForSave({ controls: S.config.controls, sensors: set.sensors, pump: S.config.pump, ui: S.config.ui });
    var check = C.validateConfig(cfg);
    if (!check.ok) {
      set.sensorsError = sectionErrorsToText(check.errors);
      toast(set.sensorsError, 'error');
      renderSettings();
      return;
    }
    set.sensorsError = '';
    var btn = $('#btnSaveSensors'); if (btn) btn.disabled = true;
    S.base.child('config').set(cfg).then(function () {
      set.sensors = cloneJson(cfg.sensors || {});
      set.sensorsDirty = false; set.sensorsSaved = true;
      S.settingsTouched = !!set.controlsDirty;
      logEvent('Sensor settings updated', 'info');
      toast('Sensors saved', 'success');
      // Keep the currently selected history sensor valid
      if (S.history.sensorId && !set.sensors[S.history.sensorId]) {
        S.history.sensorId = null; S.history.loadedKey = ''; S.history.points = []; S.history.stats = null;
      }
      renderSettings();
    }).catch(function (err) {
      set.sensorsError = 'Save failed: ' + (err && err.message ? err.message : 'connection problem');
      toast(set.sensorsError, 'error');
      renderSettings();
    });
  }

  function addSensorFromSettings() {
    var set = S.settings;
    if (!set) return;
    readSettingsDom();
    var idEl = $('[data-new="id"]'), labelEl = $('[data-new="label"]'), unitEl = $('[data-new="unit"]');
    var id = (idEl && idEl.value || '').trim();
    var label = (labelEl && labelEl.value || '').trim();
    var unit = (unitEl && unitEl.value || '').trim();
    if (!C.SENSOR_ID_RE.test(id)) { toast('Sensor ID must start with a letter and use only letters, numbers and _ (max 20).', 'error'); return; }
    if (set.sensors[id]) { toast('A sensor with ID "' + id + '" already exists.', 'error'); return; }
    if (Object.keys(set.sensors).length >= C.MAX_SENSORS) { toast('Maximum ' + C.MAX_SENSORS + ' sensors reached.', 'error'); return; }
    if (!label) { toast('Enter a name for the new sensor.', 'error'); return; }
    if (label.length > 40) label = label.slice(0, 40);
    if (unit.length > 12) unit = unit.slice(0, 12);
    var maxOrder = 0;
    Object.keys(set.sensors).forEach(function (k) { var o = Number(set.sensors[k].order) || 0; if (o > maxOrder) maxOrder = o; });
    set.sensors[id] = { label: label, unit: unit, order: Math.min(50, maxOrder + 1), icon: 'gauge', visible: true, type: 'custom' };
    set.sensorsDirty = true; set.sensorsSaved = false; set.sensorsError = '';
    S.settingsTouched = true;
    toast('Sensor slot added — press Save sensors to apply', 'info');
    renderSettings();
  }

  function removeSensorFromSettings(id) {
    var set = S.settings;
    if (!set) return;
    readSettingsDom();
    var s = set.sensors[id];
    if (!s) return;
    if (!window.confirm('Remove sensor "' + s.label + '" from the dashboard settings?')) return;
    delete set.sensors[id];
    set.sensorsDirty = true; set.sensorsSaved = false; set.sensorsError = '';
    S.settingsTouched = true;
    renderSettings();
  }

  function addControlFromSettings() {
    var set = S.settings;
    if (!set) return;
    readSettingsDom();
    var idEl = $('[data-new="id"]'), labelEl = $('[data-new="label"]'), typeEl = $('[data-new="type"]'), pinEl = $('[data-new="pin"]');
    var id = (idEl && idEl.value || '').trim();
    var label = (labelEl && labelEl.value || '').trim();
    var type = (typeEl && typeEl.value || 'relay').trim();
    var pin = Number(pinEl && pinEl.value || '');
    if (!C.CONTROL_ID_RE.test(id)) { toast('Control ID must start with a letter and use only letters, numbers and _ (max 20).', 'error'); return; }
    if (set.controls[id]) { toast('A control with ID "' + id + '" already exists.', 'error'); return; }
    if (Object.keys(set.controls).length >= C.MAX_CONTROLS) { toast('Maximum ' + C.MAX_CONTROLS + ' controls reached.', 'error'); return; }
    if (!label) { toast('Enter a name for the new control.', 'error'); return; }
    if (label.length > 40) label = label.slice(0, 40);
    if (!C.CONTROL_TYPE_RE.test(type)) { toast('Invalid control type.', 'error'); return; }
    if (!C.isFiniteNumber(pin) || pin < 0 || pin > 17) { toast('Pin must be a number between 0 and 17.', 'error'); return; }
    // Check for duplicate pin
    Object.keys(set.controls).forEach(function (k) {
      if (set.controls[k].pin === pin) { toast('GPIO ' + pin + ' is already used by "' + set.controls[k].label + '".', 'error'); throw new Error('dup pin'); }
    });
    var maxOrder = 0;
    Object.keys(set.controls).forEach(function (k) { var o = Number(set.controls[k].order) || 0; if (o > maxOrder) maxOrder = o; });
    set.controls[id] = { label: label, type: type, pin: pin, icon: 'gauge', order: Math.min(100, maxOrder + 1), visible: true };
    set.controlsDirty = true; set.controlsSaved = false; set.controlsError = '';
    S.settingsTouched = true;
    toast('Control slot added — press Save controls to apply', 'info');
    renderSettings();
  }

  function removeControlFromSettings(id) {
    var set = S.settings;
    if (!set) return;
    readSettingsDom();
    var c = set.controls[id];
    if (!c) return;
    if (!window.confirm('Remove control "' + c.label + '" from the dashboard settings?')) return;
    delete set.controls[id];
    set.controlsDirty = true; set.controlsSaved = false; set.controlsError = '';
    S.settingsTouched = true;
    renderSettings();
  }

  function discardSettings(kind) {
    var set = S.settings;
    if (!set || !S.config) return;
    if (kind === 'controls') {
      set.controls = cloneJson(S.config.controls);
      set.controlsDirty = false; set.controlsSaved = false; set.controlsError = '';
    } else {
      set.sensors = cloneJson(S.config.sensors || {});
      set.sensorsDirty = false; set.sensorsSaved = false; set.sensorsError = '';
    }
    S.settingsTouched = !!(set.controlsDirty || set.sensorsDirty);
    renderSettings();
  }

  function resetAllSettings() {
    if (!S.base || !S.config) return;
    if (!window.confirm('Reset all control names, icons, sensors and appearance to the defaults? This affects every phone using this farm.')) return;
    var cfg = C.defaultConfig();
    S.base.child('config').set(cfg).then(function () {
      S.config = C.normalizeConfig(cfg);
      applyTheme(S.config.ui);
      buildSettingsDraft();
      logEvent('All settings reset to defaults', 'info');
      toast('Settings reset to defaults', 'success');
      if (S.tab === 'settings') renderSettings();
      renderChrome();
    }).catch(function (err) {
      toast('Reset failed: ' + (err && err.message ? err.message : 'connection problem'), 'error');
    });
  }

  function copyText(text, okMsg) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        toast(ok ? okMsg : 'Could not copy — select and copy manually.', ok ? 'success' : 'error');
      } catch (e) { toast('Could not copy — select and copy manually.', 'error'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg, 'success'); }).catch(fallback);
    } else fallback();
  }

  /* ======================================================================
     Actions, events, ticker, init
     ====================================================================== */

  function setTab(tab, skipHash) {
    if (['controls', 'history', 'alerts', 'settings'].indexOf(tab) === -1) tab = 'controls';
    S.tab = tab;
    if (!skipHash) {
      try { history.replaceState(null, '', '#' + tab); } catch (e) { /* ignore */ }
    }
    renderChrome();
    if (tab === 'controls') { renderControls(); renderSensors(); }
    else if (tab === 'history') { renderHistoryPanel(); loadHistory(false); }
    else if (tab === 'alerts') { renderAlerts(); }
    else if (tab === 'settings') {
      if (!S.settings) buildSettingsDraft();
      renderSettings();
    }
    try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
  }

  function randomCmdId() {
    var bytes = new Uint8Array(8);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else { for (var i = 0; i < 8; i++) bytes[i] = Math.floor(Math.random() * 256); }
    var out = '';
    for (var j = 0; j < 8; j++) out += (bytes[j] < 16 ? '0' : '') + bytes[j].toString(16);
    return out;
  }

  function sendCommand(target, action) {
    if (!S.farmKey || !S.base) return;
    var st = S.status;
    if (!st || !st.canControl) {
      toast(stLockText(st) || 'Controls are locked right now.', 'warn');
      return;
    }
    var cmdId = randomCmdId();
    var ts = Math.round(serverNow());
    var payload;
    try { payload = C.makeCommand(action, ts, cmdId); }
    catch (err) { toast('Could not build command: ' + err.message, 'error'); return; }
    S.pending[target] = { cmdId: cmdId, action: action, sentAtLocal: Date.now(), status: 'PENDING', awaitState: false };
    renderControls();
    S.base.child('desired/' + target).set(payload).catch(function (err) {
      var p = S.pending[target];
      if (p && p.cmdId === cmdId) {
        p.status = 'NOT_CONFIRMED'; p.resolvedAt = Date.now();
        toast('Could not send command: ' + (err && err.message ? err.message : 'connection problem'), 'error');
        renderControls();
      }
    });
  }

  function handleToggle(target, isRetry) {
    if (!S.config || !S.config.controls || !S.config.controls[target]) return;
    var confirmed = S.state[target];
    var curOn = !!(confirmed && confirmed.state === 'ON');
    var p = S.pending[target];
    var action;
    if (isRetry) action = p && p.action ? p.action : (curOn ? 'OFF' : 'ON');
    else action = curOn ? 'OFF' : 'ON';
    sendCommand(target, action);
  }

  function refreshData() {
    if (!S.farmKey) return;
    var btn = $('#btnRefresh');
    if (btn) btn.classList.add('spinning');
    if (S.base) { detachListeners(); bindFarmListeners(); }
    S.history.loadedKey = '';
    refreshStatus();
    renderAll();
    if (S.tab === 'history') loadHistory(true);
    setTimeout(function () {
      if (btn) btn.classList.remove('spinning');
      toast('Data refreshed', 'info');
    }, 650);
  }

  function showDiscardIfNeeded(kind) {
    var hintId = kind === 'controls' ? 'controlHint' : 'sensorHint';
    var btnId = kind === 'controls' ? 'btnDiscardControls' : 'btnDiscardSensors';
    if (document.getElementById(btnId)) return;
    var hint = document.getElementById(hintId);
    if (!hint || !hint.parentElement) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn ghost small'; b.id = btnId; b.textContent = 'Discard';
    hint.parentElement.appendChild(b);
  }

  /* Force re-read config from Firebase - used when settings are out of sync */
  function forceReconcile() {
    if (!S.base || !S.farmKey) return;
    toast('Refreshing config from cloud...', 'info');
    S.base.child('config').once('value').then(function (snap) {
      var raw = snap.val();
      if (raw == null) {
        S.config = C.defaultConfig();
      } else {
        S.config = C.normalizeConfig(raw);
        S.configLoaded = true;
        applyTheme(S.config.ui);
      }
      S.configLoaded = true;
      buildSettingsDraft();
      renderAll();
      renderSettings();
      toast('Config synced from cloud', 'success');
    }).catch(function (err) {
      toast('Sync failed: ' + (err && err.message ? err.message : 'connection error'), 'error');
    });
  }

  function onSettingsFormEvent(e) {
    var t = e.target;
    if (!t || !S.settings || !S.config) return;
    if (t.id === 'accentCustom') {
      if (e.type === 'input') {
        var c = /^#[0-9a-fA-F]{6}$/.test(t.value) ? t.value.toLowerCase() : S.config.ui.accent;
        applyTheme({ theme: S.config.ui.theme, accent: c });
      } else if (e.type === 'change') {
        saveUi({ theme: S.config.ui.theme, accent: t.value.toLowerCase() });
      }
      return;
    }
    if (t.hasAttribute && t.hasAttribute('data-new')) return;
    var controlRow = t.closest ? t.closest('#editControls .edit-row') : null;
    var sensorRow = t.closest ? t.closest('#editSensors .edit-row') : null;
    if (controlRow) {
      readSettingsDom();
      if (t.getAttribute('data-rfield') === 'icon') {
        var r = S.settings.controls[controlRow.getAttribute('data-control-id')];
        var ic = controlRow.querySelector('[data-control-ic]');
        if (ic && r) ic.innerHTML = icon(r.icon);
      }
      markSettingsDirty('controls');
      showDiscardIfNeeded('controls');
    } else if (sensorRow) {
      readSettingsDom();
      if (t.getAttribute('data-sfield') === 'icon') {
        var s = S.settings.sensors[sensorRow.getAttribute('data-sensor-id')];
        var ic2 = sensorRow.querySelector('[data-sensor-ic]');
        if (ic2 && s) ic2.innerHTML = icon(s.icon);
      }
      markSettingsDirty('sensors');
      showDiscardIfNeeded('sensors');
    }
  }

  function onDocumentClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el;

    if ((el = t.closest('[data-tab]'))) { setTab(el.getAttribute('data-tab')); return; }
    if ((el = t.closest('[data-action]'))) {
      var action = el.getAttribute('data-action');
      if (action === 'toggle') { handleToggle(el.getAttribute('data-target'), false); return; }
      if (action === 'retry') { handleToggle(el.getAttribute('data-target'), true); return; }
      if (action === 'remove-sensor') { removeSensorFromSettings(el.getAttribute('data-id')); return; }
      if (action === 'remove-control') { removeControlFromSettings(el.getAttribute('data-id')); return; }
    }
    if ((el = t.closest('[data-history-sensor]'))) {
      var sid = el.getAttribute('data-history-sensor');
      if (S.history.sensorId !== sid) {
        S.history.sensorId = sid; S.history.loadedKey = ''; S.history.points = []; S.history.stats = null;
        renderHistoryPanel(); loadHistory(true);
      }
      return;
    }
    if ((el = t.closest('#historyRanges [data-range]'))) {
      var r = el.getAttribute('data-range');
      if (RANGES[r] && S.history.range !== r) {
        S.history.range = r; S.history.loadedKey = ''; S.history.points = []; S.history.stats = null;
        renderHistoryPanel(); loadHistory(true);
      }
      return;
    }
    if ((el = t.closest('[data-theme-opt]'))) {
      if (S.config) saveUi({ theme: el.getAttribute('data-theme-opt'), accent: S.config.ui.accent });
      return;
    }
    if ((el = t.closest('.swatch[data-accent]'))) {
      if (S.config) saveUi({ theme: S.config.ui.theme, accent: el.getAttribute('data-accent') });
      return;
    }
    if (t.closest('#btnRevealKey')) { readSettingsDom(); S.settings.showKey = !S.settings.showKey; renderSettings(); return; }
    if (t.closest('#btnCopyKey')) { copyText(S.farmKey || '', 'Farm key copied'); return; }
    if (t.closest('#btnSaveControls')) { saveControlsFromSettings(); return; }
    if (t.closest('#btnSaveSensors')) { saveSensorsFromSettings(); return; }
    if (t.closest('#btnDiscardControls')) { readSettingsDom(); discardSettings('controls'); return; }
    if (t.closest('#btnDiscardSensors')) { readSettingsDom(); discardSettings('sensors'); return; }
    if (t.closest('#btnAddSensor')) { addSensorFromSettings(); return; }
    if (t.closest('#btnAddControl')) { addControlFromSettings(); return; }
    if (t.closest('#btnForceReconcile')) { forceReconcile(); return; }
    if (t.closest('#btnSyncCloud')) { forceReconcile(); return; }
    if (t.closest('#btnResetConfig')) { resetAllSettings(); return; }
    if (t.closest('#btnChangeKey')) {
      if (!window.confirm('Remove the farm key from this phone? You will need to enter it again to reconnect.')) return;
      try { localStorage.removeItem(FARM_KEY_STORAGE); } catch (err) { /* ignore */ }
      detachListeners();
      S.farmKey = null; S.base = null;
      try { history.replaceState(null, '', location.pathname + location.search); } catch (err2) { /* ignore */ }
      location.reload();
      return;
    }
    if (t.closest('#btnRefresh')) { refreshData(); return; }
    if (t.closest('#btnUpdateReload')) {
      if (waitingReg && waitingReg.waiting) waitingReg.waiting.postMessage({ type: 'SKIP_WAITING' });
      else location.reload();
      return;
    }
  }

  function verifyAndConnect(rawKey) {
    var res = C.validateFarmKey(rawKey);
    var errEl = $('#setupError');
    if (!res.ok) { errEl.textContent = res.error; errEl.hidden = false; return; }
    errEl.hidden = true; errEl.textContent = '';
    var btn = $('#setupConnectBtn');
    btn.disabled = true; btn.textContent = 'Connecting…';
    var key = res.key;
    var finished = false;
    var timer = null;
    function finish() {
      if (finished) return;
      finished = true;
      if (timer) clearTimeout(timer);
      connectToFarm(key);
    }
    timer = setTimeout(finish, 5000);
    try {
      if (!window.firebase) throw new Error('Firebase SDK not loaded - check internet connection');
      if (!firebase.apps || !firebase.apps.length) {
        try { firebase.initializeApp(window.SADRIAL_FIREBASE_CONFIG); }
        catch (e) { throw new Error('Firebase init failed: ' + (e && e.message ? e.message : 'unknown error')); }
      }
      var testDb = firebase.database();
      testDb.ref('farms/' + key + '/device/lastSeen').once('value').then(function (snap) {
        if (finished) return;
        finished = true;
        if (timer) clearTimeout(timer);
        if (snap.val() === null && snap.key) {
          // Path exists but no data - this is OK, farm key is valid
          connectToFarm(key);
        } else {
          connectToFarm(key);
        }
      }).catch(function (err) {
        if (finished) return;
        finished = true;
        if (timer) clearTimeout(timer);
        var errCode = err && err.code ? err.code : 'unknown';
        var errMsg = err && err.message ? err.message : 'unknown error';
        if (errCode === 'PERMISSION_DENIED') {
          btn.disabled = false; btn.textContent = 'Connect to farm';
          errEl.textContent = 'Permission denied on Firebase. Check: 1) Farm key is correct, 2) Internet connection is active, 3) Firebase project rules allow access. Error: ' + errMsg;
          errEl.hidden = false;
        } else if (errCode === 'PERMISSION_DENIED' || errMsg.includes('permission')) {
          btn.disabled = false; btn.textContent = 'Connect to farm';
          errEl.textContent = 'Firebase permission denied. Check your internet connection and farm key.';
          errEl.hidden = false;
        } else {
          // For other errors (network, CORS, etc.), try to connect anyway
          connectToFarm(key);
        }
      });
    } catch (err) {
      if (timer) clearTimeout(timer);
      btn.disabled = false; btn.textContent = 'Connect to farm';
      errEl.textContent = 'Connection error: ' + (err && err.message ? err.message : 'unknown error');
      errEl.hidden = false;
    }
  }

  /* ---------- ticker ---------- */

  /* Auto-maintenance: detect stale desired commands (older than 2 min where
     state doesn't match) and clear them to prevent stuck switches. */
  function detectAndClearStaleDesired() {
    if (!S.farmKey || !S.base) return;
    var now = Date.now();
    var desired = S.desired || {};
    var state = S.state || {};
    var cleared = false;
    Object.keys(desired).forEach(function (target) {
      var d = desired[target];
      if (!d || typeof d !== 'string') return;
      var parsed = C.parseCommand(d);
      if (!parsed) return;
      var age = now - parsed.ts;
      if (age > C.STALE_DESIRED_MS) {
        var st = state[target];
        var stateMatches = st && st.state === parsed.action;
        if (!stateMatches) {
          /* Stale desired with mismatched state - clear it */
          S.base.child('desired/' + target).set(null).then(function () {
            logEvent('Auto-cleared stale desired command on ' + targetLabel(target), 'info');
          }).catch(function () { /* ignore */ });
          cleared = true;
        }
      }
    });
    return cleared;
  }

  /* Force reconcile: clear all pending commands and desired, re-read state. */
  function forceReconcile() {
    if (!S.farmKey || !S.base) return;
    var now = Date.now();
    var cleared = [];
    Object.keys(S.pending).forEach(function (target) {
      delete S.pending[target];
      cleared.push(target);
    });
    if (S.desired) {
      Object.keys(S.desired).forEach(function (target) {
        S.base.child('desired/' + target).set(null).catch(function () { /* ignore */ });
      });
    }
    if (cleared.length > 0) {
      changed = true;
      logEvent('Force reconcile: cleared ' + cleared.length + ' pending commands', 'info');
      toast('Reconciled: cleared ' + cleared.length + ' stuck commands', 'info');
    }
    renderControls();
    renderChrome();
  }

  function tick() {
    if (!S.farmKey) return;
    var now = serverNow();
    var changed = false;
    Object.keys(S.pending).forEach(function (target) {
      var p = S.pending[target];
      if (!p) return;
      if (p.status === 'PENDING' && Date.now() - p.sentAtLocal >= C.PENDING_TIMEOUT_MS) {
        p.status = 'NOT_CONFIRMED'; p.resolvedAt = Date.now(); changed = true;
        logEvent('Command ' + p.action + ' on ' + targetLabel(target) + ' was not confirmed in time', 'warning');
      } else if (p.status === 'REJECTED' && p.resolvedAt && Date.now() - p.resolvedAt >= 20000) {
        delete S.pending[target]; changed = true;
      } else if (p.status === 'NOT_CONFIRMED' && p.resolvedAt && Date.now() - p.resolvedAt >= 120000) {
        delete S.pending[target]; changed = true;
      }
    });

    /* Auto-maintenance: detect stale desired every 10 seconds */
    if (Math.floor(now / 1000) % 10 === 0) {
      if (detectAndClearStaleDesired()) changed = true;
    }

    var prevCode = S.status ? S.status.code : null;
    var prevSeverity = S.status ? S.status.level : null;
    refreshStatus();
    var codeChanged = !prevCode || prevCode !== S.status.code || prevSeverity !== S.status.level;
    if (changed || codeChanged) {
      renderChrome();
      if (S.tab === 'controls') { renderControls(); renderSensors(); }
      if (S.tab === 'alerts') renderAlerts();
    } else {
      renderChrome();
      updatePumpCountdown();
      updateDeviceSummary(now);
      if (S.tab === 'controls' && Math.floor(now / 1000) % 5 === 0) renderSensors();
      if (S.tab === 'alerts' && Math.floor(now / 1000) % 5 === 0) renderAlerts();
    }
    if (S.tab === 'history' && S.history.sensorId && !S.history.loading) {
      if (S.history.loadedKey !== historyCacheKey()) loadHistory(false);
    }
    if (S.tab === 'settings') updateDiagnostics();
  }

  function updateDeviceSummary(now) {
    var summary = $('#deviceSummary');
    if (!summary || !S.status) return;
    var st = S.status;
    if (st.code === 'online') summary.textContent = 'Controller online · checked ' + C.relativeTime(S.device.lastSeen, now);
    else if (st.code === 'esp-offline') summary.textContent = 'Controller offline';
    else if (st.code === 'no-device') summary.textContent = 'Controller not seen yet';
    else if (st.code === 'cloud-offline') summary.textContent = 'Cloud offline';
    else if (st.code === 'phone-offline') summary.textContent = 'Phone offline';
    else summary.textContent = st.label;
  }

  /* ---------- service worker ---------- */

  var waitingReg = null;

  function showUpdateToast(reg) {
    waitingReg = reg;
    var t = $('#updateToast');
    if (t) t.hidden = false;
  }

  function initServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') return;
    var hadController = !!navigator.serviceWorker.controller;
    var reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || reloading) return;
      reloading = true;
      location.reload();
    });
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      if (reg.waiting && navigator.serviceWorker.controller) showUpdateToast(reg);
      reg.addEventListener('updatefound', function () {
        var installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', function () {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) showUpdateToast(reg);
        });
      });
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') { try { reg.update(); } catch (e) { /* ignore */ } }
      });
    }).catch(function (err) {
      console.warn('[Sadrial] service worker registration failed:', err && err.message ? err.message : err);
    });
  }

  /* ---------- boot ---------- */

  function init() {
    paintStaticIcons();
    var hashTab = (location.hash || '').replace('#', '');
    if (['controls', 'history', 'alerts', 'settings'].indexOf(hashTab) !== -1) S.tab = hashTab;

    document.addEventListener('click', onDocumentClick);
    var settingsBox = $('#settingsContent');
    settingsBox.addEventListener('input', onSettingsFormEvent);
    settingsBox.addEventListener('change', onSettingsFormEvent);

    $('#setupForm').addEventListener('submit', function (e) {
      e.preventDefault();
      verifyAndConnect($('#farmKeyInput').value);
    });
    $('#farmKeyInput').addEventListener('input', function () {
      var errEl = $('#setupError');
      if (errEl && !errEl.hidden) { errEl.hidden = true; errEl.textContent = ''; }
    });
    $('#toggleKeyVis').addEventListener('click', function () {
      var input = $('#farmKeyInput');
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      this.innerHTML = icon(show ? 'eyeOff' : 'eye');
      this.setAttribute('aria-label', show ? 'Hide farm key' : 'Show farm key');
      this.title = show ? 'Hide farm key' : 'Show farm key';
    });

    window.addEventListener('online', function () {
      S.browserOnline = true; refreshStatus(); renderChrome();
      if (S.tab === 'controls') { renderControls(); renderSensors(); }
      if (S.tab === 'alerts') renderAlerts();
    });
    window.addEventListener('offline', function () {
      S.browserOnline = false; refreshStatus(); renderChrome();
      if (S.tab === 'controls') { renderControls(); renderSensors(); }
      if (S.tab === 'alerts') renderAlerts();
    });
    window.addEventListener('hashchange', function () {
      var tab = (location.hash || '').replace('#', '');
      if (tab && tab !== S.tab) setTab(tab, true);
    });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if (S.tab === 'history') drawChart(); }, 140);
    });

    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: light)');
      var onChange = function () { if (S.config && S.config.ui.theme === 'system') applyTheme(S.config.ui); };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }

    var savedKey = null;
    try { savedKey = localStorage.getItem(FARM_KEY_STORAGE); } catch (e) { savedKey = null; }
    if (savedKey) {
      var res = C.validateFarmKey(savedKey);
      if (res.ok) connectToFarm(res.key);
      else { try { localStorage.removeItem(FARM_KEY_STORAGE); } catch (e2) { /* ignore */ } showSetup(); }
    } else {
      showSetup();
    }

    setInterval(tick, 1000);
    initServiceWorker();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
