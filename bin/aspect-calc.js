#!/usr/bin/env node
'use strict';
const fs = require('fs');
const A = require('../src/astro.js');

const USAGE = `aspect-calc: ecliptic longitude, DMS, zodiac and aspect angle calculator

Usage:
  aspect-calc convert <longitude>          decimal, DMS and zodiac notation
  aspect-calc pair <lonA> <lonB> [--speeds 1.0,0.05] [--minor] [--orb square=6]
  aspect-calc grid <file|-> [--minor] [--orb trine=6] [--json]
                                           file lines: "Name longitude"

Longitude formats: 123.456 | 123°27'18" | 123 27 18 | 15°27' Leo | Leo 15°27' | 15Le27`;

const args = process.argv.slice(2);
const cmd = args.shift();
const opts = { orbs: {} };
let json = false;
const pos = [];
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--minor') opts.minor = true;
  else if (a === '--json') json = true;
  else if (a === '--orb') { const [k, v] = String(args[++i]).split('='); opts.orbs[k] = Number(v); }
  else if (a === '--speeds') { const [x, y] = String(args[++i]).split(',').map(Number); opts.speedA = x; opts.speedB = y; }
  else pos.push(a);
}
const fail = (m) => { console.error(m); process.exit(2); };
const dec = (lon) => ((Math.round(lon * 1e4) / 1e4) % 360).toFixed(4);
const fmt = (lon) => `${dec(lon).padStart(9)}  ${A.formatLongitude(lon).padEnd(12)}  ${A.toZodiac(lon).text}`;
try {
  if (cmd === 'convert') {
    if (!pos.length) fail('Give a longitude.');
    pos.forEach((p) => { const lon = A.parseLongitude(p); const z = A.toZodiac(lon);
      console.log(json ? JSON.stringify({ input: p, lon, dms: A.formatLongitude(lon), zodiac: z.text, short: z.short }) : `${p}  =>  ${fmt(lon)}  (${z.short})`); });
  } else if (cmd === 'pair') {
    if (pos.length < 2) fail('Give two longitudes.');
    const a = A.parseLongitude(pos[0]), b = A.parseLongitude(pos[1]);
    const r = A.findAspect(a, b, opts);
    if (json) console.log(JSON.stringify({ a, b, ...r }));
    else {
      console.log(`A ${fmt(a)}\nB ${fmt(b)}\nSeparation ${A.formatDMS(r.separation)} (${r.separation.toFixed(4)})  Midpoint ${A.toZodiac(A.midpoint(a, b)).text}`);
      console.log(r.aspect ? `Aspect: ${r.aspect} ${r.angle}\u00b0, off by ${A.formatDMS(r.deviation, { minutesOnly: true })} of ${r.orbAllowed}\u00b0 orb${r.motion ? ', ' + r.motion : ''}` : 'No aspect within the orbs.');
    }
  } else if (cmd === 'grid') {
    if (!pos.length) fail('Give a file or "-" for stdin.');
    const { points, errors } = A.parsePoints(fs.readFileSync(pos[0] === '-' ? 0 : pos[0], 'utf8'));
    errors.forEach((e) => console.error(e));
    const pairs = A.aspectGrid(points, opts);
    if (json) console.log(JSON.stringify({ points, pairs: pairs.filter((p) => p.aspect) }, null, 1));
    else {
      points.forEach((p) => console.log(`${p.name.padEnd(12)} ${fmt(p.lon)}`));
      console.log('');
      pairs.filter((p) => p.aspect).sort((x, y) => x.deviation - y.deviation)
        .forEach((p) => console.log(`${(p.a + ' ' + p.aspect + ' ' + p.b).padEnd(34)} orb ${A.formatDMS(p.deviation, { minutesOnly: true })}`));
    }
    if (errors.length) process.exit(1);
  } else { console.log(USAGE); process.exit(cmd ? 0 : 2); }
} catch (e) { fail(e.message); }
