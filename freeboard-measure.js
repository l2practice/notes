/* Free Board: measuring shapes (window.FBMeas)
   - 'len': an arrow with a head at both ends and a bar across each end; its length is written in the middle.
            Tap the number to change the unit (mm, cm, m, in, ft, px) or to say how long it really is (a scale).
   - 'ang': two arms from a corner with the arc between them and the size of the angle in degrees.
   An item: { id, t: 'meas', k: 'len' | 'ang', x, y, x2, y2 (len: the two ends; ang: corner, first arm),
              x3, y3 (ang: second arm), c, sw, fs (text size, board units), u (unit), f (scale), rad, out }
   ppi: board units to the inch. Free Board: CSS pixels, 96 (as printed at 100%). Annotation: PDF points, 72, so a
   length on a page is its length on the printed page.
   Also here, for both: the size of a shape while it is drawn or stretched (a small label by the pen). */
(function(){
  'use strict';
  const PPU = { mm: 96 / 25.4, cm: 96 / 2.54, m: 9600 / 2.54, in: 96, ft: 1152, px: 1 };
  const UNITS = ['mm', 'cm', 'm', 'in', 'ft', 'px'];
  const FONT = '"Be Vietnam Pro",system-ui,sans-serif';
  const isMeas = st => !!st && st.t === 'meas';

  const len = st => Math.hypot(st.x2 - st.x, st.y2 - st.y);
  const ppuOf = (st, u) => PPU[u || st.u || 'cm'] * (st.ppi || 96) / 96;
  let UNIT = 'cm'; try { const u = localStorage.getItem('nt-meas-unit'); if (PPU[u]) UNIT = u; } catch (e) {}
  const unit = () => UNIT;
  function setUnit(u){ if (!PPU[u]) return; UNIT = u; try { localStorage.setItem('nt-meas-unit', u); } catch (e) {} }
  function fmt(v){
    const a = Math.abs(v), d = a >= 100 ? 0 : a >= 10 ? 1 : 2;
    return (Math.round(v * 10 ** d) / 10 ** d).toFixed(d).replace(/\.?0+$/, '');
  }
  const lenText = st => fmt(len(st) / ppuOf(st) * (st.f || 1)) + ' ' + (st.u || 'cm');
  function angDeg(st){
    const a1 = Math.atan2(st.y2 - st.y, st.x2 - st.x), a2 = Math.atan2(st.y3 - st.y, st.x3 - st.x);
    let d = Math.abs(a2 - a1) * 180 / Math.PI; if (d > 180) d = 360 - d;
    return st.out ? 360 - d : d;
  }
  function angText(st){
    const d = angDeg(st);
    if (st.rad){ const r = d * Math.PI / 180, q = r / Math.PI, fr = [[1, 6], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [5, 6], [1, 1], [3, 2], [2, 1]].find(([a, b]) => Math.abs(q - a / b) < 0.002);
      if (fr) return (fr[0] === 1 && fr[1] === 1) ? 'π' : (fr[0] === 1 ? '' : fr[0]) + 'π' + (fr[1] === 1 ? '' : '/' + fr[1]);
      return fmt(r) + ' rad'; }
    const r = Math.round(d * 10) / 10; return (Math.abs(r - Math.round(r)) < 0.05 ? Math.round(r) : r.toFixed(1)) + '°';
  }
  const text = st => st.k === 'ang' ? angText(st) : lenText(st);

  /* where the text goes (its middle) and how big it is: needs a canvas to measure the words */
  const mctx = document.createElement('canvas').getContext('2d');
  function labelBox(st){
    const fs = st.fs || 14; mctx.font = '500 ' + fs + 'px ' + FONT;
    const t = text(st), w = mctx.measureText(t).width, h = fs * 1.05;
    let cx, cy;
    if (st.k === 'ang'){
      const g = angGeom(st), m = g.mid; cx = st.x + Math.cos(m) * (g.r + fs * .35) ; cy = st.y + Math.sin(m) * (g.r + fs * .35);
      // pushed out along the bisector until the box clears the arc
      const ux = Math.cos(m), uy = Math.sin(m), need = Math.abs(ux) * w / 2 + Math.abs(uy) * h / 2;
      cx = st.x + ux * (g.r + fs * .3 + need); cy = st.y + uy * (g.r + fs * .3 + need);
    } else { cx = (st.x + st.x2) / 2; cy = (st.y + st.y2) / 2; }
    return { cx, cy, w, h, t, x: cx - w / 2 - fs * .25, y: cy - h / 2 - fs * .15, W: w + fs * .5, H: h + fs * .3 };
  }
  function angGeom(st){
    const a1 = Math.atan2(st.y2 - st.y, st.x2 - st.x), a2 = Math.atan2(st.y3 - st.y, st.x3 - st.x);
    let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;   // the small turn from arm 1 to arm 2
    if (st.out) d = d > 0 ? d - 2 * Math.PI : d + 2 * Math.PI;
    const l = Math.min(Math.hypot(st.x2 - st.x, st.y2 - st.y), Math.hypot(st.x3 - st.x, st.y3 - st.y)), fs = st.fs || 14;
    const r = Math.max(fs * .9, Math.min(fs * 2.2, l * .42));
    return { a1, d, r, mid: a1 + d / 2 };
  }

  function draw(ctx, st){
    const fs = st.fs || 14, lw = Math.max(st.sw || 1.6, .3);
    ctx.save(); ctx.setLineDash([]); ctx.strokeStyle = st.c; ctx.fillStyle = st.c; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const L = labelBox(st);
    if (st.k === 'ang'){
      ctx.beginPath(); ctx.moveTo(st.x2, st.y2); ctx.lineTo(st.x, st.y); ctx.lineTo(st.x3, st.y3); ctx.stroke();
      const g = angGeom(st), deg = angDeg(st);
      ctx.lineWidth = lw * .8;
      if (Math.abs(deg - 90) < .05 && !st.out){   // a right angle: the little square
        const s = g.r * .55, u1 = [Math.cos(g.a1), Math.sin(g.a1)], u2 = [Math.cos(g.a1 + g.d), Math.sin(g.a1 + g.d)];
        ctx.beginPath(); ctx.moveTo(st.x + u1[0] * s, st.y + u1[1] * s); ctx.lineTo(st.x + (u1[0] + u2[0]) * s, st.y + (u1[1] + u2[1]) * s); ctx.lineTo(st.x + u2[0] * s, st.y + u2[1] * s); ctx.stroke();
      } else { ctx.beginPath(); ctx.arc(st.x, st.y, g.r, g.a1, g.a1 + g.d, g.d < 0); ctx.stroke(); }
    } else {
      const l = len(st) || 1e-6, ux = (st.x2 - st.x) / l, uy = (st.y2 - st.y) / l, nx = -uy, ny = ux;
      const head = Math.min(fs * .75, l * .3), hw = head * .38, bar = fs * .7;
      // the line, broken where the number is: the part inside the text box is left out
      const tIn = boxCut(st, L, ux, uy, l);
      ctx.beginPath();
      if (tIn){ ctx.moveTo(st.x + ux * head * .9, st.y + uy * head * .9); ctx.lineTo(st.x + ux * tIn[0], st.y + uy * tIn[0]); ctx.moveTo(st.x + ux * tIn[1], st.y + uy * tIn[1]); ctx.lineTo(st.x2 - ux * head * .9, st.y2 - uy * head * .9); }
      else { ctx.moveTo(st.x + ux * head * .9, st.y + uy * head * .9); ctx.lineTo(st.x2 - ux * head * .9, st.y2 - uy * head * .9); }
      ctx.stroke();
      // the bars across both ends
      ctx.lineWidth = lw * .9; ctx.beginPath();
      [[st.x, st.y], [st.x2, st.y2]].forEach(([px, py]) => { ctx.moveTo(px + nx * bar, py + ny * bar); ctx.lineTo(px - nx * bar, py - ny * bar); }); ctx.stroke();
      // the heads, pointing at the bars
      [[st.x, st.y, 1], [st.x2, st.y2, -1]].forEach(([px, py, s]) => {
        const bx = px + ux * head * s, by = py + uy * head * s;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx + nx * hw, by + ny * hw); ctx.lineTo(px + ux * head * .72 * s, py + uy * head * .72 * s); ctx.lineTo(bx - nx * hw, by - ny * hw); ctx.closePath(); ctx.fill();
      });
    }
    ctx.font = '500 ' + fs + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(L.t, L.cx, L.cy + fs * .04);
    ctx.restore();
  }
  /* how far along the line the text box starts and ends (null when the line misses it) */
  function boxCut(st, L, ux, uy, l){
    const x0 = L.x, x1 = L.x + L.W, y0 = L.y, y1 = L.y + L.H; let t0 = 0, t1 = l;
    for (const [p, d, lo, hi] of [[st.x, ux, x0, x1], [st.y, uy, y0, y1]]){
      if (Math.abs(d) < 1e-9){ if (p < lo || p > hi) return null; continue; }
      let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    }
    return t0 < t1 ? [t0, t1] : null;
  }

  function box(st){
    const L = labelBox(st), fs = st.fs || 14, xs = [st.x, st.x2, L.x, L.x + L.W], ys = [st.y, st.y2, L.y, L.y + L.H];
    if (st.k === 'ang'){ xs.push(st.x3); ys.push(st.y3); }
    else { const l = len(st) || 1, nx = -(st.y2 - st.y) / l * fs * .7, ny = (st.x2 - st.x) / l * fs * .7; xs.push(st.x + nx, st.x - nx, st.x2 + nx, st.x2 - nx); ys.push(st.y + ny, st.y - ny, st.y2 + ny, st.y2 - ny); }
    const a = Math.min(...xs), b = Math.min(...ys); return { x: a, y: b, w: Math.max(...xs) - a, h: Math.max(...ys) - b };
  }
  function dseg(px, py, ax, ay, bx, by){ const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return Math.hypot(px - ax - t * dx, py - ay - t * dy); }
  function onLabel(st, x, y, tol){ const L = labelBox(st); tol = tol || 0; return x >= L.x - tol && x <= L.x + L.W + tol && y >= L.y - tol && y <= L.y + L.H + tol; }
  function hit(st, x, y, tol){
    const w = (st.sw || 1.6) / 2 + tol;
    if (onLabel(st, x, y, tol)) return true;
    if (dseg(x, y, st.x, st.y, st.x2, st.y2) <= w) return true;
    return st.k === 'ang' && dseg(x, y, st.x, st.y, st.x3, st.y3) <= w;
  }

  /* a new one from a drag: length from where the pen went down to where it is (near level, upright or 45° it snaps);
     an angle has its corner where the pen went down; the first arm follows the pen, then (after a pause) the second */
  function snapDir(x0, y0, x1, y1, step, within){
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), a = Math.atan2(dy, dx), s = Math.round(a / step) * step;
    return Math.abs(a - s) < within ? [x0 + l * Math.cos(s), y0 + l * Math.sin(s)] : [x1, y1];
  }
  function make(k, x0, y0, x1, y1, lock, o){
    const st = Object.assign({ t: 'meas', k }, o);
    if (k === 'len'){ const q = snapDir(x0, y0, x1, y1, Math.PI / 4, .045); Object.assign(st, { x: x0, y: y0, x2: q[0], y2: q[1] }); }
    else if (lock){ const q = snapArm(x0, y0, lock[0], lock[1], x1, y1); Object.assign(st, { x: x0, y: y0, x2: lock[0], y2: lock[1], x3: q[0], y3: q[1] }); }
    else {   // before the pause: the second arm stands at 60° to the first, turned up
      const q = snapDir(x0, y0, x1, y1, Math.PI / 4, .045), a = Math.atan2(q[1] - y0, q[0] - x0) - Math.PI / 3, l = Math.hypot(q[0] - x0, q[1] - y0);
      Object.assign(st, { x: x0, y: y0, x2: q[0], y2: q[1], x3: x0 + l * Math.cos(a), y3: y0 + l * Math.sin(a) });
    }
    ['x', 'y', 'x2', 'y2', 'x3', 'y3'].forEach(p => { if (st[p] !== undefined) st[p] = Math.round(st[p] * 10) / 10; });
    return st;
  }
  /* the second arm snaps to whole 15° angles with the first (30°, 45°, 60°, 90° ... come out exact) */
  function snapArm(cx, cy, ax, ay, x, y){
    const a1 = Math.atan2(ay - cy, ax - cx), a = Math.atan2(y - cy, x - cx), l = Math.hypot(x - cx, y - cy);
    let d = a - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    const s = Math.round(d / (Math.PI / 12)) * (Math.PI / 12);
    return Math.abs(d - s) < .026 ? [cx + l * Math.cos(a1 + s), cy + l * Math.sin(a1 + s)] : [x, y];
  }
  /* an end dragged on the board: p1 / p2 / p3 are the item's points; it snaps as when it was drawn */
  function dragEnd(o, h, x, y){
    const b = Object.assign({}, o);
    if (o.k === 'len'){
      const fx = h === 'p1' ? o.x2 : o.x, fy = h === 'p1' ? o.y2 : o.y, q = snapDir(fx, fy, x, y, Math.PI / 4, .045);
      if (h === 'p1'){ b.x = q[0]; b.y = q[1]; } else { b.x2 = q[0]; b.y2 = q[1]; }
    } else if (h === 'p1'){ const dx = x - o.x, dy = y - o.y; b.x = x; b.y = y; b.x2 = o.x2 + dx; b.y2 = o.y2 + dy; b.x3 = o.x3 + dx; b.y3 = o.y3 + dy; }   // the corner carries both arms
    else if (h === 'p2'){ const q = snapArm(o.x, o.y, o.x3, o.y3, x, y); b.x2 = q[0]; b.y2 = q[1]; }
    else { const q = snapArm(o.x, o.y, o.x2, o.y2, x, y); b.x3 = q[0]; b.y3 = q[1]; }
    ['x', 'y', 'x2', 'y2', 'x3', 'y3'].forEach(p => { if (b[p] !== undefined) b[p] = Math.round(b[p] * 10) / 10; });
    return b;
  }
  const ends = st => st.k === 'ang' ? [['p1', st.x, st.y], ['p2', st.x2, st.y2], ['p3', st.x3, st.y3]] : [['p1', st.x, st.y], ['p2', st.x2, st.y2]];
  /* "Real length" typed in: the scale that makes this line that long */
  function setReal(st, v){ const l = len(st) / ppuOf(st); return l > 0 && v > 0 ? v / l : 1; }
  const value = st => st.k === 'ang' ? angDeg(st) : len(st) / ppuOf(st) * (st.f || 1);

  /* ---------- the card under a measure's number: the unit, or how long it really is ---------- */
  let card = null, C = null;
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function cardHide(){ if (card) card.hidden = true; C = null; }
  const cardShown = () => !!(card && !card.hidden);
  /* apply(patch) changes the item where it lives (with undo) and gives back the new item */
  function cardOpen(st, cx, cy, apply){
    if (!card){
      card = document.createElement('div'); card.className = 'fb-mpop'; card.hidden = true; document.body.appendChild(card);
      card.addEventListener('click', e => { const b = e.target.closest('button'); if (b) cardAct(b); });
      card.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); const b = card.querySelector('[data-mset]'); if (b) cardAct(b); } if (e.key === 'Escape'){ e.stopPropagation(); cardHide(); } });
      document.addEventListener('pointerdown', e => { if (cardShown() && !card.contains(e.target)) cardHide(); }, true);
    }
    C = { st, apply }; cardRender(); card.hidden = false;
    const w = card.offsetWidth, h = card.offsetHeight;
    card.style.left = Math.max(8, Math.min(innerWidth - w - 8, cx - w / 2)) + 'px';
    card.style.top = (cy + 18 + h < innerHeight - 8 ? cy + 18 : Math.max(8, cy - 18 - h)) + 'px';
  }
  function cardRender(){
    const st = C.st;
    if (st.k === 'ang'){
      card.innerHTML = '<div class="fb-mt">Angle <b>' + esc(text(st)) + '</b></div><div class="fb-mrow">' +
        '<button type="button" data-mang="deg" class="' + (st.rad ? '' : 'cur') + '">Degrees</button><button type="button" data-mang="rad" class="' + (st.rad ? 'cur' : '') + '">Radians</button>' +
        '<button type="button" data-mang="out" class="' + (st.out ? 'cur' : '') + '" title="Measure the other side of the corner (more than 180°)">Outside</button></div>' +
        '<div class="fb-mnote">Drag the round handles to change the arms. They click into place at 15°, 30°, 45°, 60°, 90° …</div>';
    } else {
      const u = st.u || 'cm';
      card.innerHTML = '<div class="fb-mt">Length <b>' + esc(text(st)) + '</b></div><div class="fb-mrow">' +
        UNITS.map(k => '<button type="button" data-munit="' + k + '" class="' + (k === u ? 'cur' : '') + '">' + k + '</button>').join('') + '</div>' +
        '<label for="fbMReal">Real length (' + esc(u) + '), for a drawing to scale</label><div class="fb-mreal"><input id="fbMReal" type="number" inputmode="decimal" min="0" step="any" value="' + esc(+value(st).toPrecision(6)) + '"><button type="button" data-mset="1">Set</button></div>' +
        (st.f && st.f !== 1 ? '<div class="fb-mrow" style="margin:8px 0 0"><button type="button" data-mreset="1">Back to the true length</button></div>' : '') +
        '<div class="fb-mnote">' + (st.f && st.f !== 1 ? 'Drawn to scale. Stretch it and the length follows.' : 'Measured as printed at 100%.') + '</div>';
    }
  }
  function cardAct(b){
    if (!C) return; const st = C.st, patch = {};
    if (b.dataset.munit){ patch.u = b.dataset.munit; setUnit(patch.u); }
    else if (b.dataset.mset){ const v = parseFloat(String(card.querySelector('#fbMReal').value).replace(',', '.')); if (!(v > 0)) return; patch.f = setReal(st, v); }
    else if (b.dataset.mreset) patch.f = 1;
    else if (b.dataset.mang === 'deg') patch.rad = false;
    else if (b.dataset.mang === 'rad') patch.rad = true;
    else if (b.dataset.mang === 'out') patch.out = !st.out;
    else return;
    const c = Object.assign({}, st, patch); if (c.rad === false) delete c.rad; if (c.out === false) delete c.out; if (c.f === 1) delete c.f;
    const got = C.apply(c); if (got){ C.st = got; cardRender(); }
  }

  /* ---------- the size of a shape while you draw or stretch it ---------- */
  const CIRCLEISH = { ellipse: 1, sphere: 1 };
  function sizeText(st, ppi, u){
    u = u || UNIT; const k = PPU[u] * (ppi || 96) / 96, L = v => fmt(Math.abs(v) / k);
    if (!st) return '';
    if (st.t === 'meas') return text(st);
    if (st.t === 'geo'){   // a radius (and height), the sides of a triangle or quadrilateral, or else width × height
      const z = window.FBGeo && FBGeo.sizeOf(st); if (!z) return '';
      const parts = []; if (z.r !== undefined){ parts.push('r = ' + L(z.r)); if (z.h) parts.push('h = ' + L(z.h)); }
      (z.sides || []).forEach(([n, v]) => parts.push(n + ' = ' + L(v)));
      return parts.length ? parts.join('  ·  ') + ' ' + u : L(z.w) + ' × ' + L(z.h) + ' ' + u;
    }
    if (st.k === 'img' || st.k === 'sym' || st.k === 'note') return '';
    if (st.x2 !== undefined && st.x3 === undefined){   // a line or an arrow: its length and its slope
      const dx = st.x2 - st.x, dy = st.y2 - st.y; let a = Math.round(-Math.atan2(dy, dx) * 180 / Math.PI); if (a < 0) a += 180; if (a === 180) a = 0;
      return L(Math.hypot(dx, dy)) + ' ' + u + '  ·  ' + a + '°';
    }
    if (st.bw === undefined) return '';
    const w = st.bw, h = st.bh, sq = Math.abs(w - h) < 0.5;
    if (CIRCLEISH[st.k]) return sq ? 'r = ' + L(w / 2) + ' ' + u : L(w) + ' × ' + L(h) + ' ' + u;
    if (st.k === 'semi') return 'r = ' + L(w / 2) + ' ' + u;
    if (st.k === 'cyl' || st.k === 'cone') return 'r = ' + L(w / 2) + '  ·  h = ' + L(h) + ' ' + u;
    if (st.k === 'cube') return 'a = ' + L(w) + ' ' + u;
    if (sq && (st.k === 'rect' || st.k === 'rhomb')) return 'a = ' + L(w) + ' ' + u;
    return L(w) + ' × ' + L(h) + ' ' + u;
  }
  let pillEl = null;
  function pill(t, cx, cy){
    if (!t){ pillHide(); return; }
    if (!pillEl){ pillEl = document.createElement('div'); pillEl.className = 'fb-mpill'; document.body.appendChild(pillEl); }
    pillEl.textContent = t; pillEl.hidden = false;
    const w = pillEl.offsetWidth, h = pillEl.offsetHeight; let x = cx + 18, y = cy + 20;
    if (x + w > innerWidth - 6) x = cx - 18 - w; if (y + h > innerHeight - 6) y = cy - 20 - h;
    pillEl.style.left = Math.max(6, x) + 'px'; pillEl.style.top = Math.max(6, y) + 'px';
  }
  function pillHide(){ if (pillEl) pillEl.hidden = true; }
  // the card and the label look the same in Annotation and in Free Board
  { const css = document.createElement('style'); css.textContent =
    '.fb-mpop{position:fixed;z-index:2147483000;background:#fffdfb;color:#252b39;border:1px solid #0000001a;border-radius:16px;box-shadow:0 14px 40px #0002,0 2px 6px #0001;padding:12px;width:248px;font:13px/1.35 "Be Vietnam Pro",system-ui,sans-serif}' +
    '.fb-mpop[hidden],.fb-mpill[hidden]{display:none}' +
    '.fb-mpop .fb-mt{font-weight:600;font-size:13.5px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:baseline;gap:8px}.fb-mpop .fb-mt b{font-weight:700;font-size:15px}' +
    '.fb-mpop .fb-mrow{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}' +
    '.fb-mpop button{font:inherit;border:1px solid #0000001f;background:#fff;color:inherit;border-radius:10px;padding:6px 11px;min-height:34px;cursor:pointer}.fb-mpop button.cur{background:#252b39;color:#fff;border-color:#252b39}' +
    '.fb-mpop label{display:block;font-size:12px;color:#6b6259;margin:2px 0 4px}.fb-mpop .fb-mreal{display:flex;gap:6px}' +
    '.fb-mpop input{flex:1;min-width:0;font:inherit;font-size:16px;border:1px solid #0000002a;border-radius:10px;padding:6px 9px;background:#fff;color:inherit}.fb-mpop .fb-mnote{font-size:11.5px;color:#7a7067;margin-top:6px}' +
    '.fb-mpill{position:fixed;z-index:2147483001;pointer-events:none;background:#252b39ee;color:#fff;font:600 12.5px/1 "Be Vietnam Pro",system-ui,sans-serif;padding:7px 10px;border-radius:9px;box-shadow:0 4px 14px #0003;white-space:nowrap;font-variant-numeric:tabular-nums}';
    document.head.appendChild(css); }

  // the shared stroke functions learn the new item (as freeboard-geo.js does); `at` = where the item is among the arguments
  const wrap = (name, fn, at) => { const old = window[name]; if (typeof old !== 'function') return; window[name] = function(){ const st = arguments[at || 0]; return isMeas(st) ? fn.apply(this, arguments) : old.apply(this, arguments); }; };
  wrap('bboxOf', st => box(st));
  wrap('strokeHit', (st, x, y, tol) => hit(st, x, y, tol || 0));
  wrap('drawStroke', (ctx, st) => draw(ctx, st), 1);
  wrap('moveStroke', (st, dx, dy) => { ['x', 'x2', 'x3'].forEach(p => { if (st[p] !== undefined) st[p] += dx; }); ['y', 'y2', 'y3'].forEach(p => { if (st[p] !== undefined) st[p] += dy; }); });
  wrap('scaleStroke', (st, ax, ay, f) => {
    const r = v => Math.round(v * 10) / 10;
    ['x', 'x2', 'x3'].forEach(p => { if (st[p] !== undefined) st[p] = r(ax + (st[p] - ax) * f); }); ['y', 'y2', 'y3'].forEach(p => { if (st[p] !== undefined) st[p] = r(ay + (st[p] - ay) * f); });
    st.fs = r(Math.max(2, (st.fs || 14) * f)); st.sw = Math.max(.1, Math.round((st.sw || 1.6) * f * 100) / 100);
  });

  const lenStr = (v, ppi, u) => { u = u || UNIT; return fmt(Math.abs(v) / (PPU[u] * (ppi || 96) / 96)) + ' ' + u; };
  window.FBMeas = { lenStr, isMeas, make, draw, box, hit, onLabel, labelBox, dragEnd, ends, text, value, setReal, UNITS, PPU, angDeg, unit, setUnit, cardOpen, cardHide, cardShown, sizeText, pill, pillHide };
})();
