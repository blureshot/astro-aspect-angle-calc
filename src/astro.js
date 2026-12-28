'use strict';
// Ecliptic longitude math: DMS and zodiac notation, angular separation, aspects with orbs.
// No dependencies, works in Node and in the browser (window.AstroCalc).

const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const SIGN_ABBR = ['Ar', 'Ta', 'Ge', 'Cn', 'Le', 'Vi', 'Li', 'Sc', 'Sg', 'Cp', 'Aq', 'Pi'];
const GLYPHS = ['\u2648', '\u2649', '\u264A', '\u264B', '\u264C', '\u264D', '\u264E', '\u264F', '\u2650', '\u2651', '\u2652', '\u2653'];

// Orbs are editable defaults, not a standard: traditions differ.
const ASPECTS = [
  { name: 'conjunction', angle: 0, orb: 8, major: true },
  { name: 'sextile', angle: 60, orb: 4, major: true },
  { name: 'square', angle: 90, orb: 7, major: true },
  { name: 'trine', angle: 120, orb: 7, major: true },
  { name: 'opposition', angle: 180, orb: 8, major: true },
  { name: 'semisextile', angle: 30, orb: 2, major: false },
  { name: 'quincunx', angle: 150, orb: 3, major: false },
];

function norm360(x) {
  const v = Number(x) % 360;
  const r = v < 0 ? v + 360 : v;
  return r === 360 || Object.is(r, -0) ? 0 : r;
}

// Rounds to whole seconds and carries, so 29.99999 gives 30 00 00, never 29 59 60.
function toDMS(deg, opts) {
  const sign = deg < 0 ? -1 : 1;
  let total = Math.round(Math.abs(Number(deg)) * 3600);
  if (opts && opts.minutesOnly) total = Math.round(Math.abs(Number(deg)) * 60) * 60;
  const d = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return { sign, d, m, s };
}

const pad = (n) => String(n).padStart(2, '0');

function formatDMS(deg, opts) {
  const x = toDMS(deg, opts);
  const base = `${x.sign < 0 ? '-' : ''}${x.d}\u00b0${pad(x.m)}'`;
  return opts && opts.minutesOnly ? base : `${base}${pad(x.s)}"`;
}

// Longitude as DMS in 0..360, with the rounding carry wrapped: 359 59 59.9 gives 0 00 00.
function formatLongitude(lon) {
  const total = Math.round(norm360(lon) * 3600) % (360 * 3600);
  return formatDMS(total / 3600);
}

function signIndex(name) {
  const n = String(name).toLowerCase();
  let i = SIGNS.findIndex((s) => s.toLowerCase() === n);
  if (i === -1) i = SIGN_ABBR.findIndex((s) => s.toLowerCase() === n);
  if (i === -1 && n.length >= 3) i = SIGNS.findIndex((s) => s.toLowerCase().startsWith(n));
  if (i === -1) i = GLYPHS.indexOf(name);
  return i;
}

function toZodiac(lon) {
  const L = norm360(lon);
  // Carry rounding across the sign boundary: 29 59 59.6 Leo becomes 0 00 00 Virgo.
  let total = Math.round(L * 3600) % (360 * 3600);
  const idx = Math.floor(total / (30 * 3600));
  total -= idx * 30 * 3600;
  const inSign = total / 3600;
  const x = toDMS(inSign);
  return { sign: SIGNS[idx], abbr: SIGN_ABBR[idx], glyph: GLYPHS[idx], index: idx, degInSign: inSign,
    text: `${x.d}\u00b0${pad(x.m)}'${pad(x.s)}" ${SIGNS[idx]}`, short: `${x.d}${SIGN_ABBR[idx]}${pad(x.m)}` };
}

const NUM = '(\\d+(?:\\.\\d+)?)(?![\\d.])';
// Accepts: 123.456 | 123°27'18" | 123 27 18 | 15°27' Leo | Leo 15°27' | 15 Leo 27 | 15Le27'18
function parseLongitude(input) {
  const s = String(input).trim().replace(/[\u2032\u2019]/g, "'").replace(/[\u2033\u201d]/g, '"').replace(/\s+/g, ' ');
  if (!s) throw new Error('Empty longitude');
  let m;
  const dms = (d, mi, se) => Number(d) + Number(mi || 0) / 60 + Number(se || 0) / 3600;
  const check = (d, mi, se, max) => {
    if (Number(mi || 0) >= 60 || Number(se || 0) >= 60) throw new Error(`Minutes and seconds must be below 60: "${input}"`);
    if (Number(d) > max) throw new Error(`Degrees out of range: "${input}"`);
  };
  if ((m = s.match(new RegExp(`^(-?\\d+(?:\\.\\d+)?)$`)))) return norm360(Number(m[1]));
  if ((m = s.match(new RegExp(`^(-?\\d+(?:\\.\\d+)?)\\s*(?:\u00b0|d|\\s)\\s*${NUM}?\\s*'?\\s*${NUM}?\\s*"?$`, 'i')))) {
    check(Math.abs(m[1]), m[2], m[3], 360);
    const v = dms(Math.abs(m[1]), m[2], m[3]);
    return norm360(m[1].startsWith('-') ? -v : v);
  }
  const SIGN = '([A-Za-z]+|[\u2648-\u2653])';
  const tryZ = (deg, sign, mi, se) => {
    const i = signIndex(sign);
    if (i === -1) throw new Error(`Unknown sign "${sign}"`);
    check(deg, mi, se, 30);
    const v = dms(deg, mi, se);
    if (v >= 30) throw new Error(`Degree within a sign must be below 30: "${input}"`);
    return i * 30 + v;
  };
  // 15°27'18" Leo  |  15 27 Leo
  if ((m = s.match(new RegExp(`^${NUM}\\s*(?:\u00b0|d)?\\s*(?:${NUM}\\s*'?)?\\s*(?:${NUM}\\s*"?)?\\s*${SIGN}$`, 'i')))) return tryZ(m[1], m[4], m[2], m[3]);
  // Leo 15°27'18"
  if ((m = s.match(new RegExp(`^${SIGN}\\s*${NUM}\\s*(?:\u00b0|d)?\\s*(?:${NUM}\\s*'?)?\\s*(?:${NUM}\\s*"?)?$`, 'i')))) return tryZ(m[2], m[1], m[3], m[4]);
  // 15 Leo 27  |  15Le27'18
  if ((m = s.match(new RegExp(`^(\\d+)\\s*\u00b0?\\s*${SIGN}\\s*(\\d+)\\s*'?\\s*(?:(\\d+)\\s*"?)?$`, 'i')))) return tryZ(m[1], m[2], m[3], m[4]);
  throw new Error(`Cannot read longitude "${input}"`);
}

// Shortest arc between two longitudes, 0 to 180.
function separation(a, b) {
  const d = Math.abs(norm360(a) - norm360(b));
  return d > 180 ? 360 - d : d;
}

// Midpoint on the shorter arc.
function midpoint(a, b) {
  const A = norm360(a), B = norm360(b);
  let d = B - A;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return norm360(A + d / 2);
}

function aspectList(opts) {
  const o = opts || {};
  return ASPECTS.filter((x) => o.minor || x.major).map((x) => ({ ...x, orb: o.orbs && o.orbs[x.name] != null ? Number(o.orbs[x.name]) : x.orb }));
}

// speedA/speedB in degrees per day (negative = retrograde) give applying or separating.
function findAspect(a, b, opts) {
  const o = opts || {};
  const sep = separation(a, b);
  let best = null;
  aspectList(o).forEach((asp) => {
    const dev = Math.abs(sep - asp.angle);
    if (dev <= asp.orb + 1e-9 && (!best || dev < best.deviation)) best = { aspect: asp.name, angle: asp.angle, orbAllowed: asp.orb, deviation: dev };
  });
  const out = { separation: sep, aspect: null };
  if (!best) return out;
  Object.assign(out, best, { aspect: best.aspect, strength: best.orbAllowed ? 1 - best.deviation / best.orbAllowed : 1 });
  if (o.speedA != null && o.speedB != null) {
    const dt = 1 / 24;
    const later = Math.abs(separation(a + o.speedA * dt, b + o.speedB * dt) - best.angle);
    out.motion = later < best.deviation - 1e-12 ? 'applying' : later > best.deviation + 1e-12 ? 'separating' : 'stationary';
  }
  return out;
}

// points: [{name, lon}] -> every pair, with the aspect (or null).
function aspectGrid(points, opts) {
  const pairs = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const r = findAspect(points[i].lon, points[j].lon, opts);
      pairs.push({ a: points[i].name, b: points[j].name, ...r });
    }
  }
  return pairs;
}

// "Sun 280.5" | "Moon: 15 Leo 27" | "Mars=12°30' Aries" per line.
function parsePoints(text) {
  const points = [];
  const errors = [];
  String(text).split(/\r?\n/).forEach((raw, i) => {
    const s = raw.replace(/#.*$/, '').trim();
    if (!s) return;
    const sep = s.match(/^([^:=]+?)\s*[:=]\s*(.+)$/);
    if (sep) {
      try { points.push({ name: sep[1].trim(), lon: parseLongitude(sep[2]) }); } catch (e) { errors.push(`Line ${i + 1}: ${e.message}`); }
      return;
    }
    const tok = s.split(' ');
    let lastErr = 'expected "Name longitude"';
    for (let k = 1; k < tok.length; k++) {
      try { points.push({ name: tok.slice(0, k).join(' '), lon: parseLongitude(tok.slice(k).join(' ')) }); return; } catch (e) { lastErr = e.message; }
    }
    errors.push(`Line ${i + 1}: ${lastErr}`);
  });
  return { points, errors };
}

const api = { SIGNS, SIGN_ABBR, GLYPHS, ASPECTS, norm360, toDMS, formatDMS, formatLongitude, toZodiac, parseLongitude, separation, midpoint, aspectList, findAspect, aspectGrid, parsePoints };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.AstroCalc = api;
