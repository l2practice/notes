/* Free Board geometry: dynamic constructions for school geometry (lower and upper secondary) and graphs.
   A construction is one board item { t: 'geo', x, y, s, lw, fs, c, objs, n }: its objects live in local units, the world
   position is (x + lx * s, y + ly * s), so moving it changes x and y and resizing it changes s, like a picture.
   Objects refer to earlier objects by id and are worked out in order, so dragging a free point moves everything built on it:
     points   pt (free) · on (on a line or circle) · mid · foot · isect · sum (a + b − c) · rot (turned and scaled about a point)
              · refl · cen (centroid g, circumcentre o, orthocentre h, incentre i) · tanpt · cpt (x; y on axes) · p3 (x; y; z)
     lines    seg · line · ray · vec · perp · par · pbis · abis · tan · poly
     curves   circ (centre, point) · circ3 · incirc · ell (half hidden) · cone · cyl · sph · eq (an equation on axes)
     marks    ang (arcs, right angle, value) · ticks on segments (tk) · dashed (d) · helpers (h) · hidden by you (uh)
     axes     axes (Oxy, grid) · axes3 (Oxyz, oblique)
   It patches the Annotation stroke helpers (bboxOf, strokeHit, drawStroke, moveStroke, scaleStroke) for t === 'geo' only. */
(() => {
  'use strict';
  const D2R = Math.PI / 180;

  /* ================= expressions: a small safe parser (no eval) ================= */
  const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: v => 1 / Math.tan(v), sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: v => Math.log10(v), exp: Math.exp,
    asin: Math.asin, acos: Math.acos, atan: Math.atan, arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, floor: Math.floor, sign: Math.sign, tg: Math.tan, cotg: v => 1 / Math.tan(v) };
  function tidy(s){
    return String(s).replace(/[−–]/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi').replace(/√/g, 'sqrt')
      .replace(/²/g, '^2').replace(/³/g, '^3').replace(/(\d),(\d)/g, '$1.$2').replace(/\s+/g, ' ').trim();
  }
  function tokens(s){
    const out = []; let i = 0;
    while (i < s.length){
      const ch = s[i];
      if (ch === ' '){ i++; continue; }
      if (/[0-9.]/.test(ch)){ let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; const v = parseFloat(s.slice(i, j)); if (!isFinite(v)) throw new Error('number'); out.push({ t: 'n', v }); i = j; continue; }
      if (/[a-zA-Z]/.test(ch)){ let j = i; while (j < s.length && /[a-zA-Z]/.test(s[j])) j++; let w = s.slice(i, j).toLowerCase();
        // split runs such as "xy" or "2pix" into known words and single letters
        while (w){ const f = Object.keys(FN).concat(['pi']).sort((a, b) => b.length - a.length).find(k => w.startsWith(k)); if (f){ out.push({ t: 'id', v: f }); w = w.slice(f.length); } else { out.push({ t: 'id', v: w[0] }); w = w.slice(1); } }
        i = j; continue; }
      if ('+-*/^()|'.includes(ch)){ out.push({ t: ch }); i++; continue; }
      throw new Error('Unexpected “' + ch + '”');
    }
    return out;
  }
  function compile(src, vars){
    const tk = tokens(tidy(src)); let p = 0;
    const peek = () => tk[p], next = () => tk[p++], is = t => tk[p] && tk[p].t === t;
    const startsAtom = () => { const q = tk[p]; return q && (q.t === 'n' || q.t === 'id' || q.t === '('); };
    function expr(){ let a = term(); while (is('+') || is('-')){ const o = next().t, b = term(), l = a; a = o === '+' ? (v => l(v) + b(v)) : (v => l(v) - b(v)); } return a; }
    function term(){ let a = unary(); for (;;){
      if (is('*') || is('/')){ const o = next().t, b = unary(), l = a; a = o === '*' ? (v => l(v) * b(v)) : (v => l(v) / b(v)); }
      else if (startsAtom()){ const b = power(), l = a; a = v => l(v) * b(v); }   // 2x, 3(x+1), x sin x
      else return a; } }
    function unary(){ if (is('-')){ next(); const a = unary(); return v => -a(v); } if (is('+')){ next(); return unary(); } return power(); }
    function power(){ const a = atom(); if (is('^')){ next(); const b = unary(); return v => Math.pow(a(v), b(v)); } return a; }
    function atom(){
      const q = next(); if (!q) throw new Error('Incomplete');
      if (q.t === 'n') return () => q.v;
      if (q.t === '('){ const a = expr(); if (!is(')')) throw new Error('Missing )'); next(); return a; }
      if (q.t === '|'){ const a = expr(); if (!is('|')) throw new Error('Missing |'); next(); return v => Math.abs(a(v)); }
      if (q.t === 'id'){
        if (q.v === 'pi') return () => Math.PI;
        if (q.v === 'e' && !vars.includes('e')) return () => Math.E;
        if (FN[q.v]){ const f = FN[q.v]; const a = is('(') ? atom() : power(); return v => f(a(v)); }
        const k = vars.indexOf(q.v); if (k >= 0) return v => v[k];
        throw new Error('Unknown “' + q.v + '”');
      }
      throw new Error('Unexpected “' + q.t + '”');
    }
    const f = expr(); if (p < tk.length) throw new Error('Unexpected “' + (tk[p].v || tk[p].t) + '”');
    return f;
  }
  /* "y = x^2 - 1" → explicit function; "x^2 + y^2 = 9" → implicit F(x, y) = 0; "A(2; 3)" or "(2; 3; 1)" → a point */
  function readInput(text){
    const s = tidy(text);
    const pm = /^([A-Za-z][A-Za-z0-9']*)?\s*\(\s*(-?[\d.]+(?:\/[\d.]+)?)\s*[;,]\s*(-?[\d.]+(?:\/[\d.]+)?)\s*(?:[;,]\s*(-?[\d.]+(?:\/[\d.]+)?))?\s*\)$/.exec(s.replace(/(\d)\.(\d)/g, '$1.$2'));
    if (pm){ const num = t => t.includes('/') ? t.split('/').reduce((a, b) => +a / +b) : +t; return { kind: 'point', name: pm[1] || '', v: [num(pm[2]), num(pm[3])].concat(pm[4] !== undefined ? [num(pm[4])] : []) }; }
    const parts = s.split('='); if (parts.length > 2) throw new Error('Use one “=”');
    if (parts.length === 1){ const f = compile(s, ['x']); return { kind: 'fn', e: s, f }; }
    const L = parts[0].trim(), Rt = parts[1].trim();
    if (/^y$/i.test(L) && !/y/i.test(Rt.replace(/[a-z]{2,}/gi, ''))){ compile(Rt, ['x']); return { kind: 'fn', e: Rt }; }
    if (/^y$/i.test(Rt) && !/y/i.test(L.replace(/[a-z]{2,}/gi, ''))){ compile(L, ['x']); return { kind: 'fn', e: L }; }
    compile('(' + L + ')-(' + Rt + ')', ['x', 'y']); return { kind: 'eq', e: s };
  }

  const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  // x^2 -> x², 2*x -> 2·x, a - b with a real minus sign: the way the textbook prints it
  const pretty = e => String(e).replace(/\^\(?(-?\d+)\)?/g, (m, d) => d.split('').map(c => SUP[c] || c).join('')).replace(/\*/g, '·').replace(/(\S)\s*-\s*/g, '$1 − ').replace(/^-/, '−').replace(/\s*\+\s*/g, ' + ').replace(/\s*=\s*/g, ' = ').replace(/sqrt/g, '√');
  /* ================= vectors ================= */
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y }), mul = (a, k) => ({ x: a.x * k, y: a.y * k });
  const len = a => Math.hypot(a.x, a.y), unit = a => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l }; }, dot = (a, b) => a.x * b.x + a.y * b.y, cross = (a, b) => a.x * b.y - a.y * b.x;
  const isPt = v => v && v.x !== undefined && v.p === undefined;
  const isLine = v => v && v.p && v.dir;
  const isCirc = v => v && v.r !== undefined && v.cx !== undefined;
  function lineV(a, b, ext){ return { p: a, q: b, dir: sub(b, a), ext }; }
  function circum(a, b, c){
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)); if (Math.abs(d) < 1e-9) return null;
    const A = a.x * a.x + a.y * a.y, B = b.x * b.x + b.y * b.y, C = c.x * c.x + c.y * c.y;
    const x = (A * (b.y - c.y) + B * (c.y - a.y) + C * (a.y - b.y)) / d, y = (A * (c.x - b.x) + B * (a.x - c.x) + C * (b.x - a.x)) / d;
    return { cx: x, cy: y, r: Math.hypot(a.x - x, a.y - y) };
  }
  function incentre(a, b, c){ const la = len(sub(b, c)), lb = len(sub(a, c)), lc = len(sub(a, b)), s = la + lb + lc || 1; const I = { x: (la * a.x + lb * b.x + lc * c.x) / s, y: (la * a.y + lb * b.y + lc * c.y) / s };
    const ar = Math.abs(cross(sub(b, a), sub(c, a))) / 2; return { I, r: 2 * ar / s }; }
  function footOn(p, L){ const d = L.dir, l2 = dot(d, d) || 1, t = dot(sub(p, L.p), d) / l2; return add(L.p, mul(d, t)); }
  function lineLine(A, B){ const d = cross(A.dir, B.dir); if (Math.abs(d) < 1e-9) return []; const t = cross(sub(B.p, A.p), B.dir) / d; return [add(A.p, mul(A.dir, t))]; }
  function lineCirc(L, C){
    const d = L.dir, f = sub(L.p, { x: C.cx, y: C.cy }), a = dot(d, d), b = 2 * dot(f, d), c = dot(f, f) - C.r * C.r, D = b * b - 4 * a * c;
    if (D < 0 || !a) return []; const s = Math.sqrt(D); return [(-b - s) / (2 * a), (-b + s) / (2 * a)].map(t => add(L.p, mul(d, t)));
  }
  function circCirc(A, B){
    const d = Math.hypot(B.cx - A.cx, B.cy - A.cy); if (d < 1e-9 || d > A.r + B.r || d < Math.abs(A.r - B.r)) return [];
    const a = (A.r * A.r - B.r * B.r + d * d) / (2 * d), h = Math.sqrt(Math.max(0, A.r * A.r - a * a)), ux = (B.cx - A.cx) / d, uy = (B.cy - A.cy) / d, mx = A.cx + a * ux, my = A.cy + a * uy;
    return [{ x: mx + h * uy, y: my - h * ux }, { x: mx - h * uy, y: my + h * ux }];
  }
  function onExtent(L, P){ if (L.ext === 'line' || L.ext === undefined) return true; const t = dot(sub(P, L.p), L.dir) / (dot(L.dir, L.dir) || 1); return L.ext === 'ray' ? t >= -1e-6 : t >= -1e-6 && t <= 1 + 1e-6; }

  /* ================= working out a construction ================= */
  function axesOf(V, id){ const a = V.get(id); return a && a.axes ? a : null; }
  const P3 = (A, u, v, w) => ({ x: A.ox + (v - u * 0.5 * Math.SQRT1_2) * A.u, y: A.oy - (w - u * 0.5 * Math.SQRT1_2) * A.u });   // Oxyz: x to the front-left at 45°, half length
  function compute(g){
    const V = new Map();
    for (const o of g.objs){
      let v = null; const G = id => V.get(id);
      try {
        switch (o.k){
          case 'pt': v = { x: o.x, y: o.y }; break;
          case 'on': { const b = G(o.o); if (isLine(b)) v = add(b.p, mul(b.dir, o.t)); else if (isCirc(b)) v = { x: b.cx + b.r * Math.cos(o.t), y: b.cy + b.r * Math.sin(o.t) }; else if (b && b.ell) v = { x: b.cx + b.a * Math.cos(o.t), y: b.cy + b.b * Math.sin(o.t) }; break; }
          case 'mid': { const a = G(o.a), b = G(o.b); if (a && b) v = mul(add(a, b), .5); break; }
          case 'foot': { const p = G(o.p), L = G(o.l); if (p && isLine(L)) v = footOn(p, L); break; }
          case 'sum': { const a = G(o.a), b = G(o.b), c = G(o.c); if (a && b && c) v = sub(add(a, b), c); break; }
          case 'rot': { const p = G(o.p), c = G(o.c); if (p && c){ const th = o.a * D2R, d = sub(p, c), k = o.s === undefined ? 1 : o.s; v = add(c, mul({ x: d.x * Math.cos(th) - d.y * Math.sin(th), y: d.x * Math.sin(th) + d.y * Math.cos(th) }, k)); } break; }
          case 'refl': { const p = G(o.p), L = G(o.l); if (p && isLine(L)){ const f = footOn(p, L); v = sub(mul(f, 2), p); } break; }
          case 'cen': { const a = G(o.a), b = G(o.b), c = G(o.c); if (!a || !b || !c) break;
            if (o.w === 'g') v = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
            else if (o.w === 'o'){ const C = circum(a, b, c); if (C) v = { x: C.cx, y: C.cy }; }
            else if (o.w === 'i') v = incentre(a, b, c).I;
            else if (o.w === 'h'){ const C = circum(a, b, c); if (C) v = { x: a.x + b.x + c.x - 2 * C.cx, y: a.y + b.y + c.y - 2 * C.cy }; }
            break; }
          case 'isect': { const A = G(o.a), B = G(o.b); let r = [];
            if (isLine(A) && isLine(B)) r = lineLine(A, B).filter(P => onExtent(A, P) && onExtent(B, P));
            else if (isLine(A) && isCirc(B)) r = lineCirc(A, B).filter(P => onExtent(A, P));
            else if (isCirc(A) && isLine(B)) r = lineCirc(B, A).filter(P => onExtent(B, P));
            else if (isCirc(A) && isCirc(B)) r = circCirc(A, B);
            v = r[o.i || 0] || (r.length === 1 && o.i ? null : null); if (!v && r.length && o.i === undefined) v = r[0]; break; }
          case 'tanpt': { const p = G(o.p), C = G(o.c); if (!p || !isCirc(C)) break; const d = Math.hypot(p.x - C.cx, p.y - C.cy); if (d <= C.r) break;
            const base = Math.atan2(p.y - C.cy, p.x - C.cx), a = Math.acos(C.r / d) * (o.i ? -1 : 1); v = { x: C.cx + C.r * Math.cos(base + a), y: C.cy + C.r * Math.sin(base + a) }; break; }
          case 'cpt': { const A = axesOf(V, o.ax); if (A) v = { x: A.ox + o.u * A.u, y: A.oy - o.v * A.u }; break; }
          case 'p3': { const A = axesOf(V, o.ax); if (A) v = P3(A, o.u, o.v, o.w); break; }
          case 'seg': case 'line': case 'ray': case 'vec': { const a = G(o.a), b = G(o.b); if (a && b) v = lineV(a, b, o.k === 'line' ? 'line' : o.k === 'ray' ? 'ray' : 'seg'); break; }
          case 'perp': { const p = G(o.p), L = G(o.l); if (p && isLine(L)) v = lineV(p, add(p, { x: -L.dir.y, y: L.dir.x }), 'line'); break; }
          case 'par': { const p = G(o.p), L = G(o.l); if (p && isLine(L)) v = lineV(p, add(p, L.dir), 'line'); break; }
          case 'pbis': { const a = G(o.a), b = G(o.b); if (a && b){ const m = mul(add(a, b), .5), d = sub(b, a); v = lineV(m, add(m, { x: -d.y, y: d.x }), 'line'); } break; }
          case 'abis': { const a = G(o.a), c = G(o.o), b = G(o.b); if (a && b && c){ const d = add(unit(sub(a, c)), unit(sub(b, c))); v = lineV(c, add(c, len(d) < 1e-9 ? { x: -(a.y - c.y), y: a.x - c.x } : d), 'ray'); } break; }
          case 'tan': { const p = G(o.p), C = G(o.c); if (p && isCirc(C)){ const r = sub(p, { x: C.cx, y: C.cy }); v = lineV(p, add(p, { x: -r.y, y: r.x }), 'line'); } break; }
          case 'poly': { const ps = o.ps.map(G); if (ps.every(Boolean)) v = { poly: ps }; break; }
          case 'circ': { const c = G(o.o), p = G(o.p); if (c && p) v = { cx: c.x, cy: c.y, r: len(sub(p, c)) }; break; }
          case 'circ3': { const a = G(o.a), b = G(o.b), c = G(o.c); if (a && b && c) v = circum(a, b, c); break; }
          case 'incirc': { const a = G(o.a), b = G(o.b), c = G(o.c); if (a && b && c){ const r = incentre(a, b, c); v = { cx: r.I.x, cy: r.I.y, r: r.r }; } break; }
          case 'ell': { const c = G(o.o), p = G(o.p); if (c && p){ const a = Math.max(1, Math.abs(p.x - c.x) || len(sub(p, c))); v = { ell: 1, cx: c.x, cy: c.y, a, b: a * (o.r || .34) }; } break; }
          case 'cone': case 'cyl': case 'sph': { const c = G(o.o), p = G(o.p), s = G(o.s); if (c && p && (s || o.k === 'sph')){ const a = Math.max(1, Math.abs(p.x - c.x) || len(sub(p, c))); v = { solid: o.k, cx: c.x, cy: c.y, a, b: a * (o.r || .34), s, R: len(sub(p, c)) }; } break; }
          case 'ang': { const a = G(o.a), c = G(o.o), b = G(o.b); if (a && b && c) v = { ang: 1, a, o: c, b }; break; }
          case 'axes': v = { axes: 1, ox: o.ox, oy: o.oy, u: o.u, xr: o.xr, yr: o.yr }; break;
          case 'axes3': v = { axes: 3, ox: o.ox, oy: o.oy, u: o.u, n: o.n || 5 }; break;
          case 'eq': case 'fn': { const A = axesOf(V, o.ax); if (A) v = { graph: 1, A }; break; }
        }
      } catch (e) { v = null; }
      if (v) V.set(o.id, v);
    }
    return V;
  }

  /* ================= the extent of a construction (lines are drawn a little past the figure) ================= */
  function pointsBox(g, V){
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const inc = (x, y) => { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); };
    for (const o of g.objs){ const v = V.get(o.id); if (!v) continue;
      if (isPt(v)) inc(v.x, v.y);
      else if (isCirc(v)) { inc(v.cx - v.r, v.cy - v.r); inc(v.cx + v.r, v.cy + v.r); }
      else if (v.ell || v.solid){ inc(v.cx - v.a, v.cy - (v.solid === 'sph' ? v.R : v.b)); inc(v.cx + v.a, v.cy + (v.solid === 'sph' ? v.R : v.b)); if (v.s) inc(v.s.x, v.s.y); }
      else if (v.axes === 1){ inc(v.ox + v.xr[0] * v.u, v.oy - v.yr[1] * v.u); inc(v.ox + v.xr[1] * v.u, v.oy - v.yr[0] * v.u); }
      else if (v.axes === 3){ const n = v.n; [P3(v, n, 0, 0), P3(v, 0, n, 0), P3(v, 0, 0, n), P3(v, -1, -1, -1)].forEach(q => inc(q.x, q.y)); }
    }
    if (a > c) return { x: -20, y: -20, w: 40, h: 40 };
    return { x: a, y: b, w: c - a, h: d - b };
  }
  function clipLine(L, B){
    // Liang–Barsky on the box; the segment kind stays as it is
    if (L.ext === 'seg') return [L.p, L.q];
    const d = L.dir; let t0 = L.ext === 'ray' ? 0 : -1e9, t1 = 1e9;
    const chk = (p, q) => { if (Math.abs(p) < 1e-12) return q >= 0; const r = q / p; if (p < 0){ if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } return true; };
    if (!(chk(-d.x, L.p.x - B.x) && chk(d.x, B.x + B.w - L.p.x) && chk(-d.y, L.p.y - B.y) && chk(d.y, B.y + B.h - L.p.y))) return null;
    if (t0 < -1e8 || t1 > 1e8) return null;
    return [add(L.p, mul(d, t0)), add(L.p, mul(d, t1))];
  }
  function extentBox(g, V){ const b = pointsBox(g, V), m = Math.max(36, 0.28 * Math.max(b.w, b.h)); return { x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m }; }

  /* ================= graphs: y = f(x) sampled, F(x, y) = 0 by marching squares (cached) ================= */
  const GCACHE = new Map();
  function graphPolys(o, A){
    const key = o.k + '|' + o.e + '|' + A.xr + '|' + A.yr; let hit = GCACHE.get(key); if (hit) return hit;
    const out = [];
    try {
      if (o.k === 'fn'){
        const f = compile(o.e, ['x']), N = 900, x0 = A.xr[0], x1 = A.xr[1], ylim = (A.yr[1] - A.yr[0]) * 2; let cur = [], last = null;
        for (let i = 0; i <= N; i++){ const x = x0 + (x1 - x0) * i / N, y = f([x]);
          if (!isFinite(y) || Math.abs(y) > ylim + Math.abs(A.yr[1]) || (last !== null && Math.abs(y - last) > (A.yr[1] - A.yr[0]) * .9)){ if (cur.length > 1) out.push(cur); cur = []; last = isFinite(y) ? y : null; if (isFinite(y) && Math.abs(y) <= ylim) cur.push([x, y]); continue; }
          cur.push([x, y]); last = y; }
        if (cur.length > 1) out.push(cur);
      } else {
        const p = o.e.split('='), F = compile('(' + p[0] + ')-(' + p[1] + ')', ['x', 'y']);
        const nx = Math.min(360, Math.round((A.xr[1] - A.xr[0]) * 24)), ny = Math.min(300, Math.round((A.yr[1] - A.yr[0]) * 24)), dx = (A.xr[1] - A.xr[0]) / nx, dy = (A.yr[1] - A.yr[0]) / ny;
        const val = []; for (let j = 0; j <= ny; j++){ const row = []; for (let i = 0; i <= nx; i++) row.push(F([A.xr[0] + i * dx, A.yr[0] + j * dy])); val.push(row); }
        const L = (a, b) => (isFinite(a) && isFinite(b) && a !== b) ? a / (a - b) : .5;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){
          const a = val[j][i], b = val[j][i + 1], c = val[j + 1][i + 1], d = val[j + 1][i]; if (![a, b, c, d].every(isFinite)) continue;
          const x = A.xr[0] + i * dx, y = A.yr[0] + j * dy, pts = [];
          if ((a > 0) !== (b > 0)) pts.push([x + L(a, b) * dx, y]);
          if ((b > 0) !== (c > 0)) pts.push([x + dx, y + L(b, c) * dy]);
          if ((d > 0) !== (c > 0)) pts.push([x + L(d, c) * dx, y + dy]);
          if ((a > 0) !== (d > 0)) pts.push([x, y + L(a, d) * dy]);
          // a sign change across a pole (e.g. 1/x) is not a curve: skip cells whose values blow up
          if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c), Math.abs(d)) > 1e6) continue;
          if (pts.length === 2) out.push(pts); else if (pts.length === 4){ out.push([pts[0], pts[1]]); out.push([pts[2], pts[3]]); }
        }
      }
    } catch (e) {}
    if (GCACHE.size > 60) GCACHE.clear(); GCACHE.set(key, out); return out;
  }

  /* ================= drawing ================= */
  function neighbours(g){
    const N = new Map(), link = (a, b) => { if (!N.has(a)) N.set(a, []); N.get(a).push(b); };
    for (const o of g.objs){ if (o.h || o.uh) continue;
      if ((o.k === 'seg' || o.k === 'vec' || o.k === 'ray' || o.k === 'line') && o.a && o.b){ link(o.a, o.b); link(o.b, o.a); }
      if (o.k === 'poly') o.ps.forEach((p, i) => { link(p, o.ps[(i + 1) % o.ps.length]); link(p, o.ps[(i + o.ps.length - 1) % o.ps.length]); });
      if ((o.k === 'circ' || o.k === 'ell') && o.o && o.p){ link(o.p, o.o); }
      if (o.k === 'mid' || o.k === 'foot' || o.k === 'on' || o.k === 'isect'){ /* their lines are linked above */ }
    }
    return N;
  }
  function labelPos(g, V, o, N){
    const v = V.get(o.id), u = 1, d = (g.fs || 16) * .95; if (!v) return null;
    let dir = { x: .7, y: -.7 };
    const nb = (N.get(o.id) || []).map(id => V.get(id)).filter(isPt);
    // a point on a curve or a line: away from the figure's middle
    if (nb.length){ const m = nb.reduce((s, q) => add(s, unit(sub(q, v))), { x: 0, y: 0 }); if (len(m) > .2) dir = unit(mul(m, -1)); else dir = unit({ x: -(nb[0].y - v.y), y: nb[0].x - v.x }); }
    else { const B = pointsBox(g, V), c = { x: B.x + B.w / 2, y: B.y + B.h / 2 }, w = sub(v, c); if (len(w) > 4) dir = unit(w); }
    const lo = o.lo || [0, 0];
    return { x: v.x + dir.x * d * u + lo[0], y: v.y + dir.y * d * u + lo[1] };
  }
  function arrowHead(ctx, a, b, s){ const d = unit(sub(b, a)), n = { x: -d.y, y: d.x }; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - d.x * s + n.x * s * .45, b.y - d.y * s + n.y * s * .45); ctx.lineTo(b.x - d.x * s - n.x * s * .45, b.y - d.y * s - n.y * s * .45); ctx.closePath(); ctx.fill(); }
  function ellArc(ctx, v, t0, t1){ ctx.beginPath(); ctx.ellipse(v.cx, v.cy, v.a, v.b, 0, t0, t1); ctx.stroke(); }
  function draw(ctx, g, opt){
    opt = Object.assign({}, opt || {});
    const V = compute(g), B = extentBox(g, V), lw = g.lw || 2, fs = g.fs || 16, col = g.c || '#252b39', N = neighbours(g);
    ctx.save(); ctx.translate(g.x, g.y); ctx.scale(g.s, g.s);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const dashOn = on => ctx.setLineDash(on ? [lw * 3.2, lw * 2.6] : []);
    const pen = (o, w) => { ctx.strokeStyle = o.c || col; ctx.fillStyle = o.c || col; ctx.lineWidth = (w || 1) * lw; dashOn(!!o.d); };
    for (const o of g.objs){
      if (o.h || o.uh) continue; const v = V.get(o.id); if (!v) continue;
      if (opt.only && !opt.only.has(o.id)) continue;
      if (v.axes === 1){
        const A = v, x0 = A.ox + A.xr[0] * A.u, x1 = A.ox + A.xr[1] * A.u, y0 = A.oy - A.yr[1] * A.u, y1 = A.oy - A.yr[0] * A.u;
        if (o.grid !== false){ ctx.strokeStyle = '#8fa3c455'; ctx.lineWidth = lw * .35; ctx.setLineDash([]); ctx.beginPath();
          for (let i = Math.ceil(A.xr[0]); i <= A.xr[1]; i++){ const x = A.ox + i * A.u; ctx.moveTo(x, y0); ctx.lineTo(x, y1); }
          for (let j = Math.ceil(A.yr[0]); j <= A.yr[1]; j++){ const y = A.oy - j * A.u; ctx.moveTo(x0, y); ctx.lineTo(x1, y); } ctx.stroke(); }
        ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw * .8; ctx.beginPath(); ctx.moveTo(x0, A.oy); ctx.lineTo(x1 + lw * 3, A.oy); ctx.moveTo(A.ox, y1); ctx.lineTo(A.ox, y0 - lw * 3); ctx.stroke();
        arrowHead(ctx, { x: x0, y: A.oy }, { x: x1 + lw * 5, y: A.oy }, lw * 5); arrowHead(ctx, { x: A.ox, y: y1 }, { x: A.ox, y: y0 - lw * 5 }, lw * 5);
        ctx.font = '500 ' + (fs * .62) + 'px "Be Vietnam Pro",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        const step = A.u * fs < 300 ? Math.ceil(fs * 1.6 / A.u) : 1;
        for (let i = Math.ceil(A.xr[0]); i <= A.xr[1]; i++){ if (!i) continue; const x = A.ox + i * A.u; ctx.beginPath(); ctx.moveTo(x, A.oy - lw * 1.6); ctx.lineTo(x, A.oy + lw * 1.6); ctx.stroke(); if (i % step === 0) ctx.fillText(String(i), x, A.oy + lw * 2.4); }
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        for (let j = Math.ceil(A.yr[0]); j <= A.yr[1]; j++){ if (!j) continue; const y = A.oy - j * A.u; ctx.beginPath(); ctx.moveTo(A.ox - lw * 1.6, y); ctx.lineTo(A.ox + lw * 1.6, y); ctx.stroke(); if (j % step === 0) ctx.fillText(String(j), A.ox - lw * 2.6, y); }
        ctx.font = 'italic 600 ' + (fs * .9) + 'px "Times New Roman",Georgia,serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText('O', A.ox - lw * 2, A.oy + lw * 1.6);
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('x', x1 + lw * 4, A.oy - lw * 2.5); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('y', A.ox + lw * 3.5, y0 - lw * 3);
        continue;
      }
      if (v.axes === 3){
        const A = v, n = A.n, O = { x: A.ox, y: A.oy }; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw * .8; ctx.setLineDash([]);
        const ends = [[P3(A, n, 0, 0), 'x'], [P3(A, 0, n, 0), 'y'], [P3(A, 0, 0, n), 'z']];
        ends.forEach(([e, nm]) => { ctx.beginPath(); ctx.moveTo(O.x, O.y); ctx.lineTo(e.x, e.y); ctx.stroke(); arrowHead(ctx, O, e, lw * 5);
          ctx.font = 'italic 600 ' + (fs * .9) + 'px "Times New Roman",Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const d = unit(sub(e, O)); ctx.fillText(nm, e.x + d.x * fs * .8 + (nm === 'z' ? fs * .55 : 0), e.y + d.y * fs * .8 + (nm === 'x' ? fs * .3 : 0)); });
        ctx.font = '500 ' + (fs * .58) + 'px "Be Vietnam Pro",system-ui,sans-serif';
        for (let i = 1; i < n; i++) [[P3(A, i, 0, 0), [1, 0, 0]], [P3(A, 0, i, 0), [0, 1, 0]], [P3(A, 0, 0, i), [0, 0, 1]]].forEach(([q]) => { ctx.beginPath(); ctx.arc(q.x, q.y, lw * .7, 0, 7); ctx.fill(); });
        ctx.font = 'italic 600 ' + (fs * .9) + 'px "Times New Roman",Georgia,serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText('O', O.x - lw * 2, O.y + lw * 1.4);
        continue;
      }
      if (v.graph){
        const A = v.A; ctx.save(); ctx.beginPath(); ctx.rect(A.ox + A.xr[0] * A.u, A.oy - A.yr[1] * A.u, (A.xr[1] - A.xr[0]) * A.u, (A.yr[1] - A.yr[0]) * A.u); ctx.clip();
        pen(o, 1.1); ctx.beginPath();
        for (const pl of graphPolys(o, A)){ pl.forEach((q, i) => { const x = A.ox + q[0] * A.u, y = A.oy - q[1] * A.u; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); }
        ctx.stroke(); ctx.restore();
        if (o.lab !== false){ ctx.font = 'italic 500 ' + (fs * .72) + 'px "Times New Roman",Georgia,serif'; ctx.fillStyle = o.c || col; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          // the name goes by a point of the curve inside the axes (the right end of a graph, the upper right of a curve),
          // at the first such point where it does not cover another name
          const ins = q => q[0] > A.xr[0] + .3 && q[0] < A.xr[1] - .3 && q[1] > A.yr[0] + .3 && q[1] < A.yr[1] - .6, cand = [];
          for (const pl of graphPolys(o, A)) for (let i = 0; i < pl.length; i += 3){ const r = pl[i]; if (ins(r)) cand.push([o.k === 'fn' ? r[0] - Math.abs(r[1]) * .02 : r[0] + r[1], r]); }
          cand.sort((p, q) => q[0] - p[0]);
          const txt = (o.k === 'fn' ? 'y = ' : '') + pretty(o.e), tw = ctx.measureText(txt).width, th = fs * .8, right = A.ox + A.xr[1] * A.u, left = A.ox + A.xr[0] * A.u;
          const taken = opt._labels || (opt._labels = []);
          for (const [, q] of cand.slice(0, 400)){
            const X = A.ox + q[0] * A.u, Y = A.oy - q[1] * A.u, toLeft = X + lw * 3 + tw > right, x0 = toLeft ? X - lw * 3 - tw : X + lw * 3, box = [x0, Y - lw * 3 - th, x0 + tw, Y - lw * 3];
            if (box[0] < left || taken.some(t => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) continue;
            taken.push(box); ctx.textAlign = 'left'; ctx.save(); ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.lineWidth = fs * .28; ctx.strokeStyle = '#ffffffd9'; ctx.strokeText(txt, box[0], box[3]); ctx.restore(); ctx.fillText(txt, box[0], box[3]); break;
          } }
        continue;
      }
      if (isLine(v)){
        const seg = clipLine(v, B); if (!seg) continue; pen(o); ctx.beginPath(); ctx.moveTo(seg[0].x, seg[0].y); ctx.lineTo(seg[1].x, seg[1].y); ctx.stroke(); ctx.setLineDash([]);
        if (o.k === 'vec') arrowHead(ctx, seg[0], seg[1], lw * 6);
        if (o.tk){ const m = mul(add(seg[0], seg[1]), .5), d = unit(v.dir), n = { x: -d.y, y: d.x }, L = lw * 3.4, gap = lw * 2.2; ctx.lineWidth = lw * .9;
          for (let i = 0; i < o.tk; i++){ const c = add(m, mul(d, (i - (o.tk - 1) / 2) * gap)); ctx.beginPath(); ctx.moveTo(c.x - n.x * L + d.x * L * .35, c.y - n.y * L + d.y * L * .35); ctx.lineTo(c.x + n.x * L - d.x * L * .35, c.y + n.y * L - d.y * L * .35); ctx.stroke(); } }
        continue;
      }
      if (v.poly){ pen(o); ctx.beginPath(); v.poly.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); if (o.f){ ctx.globalAlpha = .12; ctx.fill(); ctx.globalAlpha = 1; } ctx.stroke(); continue; }
      if (isCirc(v)){ pen(o); ctx.beginPath(); ctx.arc(v.cx, v.cy, v.r, 0, Math.PI * 2); ctx.stroke(); continue; }
      if (v.ell){ pen(o); if (o.half){ dashOn(true); ellArc(ctx, v, Math.PI, Math.PI * 2); dashOn(!!o.d); ellArc(ctx, v, 0, Math.PI); } else ellArc(ctx, v, 0, Math.PI * 2); continue; }
      if (v.solid){
        pen(o);
        if (v.solid === 'sph'){ ctx.beginPath(); ctx.arc(v.cx, v.cy, v.R, 0, Math.PI * 2); ctx.stroke(); const e = { cx: v.cx, cy: v.cy, a: v.R, b: v.R * (o.r || .3) }; dashOn(true); ellArc(ctx, e, Math.PI, Math.PI * 2); dashOn(false); ellArc(ctx, e, 0, Math.PI); continue; }
        if (v.solid === 'cone'){
          const S = v.s, Aq = (S.x - v.cx) / v.a, Bq = (S.y - v.cy) / v.b, Rq = Math.hypot(Aq, Bq);
          if (Rq > 1){ const ph = Math.atan2(Bq, Aq), w = Math.acos(1 / Rq), t1 = ph - w, t2 = ph + w, T = t => ({ x: v.cx + v.a * Math.cos(t), y: v.cy + v.b * Math.sin(t) });
            dashOn(false); ctx.beginPath(); ctx.moveTo(T(t1).x, T(t1).y); ctx.lineTo(S.x, S.y); ctx.lineTo(T(t2).x, T(t2).y); ctx.stroke();
            dashOn(true); ellArc(ctx, v, t1, t2); dashOn(false); ellArc(ctx, v, t2, t1 + Math.PI * 2); }
          else ellArc(ctx, v, 0, Math.PI * 2);
          continue;
        }
        if (v.solid === 'cyl'){
          const Q = v.s, top = { cx: Q.x, cy: Q.y, a: v.a, b: v.b };
          dashOn(true); ellArc(ctx, v, Math.PI, Math.PI * 2); dashOn(false); ellArc(ctx, v, 0, Math.PI); ellArc(ctx, top, 0, Math.PI * 2);
          ctx.beginPath(); ctx.moveTo(v.cx - v.a, v.cy); ctx.lineTo(Q.x - v.a, Q.y); ctx.moveTo(v.cx + v.a, v.cy); ctx.lineTo(Q.x + v.a, Q.y); ctx.stroke(); continue;
        }
      }
      if (v.ang){
        const A = v.a, O = v.o, Bp = v.b, u1 = unit(sub(A, O)), u2 = unit(sub(Bp, O)); let a1 = Math.atan2(u1.y, u1.x), a2 = Math.atan2(u2.y, u2.x);
        let sw = a2 - a1; while (sw <= -Math.PI) sw += 2 * Math.PI; while (sw > Math.PI) sw -= 2 * Math.PI;
        const deg = Math.abs(sw) / D2R, r = lw * 7.5 * (o.rs || 1); ctx.strokeStyle = o.c || col; ctx.fillStyle = o.c || col; ctx.lineWidth = lw * .8; ctx.setLineDash([]);
        if (Math.abs(deg - 90) < .6){ const s = r * .72, p1 = add(O, mul(u1, s)), p2 = add(O, mul(u2, s)), p3 = add(p1, mul(u2, s)); ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p2.x, p2.y); ctx.stroke(); }
        else for (let i = 0; i < (o.m || 1); i++){ ctx.beginPath(); ctx.arc(O.x, O.y, r + i * lw * 1.9, a1, a1 + sw, sw < 0); ctx.stroke(); }
        if (o.v){ const mid = a1 + sw / 2, rr = r + (o.m || 1) * lw * 1.9 + fs * .75; ctx.font = '600 ' + (fs * .66) + 'px "Be Vietnam Pro",system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText((Math.round(deg * 10) / 10) + '°', O.x + Math.cos(mid) * rr, O.y + Math.sin(mid) * rr); }
        continue;
      }
    }
    ctx.setLineDash([]);
    // points and their names on top
    for (const o of g.objs){
      if (o.h || o.uh) continue; const v = V.get(o.id); if (!isPt(v)) continue;
      if (opt.only && !opt.only.has(o.id)) continue;
      const free = o.k === 'pt' || o.k === 'on' || o.k === 'cpt' || o.k === 'p3';
      ctx.fillStyle = o.c || col; ctx.beginPath(); ctx.arc(v.x, v.y, lw * (free ? 1.75 : 1.45), 0, 7); ctx.fill();
      if (o.n){ const L = labelPos(g, V, o, N); ctx.font = (o.it === false ? '' : 'italic ') + '600 ' + fs + 'px "Times New Roman",Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.n, L.x, L.y); }
      if (o.k === 'p3' && o.pr){   // the dashed way down to the axes, as in the textbook
        const A = V.get(o.ax); if (A){ const a = P3(A, o.u, o.v, 0), b = P3(A, o.u, 0, 0), c = P3(A, 0, o.v, 0), z = P3(A, 0, 0, o.w); ctx.strokeStyle = (o.c || col) + '99'; ctx.lineWidth = lw * .6; ctx.setLineDash([lw * 2.4, lw * 2]); ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.moveTo(v.x, v.y); ctx.lineTo(z.x, z.y); ctx.stroke(); ctx.setLineDash([]); } }
    }
    ctx.restore();
  }

  /* ================= hit tests (local units) ================= */
  const dSeg = (p, a, b) => { const d = sub(b, a), l = dot(d, d); let t = l ? dot(sub(p, a), d) / l : 0; t = Math.max(0, Math.min(1, t)); return len(sub(p, add(a, mul(d, t)))); };
  function objDist(g, V, B, o, p){
    const v = V.get(o.id); if (!v || o.h || o.uh) return 1e9;
    if (isPt(v)) return len(sub(p, v));
    if (isLine(v)){ const s = clipLine(v, B); return s ? dSeg(p, s[0], s[1]) : 1e9; }
    if (isCirc(v)) return Math.abs(len(sub(p, { x: v.cx, y: v.cy })) - v.r);
    if (v.ell){ const t = Math.atan2((p.y - v.cy) / v.b, (p.x - v.cx) / v.a); return len(sub(p, { x: v.cx + v.a * Math.cos(t), y: v.cy + v.b * Math.sin(t) })); }
    if (v.poly){ let m = 1e9; v.poly.forEach((q, i) => { m = Math.min(m, dSeg(p, q, v.poly[(i + 1) % v.poly.length])); }); return m; }
    if (v.solid){ const t = Math.atan2((p.y - v.cy) / v.b, (p.x - v.cx) / v.a); let m = len(sub(p, { x: v.cx + v.a * Math.cos(t), y: v.cy + v.b * Math.sin(t) })); if (v.s) m = Math.min(m, len(sub(p, v.s))); if (v.solid === 'sph') m = Math.min(m, Math.abs(len(sub(p, { x: v.cx, y: v.cy })) - v.R)); return m; }
    if (v.ang) return len(sub(p, v.o)) < (g.lw || 2) * 12 ? 0 : 1e9;
    if (v.graph){ let m = 1e9; const A = v.A; for (const pl of graphPolys(o, A)) for (let i = 1; i < pl.length; i++){ m = Math.min(m, dSeg(p, { x: A.ox + pl[i - 1][0] * A.u, y: A.oy - pl[i - 1][1] * A.u }, { x: A.ox + pl[i][0] * A.u, y: A.oy - pl[i][1] * A.u })); } return m; }
    if (v.axes === 1){ const A = v; return Math.min(Math.abs(p.y - A.oy), Math.abs(p.x - A.ox)); }
    if (v.axes === 3){ const A = v, O = { x: A.ox, y: A.oy }; return Math.min(...[P3(A, A.n, 0, 0), P3(A, 0, A.n, 0), P3(A, 0, 0, A.n)].map(e => dSeg(p, O, e))); }
    return 1e9;
  }
  function pick(g, lx, ly, tol, accept){
    const V = compute(g), B = extentBox(g, V), p = { x: lx, y: ly }; let best = null, bd = 1e9;
    for (const o of g.objs){ if (accept && !accept(o, V.get(o.id))) continue; const d = objDist(g, V, B, o, p); if (d <= tol && d < bd - 1e-9){ bd = d; best = o; } }
    return best;
  }
  function pickAll(g, lx, ly, tol, accept){ const V = compute(g), B = extentBox(g, V), p = { x: lx, y: ly }; return g.objs.filter(o => (!accept || accept(o, V.get(o.id))) && objDist(g, V, B, o, p) <= tol); }
  function labelAt(g, lx, ly){
    const V = compute(g), N = neighbours(g), fs = g.fs || 16;
    for (let i = g.objs.length - 1; i >= 0; i--){ const o = g.objs[i]; if (o.h || o.uh || !o.n || !isPt(V.get(o.id))) continue; const L = labelPos(g, V, o, N); if (Math.abs(lx - L.x) < fs * .5 * Math.max(1, o.n.length * .7) && Math.abs(ly - L.y) < fs * .55) return o; }
    return null;
  }

  /* ================= editing ================= */
  const used = g => new Set(g.objs.filter(o => o.n).map(o => o.n));
  function nextName(g, prefer){
    const u = used(g); if (prefer && !u.has(prefer)) return prefer;
    for (const c of 'ABCDEFGHIJKLMNPQRSTUVXYZ') if (!u.has(c)) return c;
    for (let i = 1; ; i++) for (const c of 'ABCDEFGHIJKLMNPQRSTUVXYZ') if (!u.has(c + i)) return c + i;
  }
  function addObj(g, o){ g.n = (g.n || 0) + 1; while (g.objs.some(x => x.id === 'o' + g.n)) g.n++; o.id = 'o' + g.n; g.objs.push(o); return o.id; }
  const refs = o => ['a', 'b', 'c', 'o', 'p', 'l', 's', 'ax'].map(k => o[k]).filter(x => typeof x === 'string').concat(o.ps || []);
  function removeObj(g, id){
    const gone = new Set([id]); let grew = true;
    while (grew){ grew = false; for (const o of g.objs) if (!gone.has(o.id) && refs(o).some(r => gone.has(r))){ gone.add(o.id); grew = true; } }
    g.objs = g.objs.filter(o => !gone.has(o.id)); return gone.size;
  }
  const draggable = o => o && (o.k === 'pt' || o.k === 'on' || o.k === 'cpt' || o.k === 'p3');
  function dragTo(g, id, lx, ly, snap){
    const o = g.objs.find(x => x.id === id); if (!draggable(o)) return false; const V = compute(g);
    if (o.k === 'pt'){ o.x = Math.round(lx * 10) / 10; o.y = Math.round(ly * 10) / 10; return true; }
    if (o.k === 'on'){ const b = V.get(o.o); if (isLine(b)){ const l2 = dot(b.dir, b.dir) || 1; let t = dot(sub({ x: lx, y: ly }, b.p), b.dir) / l2; if (b.ext === 'seg') t = Math.max(0, Math.min(1, t)); if (b.ext === 'ray') t = Math.max(0, t); o.t = Math.round(t * 1e4) / 1e4; }
      else if (isCirc(b)) o.t = Math.atan2(ly - b.cy, lx - b.cx); else if (b && b.ell) o.t = Math.atan2((ly - b.cy) / b.b, (lx - b.cx) / b.a); return true; }
    const A = V.get(o.ax); if (!A) return false; const q = snap === false ? 100 : 2;
    if (o.k === 'cpt'){ o.u = Math.round((lx - A.ox) / A.u * q) / q; o.v = Math.round((A.oy - ly) / A.u * q) / q; return true; }
    if (o.k === 'p3'){ // moves in the x–y plane of the picture: y to the side, z up
      o.v = Math.round(((lx - A.ox) / A.u + o.u * .5 * Math.SQRT1_2) * q) / q; o.w = Math.round(((A.oy - ly) / A.u + o.u * .5 * Math.SQRT1_2) * q) / q; return true; }
    return false;
  }
  function paramOn(g, objId, lx, ly){ const V = compute(g), b = V.get(objId); if (isLine(b)){ const l2 = dot(b.dir, b.dir) || 1; let t = dot(sub({ x: lx, y: ly }, b.p), b.dir) / l2; if (b.ext === 'seg') t = Math.max(0, Math.min(1, t)); return Math.round(t * 1e4) / 1e4; } if (isCirc(b)) return Math.atan2(ly - b.cy, lx - b.cx); if (b && b.ell) return Math.atan2((ly - b.cy) / b.b, (lx - b.cx) / b.a); return null; }

  /* ================= ready-made figures (local units, about 260 across) ================= */
  function builder(){
    const g = { objs: [], n: 0 }; const A = o => addObj(g, o);
    const api = {
      g,
      P: (x, y, n) => A(n ? { k: 'pt', x, y, n: nextName(g, n) } : { k: 'pt', x, y }),   // a helper point (hidden) takes no name, so it cannot use up A
      seg: (a, b, ex) => A(Object.assign({ k: 'seg', a, b }, ex || {})),
      poly: (ps, ex) => { ps.forEach((p, i) => api.seg(p, ps[(i + 1) % ps.length], ex && ex[i])); },
      ang: (a, o, b, ex) => A(Object.assign({ k: 'ang', a, o, b, m: 1 }, ex || {})),
      add: A
    };
    return api;
  }
  const name = (g, id) => (g.objs.find(o => o.id === id) || {}).n;
  function triExtras(b, A, B, C, opts){
    const g = b.g;
    if (opts.alt){ const feet = [[A, B, C, 'D'], [B, A, C, 'E'], [C, A, B, 'F']].map(([v, p, q, n]) => { const l = b.add({ k: 'line', a: p, b: q, h: 1 }), f = b.add({ k: 'foot', p: v, l, n: nextName(g, n) }); b.seg(v, f); b.ang(v, f, q); return [v, f]; });
      const l1 = b.add({ k: 'seg', a: feet[0][0], b: feet[0][1], h: 1 }), l2 = b.add({ k: 'seg', a: feet[1][0], b: feet[1][1], h: 1 }); b.add({ k: 'cen', w: 'h', a: A, b: B, c: C, n: nextName(g, 'H') }); void l1; void l2; }
    if (opts.med){ [[A, B, C, 'M'], [B, A, C, 'N'], [C, A, B, 'P']].forEach(([v, p, q, n]) => { const m = b.add({ k: 'mid', a: p, b: q, n: nextName(g, n) }); b.seg(v, m); }); b.add({ k: 'cen', w: 'g', a: A, b: B, c: C, n: nextName(g, 'G') }); }
    if (opts.bis){ [[A, B, C], [B, A, C], [C, A, B]].forEach(([v, p, q]) => { const r = b.add({ k: 'abis', a: p, o: v, b: q, h: 1 }), s = b.add({ k: 'seg', a: p, b: q, h: 1 }), d = b.add({ k: 'isect', a: r, b: s, i: 0, n: nextName(g) }); b.seg(v, d); b.ang(p, v, d, { m: 1, rs: .9 }); b.ang(d, v, q, { m: 1, rs: 1.05 }); }); b.add({ k: 'cen', w: 'i', a: A, b: B, c: C, n: nextName(g, 'I') }); }
    if (opts.pb){ [[A, B], [B, C], [A, C]].forEach(([p, q]) => b.add({ k: 'pbis', a: p, b: q, d: 1 })); }
    if (opts.cc){ const o = b.add({ k: 'cen', w: 'o', a: A, b: B, c: C, n: nextName(g, 'O') }); b.add({ k: 'circ', o, p: A }); }
    if (opts.ic){ const i = b.g.objs.find(o => o.k === 'cen' && o.w === 'i'); const I = i ? i.id : b.add({ k: 'cen', w: 'i', a: A, b: B, c: C, n: nextName(g, 'I') }); void I; b.add({ k: 'incirc', a: A, b: B, c: C }); }
  }
  const T = {
    /* triangles */
    tri(o){ const b = builder(), A = b.P(-20, -120, 'A'), B = b.P(-140, 80, 'B'), C = b.P(150, 80, 'C'); b.poly([A, B, C]); triExtras(b, A, B, C, o); return b.g; },
    iso(o){ const b = builder(), B = b.P(-120, 80, 'B'), C = b.P(120, 80, 'C'), pb = b.add({ k: 'pbis', a: B, b: C, h: 1 }), A = b.add({ k: 'on', o: pb, t: -.875, n: nextName(b.g, 'A') });   // above the base, as tall as the other triangles
      const s1 = b.seg(A, B, { tk: 1 }), s2 = b.seg(A, C, { tk: 1 }); b.seg(B, C); void s1; void s2; triExtras(b, A, B, C, o); return b.g; },
    equi(o){ const b = builder(), B = b.P(-120, 80, 'B'), C = b.P(120, 80, 'C'), A = b.add({ k: 'rot', p: C, c: B, a: -60, n: nextName(b.g, 'A') }); b.seg(A, B, { tk: 1 }); b.seg(B, C, { tk: 1 }); b.seg(A, C, { tk: 1 }); triExtras(b, A, B, C, o); return b.g; },
    right(o){ const b = builder(), A = b.P(-110, 80, 'A'), B = b.P(150, 80, 'B'), ab = b.add({ k: 'line', a: A, b: B, h: 1 }), pp = b.add({ k: 'perp', p: A, l: ab, h: 1 }), C = b.add({ k: 'on', o: pp, t: -.7, n: nextName(b.g, 'C') });
      b.poly([A, B, C]); b.ang(B, A, C); triExtras(b, A, B, C, o); return b.g; },
    rightiso(o){ const b = builder(), A = b.P(-100, 80, 'A'), B = b.P(120, 80, 'B'), C = b.add({ k: 'rot', p: B, c: A, a: -90, n: nextName(b.g, 'C') }); b.seg(A, B, { tk: 1 }); b.seg(A, C, { tk: 1 }); b.seg(B, C); b.ang(B, A, C); triExtras(b, A, B, C, o); return b.g; },
    /* quadrilaterals */
    quad(){ const b = builder(), A = b.P(-130, -60, 'A'), B = b.P(-150, 80, 'B'), C = b.P(140, 90, 'C'), D = b.P(100, -90, 'D'); b.poly([A, B, C, D]); return b.g; },
    trap(){ const b = builder(), A = b.P(-140, 80, 'A'), B = b.P(150, 80, 'B'), D = b.P(-80, -60, 'D'), ab = b.add({ k: 'line', a: A, b: B, h: 1 }), pr = b.add({ k: 'par', p: D, l: ab, h: 1 }), C = b.add({ k: 'on', o: pr, t: .5, n: nextName(b.g, 'C') }); b.poly([A, B, C, D]); return b.g; },
    isotrap(){ const b = builder(), A = b.P(-150, 80, 'A'), B = b.P(150, 80, 'B'), D = b.P(-80, -60, 'D'), pb = b.add({ k: 'pbis', a: A, b: B, h: 1 }), C = b.add({ k: 'refl', p: D, l: pb, n: nextName(b.g, 'C') }); b.seg(A, B); b.seg(B, C, { tk: 1 }); b.seg(C, D); b.seg(D, A, { tk: 1 }); return b.g; },
    righttrap(){ const b = builder(), A = b.P(-120, 80, 'A'), B = b.P(150, 80, 'B'), ab = b.add({ k: 'line', a: A, b: B, h: 1 }), pp = b.add({ k: 'perp', p: A, l: ab, h: 1 }), D = b.add({ k: 'on', o: pp, t: -.55, n: nextName(b.g, 'D') }), pr = b.add({ k: 'par', p: D, l: ab, h: 1 }), C = b.add({ k: 'on', o: pr, t: .62, n: nextName(b.g, 'C') }); b.poly([A, B, C, D]); b.ang(B, A, D); b.ang(A, D, C); return b.g; },
    para(){ const b = builder(), A = b.P(-150, 70, 'A'), B = b.P(90, 70, 'B'), D = b.P(-70, -70, 'D'), C = b.add({ k: 'sum', a: B, b: D, c: A, n: nextName(b.g, 'C') }); b.seg(A, B, { tk: 1 }); b.seg(B, C, { tk: 2 }); b.seg(C, D, { tk: 1 }); b.seg(D, A, { tk: 2 }); return b.g; },
    rect(){ const b = builder(), A = b.P(-140, 70, 'A'), B = b.P(140, 70, 'B'), ab = b.add({ k: 'line', a: A, b: B, h: 1 }), pp = b.add({ k: 'perp', p: A, l: ab, h: 1 }), D = b.add({ k: 'on', o: pp, t: -.55, n: nextName(b.g, 'D') }), C = b.add({ k: 'sum', a: B, b: D, c: A, n: nextName(b.g, 'C') }); b.poly([A, B, C, D]); b.ang(B, A, D); return b.g; },
    rhombus(){ const b = builder(), A = b.P(-140, 0, 'A'), B = b.P(0, 80, 'B'), cb = b.add({ k: 'circ', o: A, p: B, h: 1 }), D = b.add({ k: 'on', o: cb, t: -.52, n: nextName(b.g, 'D') }), C = b.add({ k: 'sum', a: B, b: D, c: A, n: nextName(b.g, 'C') }); [[A, B], [B, C], [C, D], [D, A]].forEach(([p, q]) => b.seg(p, q, { tk: 1 })); return b.g; },
    square(){ const b = builder(), A = b.P(-100, 100, 'A'), B = b.P(100, 100, 'B'), D = b.add({ k: 'rot', p: B, c: A, a: -90, n: nextName(b.g, 'D') }), C = b.add({ k: 'sum', a: B, b: D, c: A, n: nextName(b.g, 'C') }); [[A, B], [B, C], [C, D], [D, A]].forEach(([p, q]) => b.seg(p, q, { tk: 1 })); b.ang(B, A, D); return b.g; },
    /* circles */
    circle(){ const b = builder(), O = b.P(0, 0, 'O'), A = b.P(110, -40, 'A'); b.add({ k: 'circ', o: O, p: A }); b.seg(O, A); return b.g; },
    cirtri(){ const b = builder(), O = b.P(0, 0, 'O'), R = b.P(120, 0), c = b.add({ k: 'circ', o: O, p: R }); b.g.objs.find(o => o.id === R).h = 1;
      const A = b.add({ k: 'on', o: c, t: -1.75, n: nextName(b.g, 'A') }), B = b.add({ k: 'on', o: c, t: 2.6, n: nextName(b.g, 'B') }), C = b.add({ k: 'on', o: c, t: .45, n: nextName(b.g, 'C') }); b.poly([A, B, C]); return b.g; },
    cirquad(){ const b = builder(), O = b.P(0, 0, 'O'), R = b.P(120, 0), c = b.add({ k: 'circ', o: O, p: R }); b.g.objs.find(o => o.id === R).h = 1;
      const ps = [[-2.2, 'A'], [2.5, 'B'], [.6, 'C'], [-.9, 'D']].map(([t, n]) => b.add({ k: 'on', o: c, t, n: nextName(b.g, n) })); b.poly(ps); return b.g; },
    tangents(){ const b = builder(), O = b.P(-60, 0, 'O'), R = b.P(30, 0), c = b.add({ k: 'circ', o: O, p: R }); b.g.objs.find(o => o.id === R).h = 1;
      const M = b.P(190, -10, 'M'), A = b.add({ k: 'tanpt', p: M, c, i: 0, n: nextName(b.g, 'A') }), B = b.add({ k: 'tanpt', p: M, c, i: 1, n: nextName(b.g, 'B') });
      b.seg(M, A); b.seg(M, B); b.seg(O, A, { d: 1 }); b.seg(O, B, { d: 1 }); b.seg(O, M, { d: 1 }); b.ang(O, A, M); b.ang(O, B, M); return b.g; },
    twocirc(){ const b = builder(), O = b.P(-70, 0, 'O'), A = b.P(30, -10), O2 = b.P(80, 10, "O'"), B2 = b.P(150, 40); b.g.objs.find(o => o.id === A).h = 1; b.g.objs.find(o => o.id === B2).h = 1;
      const c1 = b.add({ k: 'circ', o: O, p: A }), c2 = b.add({ k: 'circ', o: O2, p: B2 }); b.add({ k: 'isect', a: c1, b: c2, i: 0, n: nextName(b.g, 'A') }); b.add({ k: 'isect', a: c1, b: c2, i: 1, n: nextName(b.g, 'B') }); b.seg(O, O2); return b.g; },
    /* solids, drawn in oblique view: hidden edges dashed */
    tetra(){ const b = builder(), A = b.P(-140, 60, 'A'), B = b.P(-30, 120, 'B'), C = b.P(150, 60, 'C'), S = b.P(-40, -150, 'S'); b.seg(A, B); b.seg(B, C); b.seg(A, C, { d: 1 }); b.seg(S, A); b.seg(S, B); b.seg(S, C); return b.g; },
    pyr4(){ const b = builder(), A = b.P(-150, 90, 'A'), B = b.P(80, 90, 'B'), D = b.P(-80, 10, 'D'), C = b.add({ k: 'sum', a: B, b: D, c: A, n: nextName(b.g, 'C') }), Oc = b.add({ k: 'mid', a: A, b: C, n: nextName(b.g, 'O') }),
      S = b.add({ k: 'sum', a: Oc, b: b.add({ k: 'pt', x: 0, y: -210, h: 1 }), c: b.add({ k: 'pt', x: 0, y: 0, h: 1 }), n: nextName(b.g, 'S') });
      b.seg(A, B); b.seg(B, C); b.seg(C, D, { d: 1 }); b.seg(D, A, { d: 1 }); b.seg(S, A); b.seg(S, B); b.seg(S, C); b.seg(S, D, { d: 1 }); b.seg(A, C, { d: 1 }); b.seg(B, D, { d: 1 }); b.seg(S, Oc, { d: 1 }); return b.g; },
    prism3(){ const b = builder(), A = b.P(-140, 90, 'A'), B = b.P(-20, 140, 'B'), C = b.P(140, 90, 'C'), A1 = b.P(-140, -90, "A'"), B1 = b.add({ k: 'sum', a: B, b: A1, c: A, n: nextName(b.g, "B'") }), C1 = b.add({ k: 'sum', a: C, b: A1, c: A, n: nextName(b.g, "C'") });
      b.seg(A, B); b.seg(B, C); b.seg(A, C, { d: 1 }); b.seg(A1, B1); b.seg(B1, C1); b.seg(A1, C1); b.seg(A, A1); b.seg(B, B1); b.seg(C, C1); return b.g; },
    cuboid(cube){ const b = builder(), A = b.P(-150, 100, 'A'), B = b.P(70, 100, 'B');
      const D = cube ? b.add({ k: 'rot', p: B, c: A, a: -45, s: .5, n: nextName(b.g, 'D') }) : b.P(-80, 30, 'D'), C = b.add({ k: 'sum', a: B, b: D, c: A, n: nextName(b.g, 'C') });
      const A1 = cube ? b.add({ k: 'rot', p: B, c: A, a: -90, n: nextName(b.g, "A'") }) : b.P(-150, -60, "A'");
      const B1 = b.add({ k: 'sum', a: B, b: A1, c: A, n: nextName(b.g, "B'") }), C1 = b.add({ k: 'sum', a: C, b: A1, c: A, n: nextName(b.g, "C'") }), D1 = b.add({ k: 'sum', a: D, b: A1, c: A, n: nextName(b.g, "D'") });
      b.seg(A, B); b.seg(B, C); b.seg(C, D, { d: 1 }); b.seg(D, A, { d: 1 }); b.seg(A1, B1); b.seg(B1, C1); b.seg(C1, D1); b.seg(D1, A1); b.seg(A, A1); b.seg(B, B1); b.seg(C, C1); b.seg(D, D1, { d: 1 }); return b.g; },
    cube(){ return T.cuboid(true); },
    cone(){ const b = builder(), O = b.P(0, 90, 'O'), A = b.P(120, 90, 'A'), S = b.P(0, -150, 'S'); b.add({ k: 'cone', o: O, p: A, s: S }); b.seg(S, O, { d: 1 }); b.seg(O, A, { d: 1 }); b.ang(S, O, A); return b.g; },
    cyl(){ const b = builder(), O = b.P(0, 110, 'O'), A = b.P(100, 110, 'A'), O1 = b.P(0, -110, "O'"); b.add({ k: 'cyl', o: O, p: A, s: O1 }); b.seg(O, O1, { d: 1 }); b.seg(O, A, { d: 1 }); return b.g; },
    sphere(){ const b = builder(), O = b.P(0, 0, 'O'), A = b.P(120, 0, 'A'); b.add({ k: 'sph', o: O, p: A }); b.seg(O, A, { d: 1 }); return b.g; },
    /* coordinates */
    oxy(){ const b = builder(); b.add({ k: 'axes', ox: 0, oy: 0, u: 30, xr: [-6, 6], yr: [-4, 5] }); return b.g; },
    oxyz(){ const b = builder(); b.add({ k: 'axes3', ox: 0, oy: 0, u: 36, n: 5 }); return b.g; }
  };
  const TEMPLATE_NAMES = { tri: 'Triangle ABC', iso: 'Isosceles triangle', equi: 'Equilateral triangle', right: 'Right triangle', rightiso: 'Right isosceles triangle', quad: 'Quadrilateral', trap: 'Trapezoid', isotrap: 'Isosceles trapezoid', righttrap: 'Right trapezoid', para: 'Parallelogram', rect: 'Rectangle', rhombus: 'Rhombus', square: 'Square',
    circle: 'Circle', cirtri: 'Triangle in a circle', cirquad: 'Quadrilateral in a circle', tangents: 'Two tangents', twocirc: 'Two circles', tetra: 'Pyramid S.ABC', pyr4: 'Pyramid S.ABCD', prism3: 'Prism', cuboid: 'Cuboid', cube: 'Cube', cone: 'Cone', cyl: 'Cylinder', sphere: 'Sphere', oxy: 'Oxy', oxyz: 'Oxyz' };

  /* the box of a construction in world units, for the board (selection, minimap, culling) */
  function worldBox(g){
    // only what shows counts: a hidden helper (the circle a rhombus is built on) must not widen the frame
    const V = compute(g), ends = new Set(), shown = g.objs.filter(o => !o.h && !o.uh), vis = (shown.forEach(o => { if (o.k === 'seg' || o.k === 'vec') ends.add(o.a).add(o.b); }), Object.assign({}, g, { objs: g.objs.filter(o => (!o.h && !o.uh) || ends.has(o.id)) })), any = vis.objs.some(o => V.get(o.id)), b = pointsBox(any ? vis : g, V), fs = g.fs || 16, m = fs * 1.6;
    let x0 = b.x - m, y0 = b.y - m, x1 = b.x + b.w + m, y1 = b.y + b.h + m;
    // infinite lines reach a little further
    if (g.objs.some(o => !o.h && !o.uh && (o.k === 'line' || o.k === 'perp' || o.k === 'par' || o.k === 'pbis' || o.k === 'tan' || o.k === 'ray' || o.k === 'abis'))){ const E = extentBox(any ? vis : g, V); x0 = Math.min(x0, E.x); y0 = Math.min(y0, E.y); x1 = Math.max(x1, E.x + E.w); y1 = Math.max(y1, E.y + E.h); }
    return { x: g.x + x0 * g.s, y: g.y + y0 * g.s, w: (x1 - x0) * g.s, h: (y1 - y0) * g.s };
  }
  function hitWorld(g, x, y, tol){ const lx = (x - g.x) / g.s, ly = (y - g.y) / g.s, t = tol / g.s + (g.lw || 2); if (pick(g, lx, ly, t)) return true; return !!labelAt(g, lx, ly); }

  /* its size in board units, for the label while it is drawn: a radius (and height) for a round figure, else width and height */
  function sizeOf(g){
    const V = compute(g), free = id => { const q = g.objs.find(o => o.id === id); return q && q.k === 'pt'; };   // a circle about a point of its own, not a circumcircle
    const c = g.objs.find(o => (o.k === 'circ' || o.k === 'sph' || o.k === 'cone' || o.k === 'cyl') && !o.h && o.o && o.p && free(o.o));
    const out = {};
    if (c){ const O = V.get(c.o), A = V.get(c.p); if (O && A && isPt(O) && isPt(A)){ const S = c.s && V.get(c.s); out.r = Math.hypot(A.x - O.x, A.y - O.y) * g.s; if (S && isPt(S)) out.h = Math.hypot(S.x - O.x, S.y - O.y) * g.s; } }
    const sd = sidesOf(g, V); if (sd) out.sides = sd;
    if (out.r !== undefined || out.sides) return out;
    if (g.objs.some(o => o.k === 'axes' || o.k === 'axes3')) return null;
    const b = seenBox(g, V); return { w: b.w * g.s, h: b.h * g.s };
  }
  /* the sides of the triangle ABC or the quadrilateral ABCD, when its edges are drawn (not for solids: S.ABC, A'B'C') */
  function sidesOf(g, V){
    const pt = {}; for (const o of g.objs){ if (!o.n || o.h || o.uh) continue; const v = V.get(o.id); if (v && isPt(v)) pt[o.n] = { id: o.id, v }; }
    if (pt.S || Object.keys(pt).some(n => /'/.test(n))) return null;
    const seg = new Set(g.objs.filter(o => o.k === 'seg' && !o.h && !o.uh).map(o => [o.a, o.b].sort().join('|')));
    const joined = (p, q) => seg.has([p.id, q.id].sort().join('|'));
    for (const ring of [['A', 'B', 'C', 'D'], ['A', 'B', 'C']]){
      if (!ring.every(n => pt[n])) continue;
      const ok = ring.every((n, i) => joined(pt[n], pt[ring[(i + 1) % ring.length]])); if (!ok) continue;
      return ring.map((n, i) => { const m = ring[(i + 1) % ring.length], a = pt[n].v, b = pt[m].v; return [n + m, Math.hypot(b.x - a.x, b.y - a.y) * g.s]; });
    }
    return null;
  }
  /* the box of what shows, in the figure's own units (hidden helper points left out) */
  function seenBox(g, V){ return pointsBox(Object.assign({}, g, { objs: g.objs.filter(o => !o.h && !o.uh) }), V || compute(g)); }
  window.FBGeo = { sizeOf, seenBox, compute, draw, pick, pickAll, labelAt, nextName, addObj, removeObj, dragTo, draggable, paramOn, readInput, compile, templates: T, TEMPLATE_NAMES, worldBox, hitWorld, isPt, isLine, isCirc };

  /* the Annotation stroke helpers learn about constructions (boards only ever hold them) */
  // at = where the item is among the arguments (drawStroke takes the canvas first)
  const wrap = (name, fn, at) => { const old = window[name]; if (typeof old !== 'function') return; window[name] = function(){ const st = arguments[at || 0]; return st && st.t === 'geo' ? fn.apply(this, arguments) : old.apply(this, arguments); }; };
  wrap('bboxOf', g => worldBox(g));
  wrap('strokeHit', (g, x, y, tol) => hitWorld(g, x, y, tol));
  wrap('drawStroke', (ctx, g) => draw(ctx, g), 1);
  wrap('moveStroke', (g, dx, dy) => { g.x += dx; g.y += dy; });
  wrap('scaleStroke', (g, ax, ay, f) => { g.x = ax + (g.x - ax) * f; g.y = ay + (g.y - ay) * f; g.s *= f; });
})();
