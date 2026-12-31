/* Sadrial Farm — core pure helpers.
   Shared by the PWA (browser global SadrialCore) and Node unit tests (module.exports).
   No DOM, no Firebase, no network access in this file. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.SadrialCore = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TARGETS = ['relay1', 'relay2', 'relay3', 'relay4', 'led'];
  var TARGET_ORDER = { relay1: 0, relay2: 1, relay3: 2, relay4: 3, led: 4 };
  var SOURCES = ['app', 'local', 'boot', 'timeout'];
  var PUMP_MAX_SEC = 300;
  var ONLINE_THRESHOLD_MS = 55000;
  var SENSOR_STALE_MS = 30000;
  var PENDING_TIMEOUT_MS = 8000;
  var HISTORY_RETENTION_DAYS = 30;
  var MAX_SENSORS = 16;
  var SENSOR_ID_RE = /^[a-zA-Z][a-zA-Z0-9_]{0,19}$/;
  var HEX_ID_RE = /^[a-f0-9]{8,16}$/;
  var FARM_KEY_RE = /^[A-Za-z0-9_-]{8,80}$/;
  var ACCENT_RE = /^#[0-9a-fA-F]{6}$/;

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function isFiniteNumber(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /* ---------- time formatting ---------- */

  function formatClock(ts) {
    var d = new Date(ts);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function formatDateTime(ts) {
    var d = new Date(ts);
    return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function formatDuration(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    if (s < 60) return s + 's';
    var m = Math.floor(s / 60);
    if (m < 60) return m + 'm ' + (s % 60) + 's';
    var h = Math.floor(m / 60);
    if (h < 24) return h + 'h ' + (m % 60) + 'm';
    var d = Math.floor(h / 24);
    return d + 'd ' + (h % 24) + 'h';
  }

  function relativeTime(ts, now) {
    if (!isFiniteNumber(ts)) return 'never';
    var diff = now - ts;
    if (diff < 0) {
      if (diff > -3000) return 'just now';
      return 'in ' + formatDuration(-diff);
    }
    if (diff < 5000) return 'just now';
    return formatDuration(diff) + ' ago';
  }

  function mmss(ms) {
    var total = Math.max(0, Math.ceil(ms / 1000));
    var m = Math.floor(total / 60);
    var s = total % 60;
    return m + ':' + pad2(s);
  }

  function formatValue(v) {
    if (!isFiniteNumber(v)) return '—';
    var rounded = Math.round(v * 10) / 10;
    if (Math.abs(rounded) >= 1000) return String(Math.round(rounded));
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  }

  /* ---------- commands ---------- */

  function isValidHexId(s) {
    return typeof s === 'string' && HEX_ID_RE.test(s);
  }

  function makeCommand(action, ts, cmdId) {
    if (action !== 'ON' && action !== 'OFF') throw new Error('Invalid action');
    if (!isFiniteNumber(ts) || ts < 1e12 || ts > 9999999999999) throw new Error('Invalid timestamp');
    if (!isValidHexId(cmdId)) throw new Error('Invalid command id');
    return action + '|' + Math.round(ts) + '|' + cmdId;
  }

  function parseCommand(raw) {
    if (typeof raw !== 'string' || raw.length > 64) return null;
    var m = /^(ON|OFF)\|([0-9]{13})\|([a-f0-9]{8,16})$/.exec(raw);
    if (!m) return null;
    return { action: m[1], ts: Number(m[2]), cmdId: m[3] };
  }

  /* ---------- default + normalized config ---------- */

  function defaultConfig() {
    return {
      relays: {
        relay1: { label: 'Lights', order: 1, icon: 'light', visible: true },
        relay2: { label: 'Fans', order: 2, icon: 'fan', visible: true },
        relay3: { label: 'Bruder Heater', order: 3, icon: 'heater', visible: true },
        relay4: { label: 'Water Pump', order: 4, icon: 'pump', visible: true },
        led: { label: 'Status LED', order: 5, icon: 'led', visible: true }
      },
      sensors: {
        temp: { label: 'Temperature', unit: '°C', order: 1, icon: 'thermometer', visible: true, type: 'simulated', low: 15, high: 35 },
        humidity: { label: 'Humidity', unit: '%', order: 2, icon: 'droplet', visible: true, type: 'simulated', low: 30, high: 80 },
        water: { label: 'Water Level', unit: '%', order: 3, icon: 'waves', visible: true, type: 'simulated', low: 25 },
        soil: { label: 'Soil Moisture', unit: '%', order: 4, icon: 'sprout', visible: true, type: 'simulated', low: 30, high: 85 }
      },
      pump: { maxRuntimeSec: PUMP_MAX_SEC },
      ui: { theme: 'dark', accent: '#22c55e' }
    };
  }

  function normalizeRelay(id, raw) {
    var d = defaultConfig().relays[id];
    if (!raw || typeof raw !== 'object') return { label: d.label, order: d.order, icon: d.icon, visible: true };
    return {
      label: typeof raw.label === 'string' && raw.label.length ? raw.label.slice(0, 40) : d.label,
      order: isFiniteNumber(raw.order) ? Math.min(20, Math.max(1, Math.round(raw.order))) : d.order,
      icon: typeof raw.icon === 'string' && raw.icon.length ? raw.icon.slice(0, 24) : d.icon,
      visible: raw.visible !== false
    };
  }

  function normalizeSensor(id, raw) {
    var out = {
      label: raw && typeof raw.label === 'string' && raw.label.length ? raw.label.slice(0, 40) : id,
      unit: raw && typeof raw.unit === 'string' ? raw.unit.slice(0, 12) : '',
      order: raw && isFiniteNumber(raw.order) ? Math.min(50, Math.max(1, Math.round(raw.order))) : 10,
      icon: raw && typeof raw.icon === 'string' && raw.icon.length ? raw.icon.slice(0, 24) : 'gauge',
      visible: !(raw && raw.visible === false)
    };
    if (raw && typeof raw.type === 'string' && raw.type.length) out.type = raw.type.slice(0, 24);
    if (raw && isFiniteNumber(raw.low)) out.low = raw.low;
    if (raw && isFiniteNumber(raw.high)) out.high = raw.high;
    return out;
  }

  function normalizeConfig(raw) {
    var d = defaultConfig();
    if (!raw || typeof raw !== 'object') return d;
    var out = { relays: {}, sensors: {}, pump: { maxRuntimeSec: PUMP_MAX_SEC }, ui: { theme: 'dark', accent: '#22c55e' } };
    TARGETS.forEach(function (id) {
      var def = d.relays[id];
      var r = raw.relays && typeof raw.relays === 'object' ? raw.relays[id] : null;
      out.relays[id] = r ? normalizeRelay(id, r) : { label: def.label, order: def.order, icon: def.icon, visible: true };
    });
    if (raw.sensors && typeof raw.sensors === 'object') {
      Object.keys(raw.sensors).forEach(function (id) {
        if (!SENSOR_ID_RE.test(id) || Object.keys(out.sensors).length >= MAX_SENSORS) return;
        if (raw.sensors[id] && typeof raw.sensors[id] === 'object') out.sensors[id] = normalizeSensor(id, raw.sensors[id]);
      });
    }
    var ui = raw.ui && typeof raw.ui === 'object' ? raw.ui : {};
    out.ui.theme = (ui.theme === 'light' || ui.theme === 'system') ? ui.theme : 'dark';
    out.ui.accent = (typeof ui.accent === 'string' && ACCENT_RE.test(ui.accent)) ? ui.accent.toLowerCase() : '#22c55e';
    if (raw.pump && isFiniteNumber(raw.pump.maxRuntimeSec)) out.pump.maxRuntimeSec = PUMP_MAX_SEC;
    return out;
  }

  /* Build the exact object stored at /config (optional empty sensors omitted). */
  function buildConfigForSave(cfg) {
    var out = { relays: {}, pump: { maxRuntimeSec: PUMP_MAX_SEC }, ui: { theme: 'dark', accent: '#22c55e' } };
    TARGETS.forEach(function (id) {
      var r = (cfg.relays && cfg.relays[id]) || {};
      out.relays[id] = {
        label: String(r.label == null ? '' : r.label).trim().slice(0, 40),
        order: Math.round(Number(r.order)),
        icon: String(r.icon == null ? '' : r.icon).trim().slice(0, 24),
        visible: r.visible !== false
      };
    });
    var sensors = cfg.sensors && typeof cfg.sensors === 'object' ? cfg.sensors : {};
    var ids = Object.keys(sensors);
    if (ids.length) {
      var sOut = {};
      ids.forEach(function (id) {
        var s = sensors[id] || {};
        var entry = {
          label: String(s.label == null ? '' : s.label).trim().slice(0, 40),
          unit: String(s.unit == null ? '' : s.unit).trim().slice(0, 12),
          order: Math.round(Number(s.order)),
          icon: String(s.icon == null ? '' : s.icon).trim().slice(0, 24),
          visible: s.visible !== false
        };
        if (typeof s.type === 'string' && s.type.trim()) entry.type = s.type.trim().slice(0, 24);
        if (s.low !== null && s.low !== undefined && s.low !== '' && isFinite(Number(s.low))) entry.low = Number(s.low);
        if (s.high !== null && s.high !== undefined && s.high !== '' && isFinite(Number(s.high))) entry.high = Number(s.high);
        sOut[id] = entry;
      });
      out.sensors = sOut;
    }
    var ui = cfg.ui || {};
    out.ui = {
      theme: (ui.theme === 'light' || ui.theme === 'system') ? ui.theme : 'dark',
      accent: (typeof ui.accent === 'string' && ACCENT_RE.test(ui.accent)) ? ui.accent.toLowerCase() : '#22c55e'
    };
    return out;
  }

  /* Client-side mirror of the database rules for /config. */
  function validateConfig(cfg) {
    var errors = [];
    if (!cfg || typeof cfg !== 'object') return { ok: false, errors: ['Config is empty'] };
    var relays = cfg.relays || {};
    var relayIds = Object.keys(relays);
    if (relayIds.length !== 5) errors.push('Exactly 5 controls are required');
    TARGETS.forEach(function (id) {
      var r = relays[id];
      if (!r) { errors.push('Missing control: ' + id); return; }
      if (typeof r.label !== 'string' || r.label.length < 1 || r.label.length > 40) errors.push('Control "' + id + '": name must be 1-40 characters');
      if (!isFiniteNumber(r.order) || r.order < 1 || r.order > 20) errors.push('Control "' + id + '": order must be 1-20');
      if (typeof r.icon !== 'string' || r.icon.length < 1 || r.icon.length > 24) errors.push('Control "' + id + '": choose an icon');
      if (typeof r.visible !== 'boolean') errors.push('Control "' + id + '": visibility must be on/off');
      if (Object.keys(r).length !== 4) errors.push('Control "' + id + '": unexpected fields');
    });
    var sensors = cfg.sensors;
    if (sensors !== undefined) {
      if (!sensors || typeof sensors !== 'object') errors.push('Sensors must be an object');
      else {
        var ids = Object.keys(sensors);
        if (ids.length < 1 || ids.length > MAX_SENSORS) errors.push('Keep between 1 and ' + MAX_SENSORS + ' sensors (or hide unused ones)');
        ids.forEach(function (id) {
          var s = sensors[id];
          if (!SENSOR_ID_RE.test(id)) errors.push('Sensor id "' + id + '": use letters, numbers, _ (start with a letter, max 20)');
          if (typeof s.label !== 'string' || s.label.length < 1 || s.label.length > 40) errors.push('Sensor "' + id + '": name must be 1-40 characters');
          if (typeof s.unit !== 'string' || s.unit.length > 12) errors.push('Sensor "' + id + '": unit must be 0-12 characters');
          if (!isFiniteNumber(s.order) || s.order < 1 || s.order > 50) errors.push('Sensor "' + id + '": order must be 1-50');
          if (typeof s.icon !== 'string' || s.icon.length < 1 || s.icon.length > 24) errors.push('Sensor "' + id + '": choose an icon');
          if (typeof s.visible !== 'boolean') errors.push('Sensor "' + id + '": visibility must be on/off');
          if (s.type !== undefined && (typeof s.type !== 'string' || s.type.length > 24)) errors.push('Sensor "' + id + '": type must be max 24 characters');
          if (s.low !== undefined && !isFiniteNumber(s.low)) errors.push('Sensor "' + id + '": low limit must be a number');
          if (s.high !== undefined && !isFiniteNumber(s.high)) errors.push('Sensor "' + id + '": high limit must be a number');
          if (s.low !== undefined && s.high !== undefined && s.low >= s.high) errors.push('Sensor "' + id + '": low limit must be less than high limit');
          if (Object.keys(s).length > 8) errors.push('Sensor "' + id + '": too many fields');
        });
      }
    }
    var pump = cfg.pump || {};
    if (pump.maxRuntimeSec !== PUMP_MAX_SEC || Object.keys(pump).length !== 1) errors.push('Pump limit must stay at 300 seconds');
    var ui = cfg.ui || {};
    if (ui.theme !== 'dark' && ui.theme !== 'light' && ui.theme !== 'system') errors.push('Theme must be dark, light or system');
    if (typeof ui.accent !== 'string' || !ACCENT_RE.test(ui.accent)) errors.push('Accent must be a #rrggbb color');
    if (Object.keys(ui).length !== 2) errors.push('Unexpected appearance fields');
    var expectedTop = sensors === undefined ? 3 : 4;
    if (Object.keys(cfg).length !== expectedTop) errors.push('Unexpected config fields');
    return { ok: errors.length === 0, errors: errors };
  }

  /* ---------- sorting ---------- */

  function sortRelays(relays) {
    return TARGETS.map(function (id) {
      var r = (relays && relays[id]) || {};
      return {
        id: id,
        label: r.label || id,
        order: isFiniteNumber(r.order) ? r.order : TARGET_ORDER[id] + 1,
        icon: r.icon || 'gauge',
        visible: r.visible !== false
      };
    }).sort(function (a, b) {
      return a.order - b.order || TARGET_ORDER[a.id] - TARGET_ORDER[b.id];
    });
  }

  function sortSensors(sensors) {
    var list = [];
    Object.keys(sensors || {}).forEach(function (id) {
      var s = sensors[id] || {};
      list.push({
        id: id,
        label: s.label || id,
        unit: s.unit || '',
        order: isFiniteNumber(s.order) ? s.order : 99,
        icon: s.icon || 'gauge',
        visible: s.visible !== false,
        type: s.type,
        low: s.low,
        high: s.high
      });
    });
    return list.sort(function (a, b) {
      return a.order - b.order || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    });
  }

  /* ---------- farm key ---------- */

  function validateFarmKey(key) {
    var k = typeof key === 'string' ? key.trim() : '';
    if (!k) return { ok: false, error: 'Enter the farm key.' };
    if (!FARM_KEY_RE.test(k)) return { ok: false, error: 'That does not look like a valid farm key. Check for extra spaces or missing characters.' };
    return { ok: true, key: k };
  }

  function maskFarmKey(key) {
    if (typeof key !== 'string' || key.length === 0) return '';
    if (key.length <= 10) return key.slice(0, 2) + '…' + key.slice(-2);
    return key.slice(0, 6) + '…' + key.slice(-4);
  }

  /* ---------- status + alerts ---------- */

  function getEspOnline(device, now, thresholdMs) {
    var limit = isFiniteNumber(thresholdMs) ? thresholdMs : ONLINE_THRESHOLD_MS;
    if (!device || !isFiniteNumber(device.lastSeen)) return false;
    var age = now - device.lastSeen;
    return age <= limit && age >= -15000;
  }

  function getStatus(input) {
    var now = input.now;
    var device = input.device;
    if (input.authError) {
      return { level: 'error', code: 'auth', label: 'Key rejected', canControl: false, age: null };
    }
    if (!input.browserOnline) {
      return { level: 'offline', code: 'phone-offline', label: 'Phone offline', canControl: false, age: null };
    }
    if (!input.firebaseConnected) {
      return {
        level: 'offline', code: 'cloud-offline', label: input.everConnected ? 'Cloud offline' : 'Connecting…',
        canControl: false, age: null
      };
    }
    if (!device || !isFiniteNumber(device.lastSeen)) {
      return { level: 'warning', code: 'no-device', label: 'Controller not seen', canControl: false, age: null };
    }
    var age = now - device.lastSeen;
    if (age <= ONLINE_THRESHOLD_MS && age >= -15000) {
      return { level: 'online', code: 'online', label: 'Online', canControl: true, age: Math.max(0, age) };
    }
    return { level: 'warning', code: 'esp-offline', label: 'Controller offline', canControl: false, age: Math.max(0, age) };
  }

  function pumpStatus(stateEntry, now, maxSec) {
    var totalMs = (isFiniteNumber(maxSec) ? maxSec : PUMP_MAX_SEC) * 1000;
    if (!stateEntry || stateEntry.state !== 'ON' || !isFiniteNumber(stateEntry.ts)) {
      return { on: false, totalMs: totalMs, elapsedMs: 0, remainingMs: 0, expired: false };
    }
    var elapsed = Math.max(0, now - stateEntry.ts);
    var remaining = Math.max(0, totalMs - elapsed);
    return { on: true, totalMs: totalMs, elapsedMs: elapsed, remainingMs: remaining, expired: remaining <= 0 };
  }

  var SEVERITY_RANK = { critical: 0, warning: 1, info: 2 };

  function computeAlerts(input) {
    var now = input.now;
    var status = input.status;
    var device = input.device;
    var live = input.live || {};
    var sensorsCfg = input.sensorsCfg || {};
    var dbAlerts = input.dbAlerts || {};
    var out = [];

    if (status.code === 'phone-offline') {
      out.push({ id: 'sys:phone-offline', severity: 'warning', title: 'Phone is offline', message: 'Controls are locked until this phone reconnects to the internet.', ts: now, source: 'system' });
    } else if (status.code === 'cloud-offline') {
      out.push({
        id: 'sys:cloud-offline', severity: 'critical', title: 'Cloud connection lost',
        message: input.everConnected ? 'Controls are locked while the app cannot reach the cloud.' : 'Connecting to the cloud…',
        ts: now, source: 'system'
      });
    } else if (status.code === 'no-device') {
      out.push({ id: 'sys:no-device', severity: 'info', title: 'Waiting for controller', message: 'No heartbeat has been received from the farm controller yet.', ts: now, source: 'system' });
    } else if (status.code === 'esp-offline') {
      var age = device && isFiniteNumber(device.lastSeen) ? Math.max(0, now - device.lastSeen) : 0;
      out.push({
        id: 'sys:esp-offline', severity: 'critical', title: 'Controller offline',
        message: 'No heartbeat for ' + formatDuration(age) + '. Controls are locked. Local switches on the farm WiFi still work.',
        ts: (device && device.lastSeen) || now, source: 'system'
      });
    }

    Object.keys(dbAlerts).forEach(function (id) {
      var a = dbAlerts[id];
      if (!a || typeof a !== 'object') return;
      var title = a.type === 'pump_timeout' ? 'Pump stopped by safety timer' : 'Controller alert';
      out.push({
        id: 'db:' + id, severity: a.type === 'pump_timeout' ? 'critical' : 'warning',
        title: title, message: String(a.message || ''), ts: isFiniteNumber(a.ts) ? a.ts : now, source: 'db'
      });
    });

    sortSensors(sensorsCfg).forEach(function (s) {
      if (!s.visible) return;
      var d = live[s.id];
      if (!d || !isFiniteNumber(d.v)) return;
      var unit = s.unit ? ' ' + s.unit : '';
      if (isFiniteNumber(s.low) && d.v < s.low) {
        out.push({
          id: 'sensor:' + s.id + ':low', severity: 'warning', title: s.label + ' below limit',
          message: s.label + ' is ' + formatValue(d.v) + unit + ' — below the low limit of ' + formatValue(s.low) + unit + '.',
          ts: isFiniteNumber(d.ts) ? d.ts : now, source: 'sensor'
        });
      }
      if (isFiniteNumber(s.high) && d.v > s.high) {
        out.push({
          id: 'sensor:' + s.id + ':high', severity: 'warning', title: s.label + ' above limit',
          message: s.label + ' is ' + formatValue(d.v) + unit + ' — above the high limit of ' + formatValue(s.high) + unit + '.',
          ts: isFiniteNumber(d.ts) ? d.ts : now, source: 'sensor'
        });
      }
      if (status.code === 'online' && isFiniteNumber(d.ts) && now - d.ts > SENSOR_STALE_MS) {
        out.push({
          id: 'sensor:' + s.id + ':stale', severity: 'warning', title: s.label + ' reading is stale',
          message: 'No new ' + s.label.toLowerCase() + ' reading for ' + formatDuration(now - d.ts) + '.',
          ts: d.ts, source: 'sensor'
        });
      }
    });

    return out.sort(function (a, b) {
      return (SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]) || (b.ts - a.ts);
    });
  }

  /* ---------- history ---------- */

  /* Minute bucket key = epoch milliseconds rounded down to the minute (13 digits). */
  function historyKey(ms) {
    var bucket = Math.floor(ms / 60000) * 60000;
    return String(bucket).padStart(13, '0');
  }

  function historyBucketMs(key) {
    var n = Number(key);
    return isFinite(n) ? n : null;
  }

  function historyRangeKeys(now, rangeMinutes) {
    var end = Math.floor(now / 60000) * 60000;
    var start = end - rangeMinutes * 60000;
    return { startKey: String(start).padStart(13, '0'), endKey: String(end).padStart(13, '0') };
  }

  function buildHistorySeries(historyObj, sensorId) {
    var points = [];
    if (historyObj && typeof historyObj === 'object') {
      Object.keys(historyObj).forEach(function (key) {
        var t = historyBucketMs(key);
        if (t === null) return;
        var bucket = historyObj[key];
        if (!bucket || typeof bucket !== 'object') return;
        var v = bucket[sensorId];
        if (!isFiniteNumber(v)) return;
        points.push({ t: t, v: v });
      });
    }
    points.sort(function (a, b) { return a.t - b.t; });
    var stats = { count: points.length, min: null, max: null, avg: null, latest: null };
    if (points.length) {
      var sum = 0, mn = Infinity, mx = -Infinity;
      points.forEach(function (p) { sum += p.v; if (p.v < mn) mn = p.v; if (p.v > mx) mx = p.v; });
      stats.min = mn; stats.max = mx; stats.avg = sum / points.length; stats.latest = points[points.length - 1].v;
    }
    return { points: points, stats: stats };
  }

  function pruneCutoffKey(now) {
    return historyKey(now - HISTORY_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  }

  /* ---------- labels ---------- */

  function rejectReasonText(reason, action) {
    var r = String(reason || '').toLowerCase();
    if (r === 'expired' || r === 'stale') {
      return action === 'OFF'
        ? 'Command expired before it reached the controller. OFF commands are never expired by the controller.'
        : 'Command expired before it reached the controller (ON commands must be under 30 s old).';
    }
    if (r === 'pump_no_auto_restore') return 'The water pump is never restarted automatically after a reboot.';
    if (r === 'ok') return '';
    if (r === 'already_on' || r === 'already_off') return '';
    return reason ? 'Controller reason: ' + reason : 'Command was rejected by the controller.';
  }

  function ackAppliedText(reason) {
    if (reason === 'already_on') return 'Already on';
    if (reason === 'already_off') return 'Already off';
    if (reason === 'boot_restore') return 'Restored after boot';
    return '';
  }

  return {
    TARGETS: TARGETS,
    TARGET_ORDER: TARGET_ORDER,
    SOURCES: SOURCES,
    PUMP_MAX_SEC: PUMP_MAX_SEC,
    ONLINE_THRESHOLD_MS: ONLINE_THRESHOLD_MS,
    SENSOR_STALE_MS: SENSOR_STALE_MS,
    PENDING_TIMEOUT_MS: PENDING_TIMEOUT_MS,
    HISTORY_RETENTION_DAYS: HISTORY_RETENTION_DAYS,
    MAX_SENSORS: MAX_SENSORS,
    SENSOR_ID_RE: SENSOR_ID_RE,
    isFiniteNumber: isFiniteNumber,
    formatClock: formatClock,
    formatDateTime: formatDateTime,
    formatDuration: formatDuration,
    relativeTime: relativeTime,
    mmss: mmss,
    formatValue: formatValue,
    isValidHexId: isValidHexId,
    makeCommand: makeCommand,
    parseCommand: parseCommand,
    defaultConfig: defaultConfig,
    normalizeConfig: normalizeConfig,
    buildConfigForSave: buildConfigForSave,
    validateConfig: validateConfig,
    sortRelays: sortRelays,
    sortSensors: sortSensors,
    validateFarmKey: validateFarmKey,
    maskFarmKey: maskFarmKey,
    getEspOnline: getEspOnline,
    getStatus: getStatus,
    pumpStatus: pumpStatus,
    computeAlerts: computeAlerts,
    historyKey: historyKey,
    historyBucketMs: historyBucketMs,
    historyRangeKeys: historyRangeKeys,
    buildHistorySeries: buildHistorySeries,
    pruneCutoffKey: pruneCutoffKey,
    rejectReasonText: rejectReasonText,
    ackAppliedText: ackAppliedText
  };
});
