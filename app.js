'use strict';
(function () {
  const A = window.AstroCalc;
  const $ = (id) => document.getElementById(id);
  const SVGNS = 'http://www.w3.org/2000/svg';
  const COLORS = { conjunction: '#6b7280', sextile: '#2563eb', square: '#dc2626', trine: '#059669', opposition: '#b45309', semisextile: '#7c3aed', quincunx: '#db2777' };
  const showErr = (el, msg) => { el.hidden = !msg; el.textContent = msg || ''; };
  const td = (t, cls) => { const c = document.createElement('td'); c.textContent = t; if (cls) c.className = cls; return c; };
  const dec = (lon) => ((Math.round(lon * 1e4) / 1e4) % 360).toFixed(4);

  const orbBox = $('orbs');
  A.ASPECTS.forEach((x) => {
    const l = document.createElement('label');
    l.textContent = `${x.name} ${x.angle}\u00b0`;
    const i = document.createElement('input');
    i.type = 'number'; i.min = '0'; i.max = '15'; i.step = '0.5'; i.value = x.orb; i.id = 'orb_' + x.name; i.dataset.minor = x.major ? '0' : '1';
    l.appendChild(i); orbBox.appendChild(l);
  });
  function opts() {
    const orbs = {};
    A.ASPECTS.forEach((x) => { const v = parseFloat($('orb_' + x.name).value); if (!Number.isNaN(v)) orbs[x.name] = v; });
    return { orbs, minor: $('minor').checked };
  }

  function conv() {
    try {
      const lon = A.parseLongitude($('cIn').value);
      const z = A.toZodiac(lon);
      $('cDec').textContent = dec(lon) + '\u00b0'; $('cDms').textContent = A.formatLongitude(lon); $('cZod').textContent = z.text; $('cShort').textContent = z.short;
      showErr($('cErr'), '');
    } catch (e) { showErr($('cErr'), e.message); ['cDec', 'cDms', 'cZod', 'cShort'].forEach((id) => { $(id).textContent = '-'; }); }
  }

  function pair() {
    try {
      const a = A.parseLongitude($('pA').value), b = A.parseLongitude($('pB').value);
      const o = opts();
      const sa = parseFloat($('sA').value), sb = parseFloat($('sB').value);
      if (!Number.isNaN(sa) && !Number.isNaN(sb)) { o.speedA = sa; o.speedB = sb; }
      const r = A.findAspect(a, b, o);
      $('pSep').textContent = A.formatDMS(r.separation);
      $('pAsp').textContent = r.aspect ? `${r.aspect} ${r.angle}\u00b0` : 'none';
      $('pOrb').textContent = r.aspect ? `off by ${A.formatDMS(r.deviation, { minutesOnly: true })} of ${r.orbAllowed}\u00b0${r.motion ? ', ' + r.motion : ''}` : 'no aspect within the orbs';
      $('pMid').textContent = A.toZodiac(A.midpoint(a, b)).text;
      showErr($('pErr'), '');
    } catch (e) { showErr($('pErr'), e.message); ['pSep', 'pAsp', 'pMid'].forEach((id) => { $(id).textContent = '-'; }); $('pOrb').textContent = ''; }
  }

  function el(name, attrs, text) {
    const n = document.createElementNS(SVGNS, name);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    if (text != null) n.textContent = text;
    return n;
  }
  // 0 Aries on the left, longitudes increase counterclockwise, as on most chart wheels.
  const pt = (lon, r) => { const t = Math.PI - (lon * Math.PI) / 180; return [200 + r * Math.cos(t), 200 - r * Math.sin(t)]; };
  function wheel(points, pairs) {
    const s = $('wheel'); s.textContent = '';
    s.appendChild(el('circle', { cx: 200, cy: 200, r: 190, fill: '#fff', stroke: '#cbd5e1' }));
    s.appendChild(el('circle', { cx: 200, cy: 200, r: 160, fill: 'none', stroke: '#cbd5e1' }));
    for (let i = 0; i < 12; i++) {
      const [x1, y1] = pt(i * 30, 160), [x2, y2] = pt(i * 30, 190), [tx, ty] = pt(i * 30 + 15, 175);
      s.appendChild(el('line', { x1, y1, x2, y2, stroke: '#cbd5e1' }));
      s.appendChild(el('text', { x: tx, y: ty + 4, 'text-anchor': 'middle', 'font-size': 12, fill: '#475569' }, A.SIGN_ABBR[i]));
    }
    pairs.filter((p) => p.aspect && p.aspect !== 'conjunction').forEach((p) => {
      const a = points.find((x) => x.name === p.a), b = points.find((x) => x.name === p.b);
      const [x1, y1] = pt(a.lon, 120), [x2, y2] = pt(b.lon, 120);
      s.appendChild(el('line', { x1, y1, x2, y2, stroke: COLORS[p.aspect], 'stroke-width': 1.4, opacity: 0.8 }));
    });
    points.forEach((p, i) => {
      const [x, y] = pt(p.lon, 120), [tx, ty] = pt(p.lon, 140 - (i % 2) * 8);
      s.appendChild(el('circle', { cx: x, cy: y, r: 3.5, fill: '#1d4ed8' }));
      s.appendChild(el('text', { x: tx, y: ty + 4, 'text-anchor': 'middle', 'font-size': 10, fill: '#1f2937' }, p.name.slice(0, 3)));
    });
  }

  function grid() {
    const { points, errors } = A.parsePoints($('gIn').value);
    showErr($('gErr'), errors.join('; '));
    const tb = $('gPts').tBodies[0]; tb.textContent = '';
    points.forEach((p) => { const tr = document.createElement('tr'); tr.appendChild(td(p.name)); tr.appendChild(td(dec(p.lon), 'num')); tr.appendChild(td(A.toZodiac(p.lon).text)); tb.appendChild(tr); });
    const pairs = A.aspectGrid(points, opts());
    const ab = $('gAsp').tBodies[0]; ab.textContent = '';
    const found = pairs.filter((p) => p.aspect).sort((x, y) => x.deviation - y.deviation);
    if (!found.length) { const tr = document.createElement('tr'); const c = td('No aspects within the orbs.'); c.colSpan = 4; tr.appendChild(c); ab.appendChild(tr); }
    found.forEach((p) => {
      const tr = document.createElement('tr');
      tr.appendChild(td(`${p.a} and ${p.b}`)); tr.appendChild(td(`${p.aspect} ${p.angle}\u00b0`));
      tr.appendChild(td(A.formatDMS(p.separation, { minutesOnly: true }), 'num')); tr.appendChild(td(A.formatDMS(p.deviation, { minutesOnly: true }), 'num'));
      ab.appendChild(tr);
    });
    wheel(points, pairs);
  }

  $('cIn').addEventListener('input', conv);
  ['pA', 'pB', 'sA', 'sB'].forEach((id) => $(id).addEventListener('input', pair));
  orbBox.addEventListener('input', () => { pair(); grid(); });
  $('minor').addEventListener('change', () => { pair(); grid(); });
  $('gIn').addEventListener('input', grid);
  conv(); pair(); grid();
})();
