/* Geometry and graphs: the panel and the taps that build a figure, shared by Free Board and Annotation.
   The engine (figures, drawing, picking, templates, graphs) is freeboard-geo.js (window.FBGeo).

   A figure is one item (t 'geo') in a list of drawings. The host (the board, or a page of a document) says what that
   list is and how a change is kept:
     items()          the list                      setItems(list)   replace it (no undo)
     undo()           remember the list for Undo    changed()        save and repaint
     redraw()         repaint only                  z()              screen pixels to one unit of the list
     pen()            { c: colour, w: width }        prefs()          { mode, arcs, val, tri }, kept by the host; savePrefs()
     hitTop(x, y)     the id of the item under (x, y), or null
     setSel(ids)      select these items            bb(st)           an item's box
     mid()            [x, y]: the middle of what you can see (where axes go)
     room()           screen pixels a new set of axes may take
     body()           the panel's body element      forget(st)       an item changed in place (drop cached boxes)
     onTool()         make Geometry the current tool
     pre              id prefix of the panel's parts ('fbGeo', 'anGeo') */
(function(){
  'use strict';
  const GEO = window.FBGeo; if (!GEO) return;
  const r1 = v => Math.round(v * 10) / 10;
  const cloneOf = o => JSON.parse(JSON.stringify(o));
  const idx = (L, id) => L.findIndex(s => s.id === id);
  const MODES = [
    ['move', 'Move', 'Drag a point, or a name to place it. Tap a figure to select it.'],
    ['pt', 'Point', 'Tap the page, a line or a circle.'],
    ['seg', 'Segment', 'Tap two points.'], ['line', 'Line', 'Tap two points.'], ['ray', 'Ray', 'Tap where it starts, then a point it passes.'], ['vec', 'Vector', 'Tap where it starts, then where it ends.'],
    ['poly', 'Polygon', 'Tap the corners; tap the first corner again to close.'],
    ['circ', 'Circle', 'Tap the centre, then a point on the circle.'], ['circ3', 'Circle, 3 points', 'Tap three points.'],
    ['mid', 'Midpoint', 'Tap a segment, or two points.'], ['perp', 'Perpendicular', 'Tap a line and a point.'], ['par', 'Parallel', 'Tap a line and a point.'],
    ['pbis', 'Perp. bisector', 'Tap a segment, or two points.'], ['abis', 'Angle bisector', 'Tap A, the vertex, then B.'], ['foot', 'Altitude', 'Tap a point and a line: the foot and the right angle are drawn.'],
    ['isect', 'Intersection', 'Tap two lines or circles.'], ['tan', 'Tangent', 'Tap a circle and a point.'], ['ang', 'Angle', 'Tap A, the vertex, then B.'],
    ['tick', 'Equal marks', 'Tap a segment: 1, 2, 3 marks, then none.'], ['dash', 'Dashed', 'Tap a line or a circle.'], ['hide', 'Hide', 'Tap something to hide it.'],
    ['name', 'Rename', 'Tap a point to name it.'], ['del', 'Delete', 'Tap something to delete it (and what is built on it).']
  ];
  const TPL = [
    ['Triangles', ['tri', 'iso', 'equi', 'right', 'rightiso']],
    ['Quadrilaterals', ['quad', 'trap', 'isotrap', 'righttrap', 'para', 'rect', 'rhombus', 'square']],
    ['Circles', ['circle', 'cirtri', 'cirquad', 'tangents', 'twocirc']],
    ['Solids', ['tetra', 'pyr4', 'prism3', 'cuboid', 'cube', 'cone', 'cyl', 'sphere']]
  ];
  const TRI = [['alt', 'Altitudes'], ['med', 'Medians'], ['bis', 'Bisectors'], ['pb', 'Perp. bisectors'], ['cc', 'Circumcircle'], ['ic', 'Incircle']];
  const GRAPH_COLS = ['#364bfe', '#fe423c', '#14935a', '#9a3fe0', '#e07b00'];
  const isLineV = v => GEO.isLine(v), isCircV = v => GEO.isCirc(v), isPtV = v => GEO.isPt(v);
  const seen = o => !o.h && !o.uh;

  function create(H){
    const C = { GP: { ids: [], gid: null, arm: null }, msg: '', geoId: null };
    const GP = C.GP, pf = () => H.prefs();
    const $in = sel => { const b = H.body(); return b ? b.querySelector(sel) : null; };
    const mode = () => MODES.find(m => m[0] === pf().mode) || MODES[0];
    const item = id => { const L = H.items(), i = idx(L, id); return i >= 0 && L[i].t === 'geo' ? L[i] : null; };
    const tolL = (g, touch) => (touch ? 18 : 11) / H.z() / g.s;
    const toLocal = (g, x, y) => [(x - g.x) / g.s, (y - g.y) / g.s];
    function put(w){ const L = H.items().slice(), i = idx(L, w.id); if (i < 0) return; L[i] = w; H.setItems(L); }
    function reset(msg){ GP.ids = []; C.msg = msg || ''; hint(); H.redraw(); }
    function hint(){
      const el = $in('.fb-ghint'); if (!el) return; const m = mode();
      el.textContent = C.msg || (m[1] + (GP.ids.length ? ' · ' + GP.ids.length + ' picked' : '') + ': ' + m[2]);
      el.classList.toggle('err', /^!/.test(C.msg)); if (/^!/.test(C.msg)) el.textContent = C.msg.slice(1);
    }
    /* the figure a tap belongs to: one under the pen, else the one being built if the tap is near it */
    function target(x, y){
      const pending = GP.ids.length && item(GP.gid); if (pending) return pending;   // a step that has begun finishes in its own figure
      const L = H.items(), tol = 30 / H.z();
      for (let i = L.length - 1; i >= 0; i--){ const st = L[i]; if (st.t !== 'geo') continue; const b = H.bb(st); if (x >= b.x - tol && x <= b.x + b.w + tol && y >= b.y - tol && y <= b.y + b.h + tol) return st; }
      const cur = item(C.geoId); if (cur){ const b = H.bb(cur), m = 400 / H.z(); if (x >= b.x - m && x <= b.x + b.w + m && y >= b.y - m && y <= b.y + b.h + m) return cur; }
      return null;
    }
    function newGeo(x, y, objs){
      const p = H.pen(); return { id: uid(), t: 'geo', x: r1(x), y: r1(y), s: 1 / H.z(), lw: Math.max(1.4, Math.min(5, p.w)), fs: 17, c: p.c, objs: objs || [], n: 0 };
    }
    /* a point under the pen, or a new one: on a line or circle, where two of them cross, or free */
    function pickPoint(w, lx, ly, tol, make){
      const hit = GEO.pick(w, lx, ly, tol, (o, v) => seen(o) && isPtV(v)); if (hit) return { id: hit.id, made: false };
      if (!make) return null;
      const curves = GEO.pickAll(w, lx, ly, tol, (o, v) => seen(o) && (isLineV(v) || isCircV(v)));
      if (curves.length >= 2){
        let best = null, bd = 1e9;
        for (let a = 0; a < curves.length; a++) for (let b = a + 1; b < curves.length; b++) for (const i of [0, 1]){
          const t = { objs: w.objs.concat([{ id: '__t', k: 'isect', a: curves[a].id, b: curves[b].id, i }]) }, v = GEO.compute(t).get('__t');
          if (v){ const d = Math.hypot(v.x - lx, v.y - ly); if (d < bd){ bd = d; best = { a: curves[a].id, b: curves[b].id, i }; } }
        }
        if (best && bd <= tol * 1.4) return { id: GEO.addObj(w, { k: 'isect', a: best.a, b: best.b, i: best.i, n: GEO.nextName(w) }), made: true };
      }
      if (curves.length){ const c = GEO.pick(w, lx, ly, tol, (o, v) => seen(o) && (isLineV(v) || isCircV(v))), t = GEO.paramOn(w, c.id, lx, ly); if (t !== null) return { id: GEO.addObj(w, { k: 'on', o: c.id, t, n: GEO.nextName(w) }), made: true }; }
      return { id: GEO.addObj(w, { k: 'pt', x: r1(lx), y: r1(ly), n: GEO.nextName(w) }), made: true };
    }
    const pickKind = (w, lx, ly, tol, test) => GEO.pick(w, lx, ly, tol, (o, v) => seen(o) && !!v && test(o, v));
    const colourOf = w => H.pen().c.toLowerCase() !== String(w.c).toLowerCase() ? { c: H.pen().c } : {};
    const addTo = (w, o) => GEO.addObj(w, Object.assign(o, colourOf(w)));
    /* one tap of the current step; returns true when the figure changed */
    function step(w, lx, ly, tol){
      const md = pf().mode, V = GEO.compute(w), obj = id => w.objs.find(o => o.id === id);
      const takePt = () => pickPoint(w, lx, ly, tol, true);
      const twoPts = (make) => { const r = takePt(); if (GP.ids.length && GP.ids[0] === r.id) return r.made; GP.ids.push(r.id); if (GP.ids.length === 2){ make(GP.ids[0], GP.ids[1]); GP.ids = []; } return true; };
      if (md === 'move') return false;
      if (md === 'pt'){ return takePt().made; }
      if (md === 'seg' || md === 'line' || md === 'ray' || md === 'vec') return twoPts((a, b) => addTo(w, { k: md, a, b }));
      if (md === 'circ') return twoPts((o, p) => addTo(w, { k: 'circ', o, p }));
      if (md === 'poly'){
        const r = takePt();
        if (GP.ids.length >= 3 && r.id === GP.ids[0]){ addTo(w, { k: 'seg', a: GP.ids[GP.ids.length - 1], b: r.id }); GP.ids = []; return true; }
        if (GP.ids.length && GP.ids[GP.ids.length - 1] === r.id) return r.made;
        if (GP.ids.length) addTo(w, { k: 'seg', a: GP.ids[GP.ids.length - 1], b: r.id });
        GP.ids.push(r.id); return true;
      }
      if (md === 'circ3' || md === 'abis' || md === 'ang'){
        const r = takePt(); if (GP.ids.includes(r.id)) return r.made; GP.ids.push(r.id);
        if (GP.ids.length === 3){ const [a, o, b] = GP.ids; GP.ids = [];
          if (md === 'circ3') addTo(w, { k: 'circ3', a, b: o, c: b });
          else if (md === 'abis') addTo(w, { k: 'abis', a, o, b });
          else addTo(w, { k: 'ang', a, o, b, m: pf().arcs, v: pf().val ? 1 : 0 }); }
        return true;
      }
      if (md === 'mid' || md === 'pbis'){
        if (!GP.ids.length && !pickPoint(w, lx, ly, tol, false)){ const s = pickKind(w, lx, ly, tol, o => o.k === 'seg' || o.k === 'vec'); if (s){ if (md === 'mid') addTo(w, { k: 'mid', a: s.a, b: s.b, n: GEO.nextName(w, 'M') }); else addTo(w, { k: 'pbis', a: s.a, b: s.b }); return true; } }
        return twoPts((a, b) => { if (md === 'mid') addTo(w, { k: 'mid', a, b, n: GEO.nextName(w, 'M') }); else addTo(w, { k: 'pbis', a, b }); });
      }
      if (md === 'perp' || md === 'par' || md === 'foot' || md === 'tan'){
        // a point and a line (or a circle, for a tangent), in either order
        const isTarget = (o, v) => md === 'tan' ? isCircV(v) : isLineV(v);
        let made = false, id = null; const pt = pickPoint(w, lx, ly, tol, false);
        if (pt) id = pt.id; else { const L = pickKind(w, lx, ly, tol, isTarget); if (L) id = L.id; else { const r = takePt(); id = r.id; made = true; } }
        if (GP.ids.includes(id)) return made;
        GP.ids.push(id);
        const p = GP.ids.find(i => isPtV(GEO.compute(w).get(i))), l = GP.ids.find(i => { const o = obj(i), v = GEO.compute(w).get(i); return o && v && isTarget(o, v); });
        if (GP.ids.length >= 2 && !(p && l)){ GP.ids = [id]; return made; }
        if (!(p && l)) return true;
        GP.ids = [];
        if (md === 'perp' || md === 'par') addTo(w, { k: md, p, l });
        else if (md === 'foot'){
          const f = addTo(w, { k: 'foot', p, l, n: GEO.nextName(w, 'H') }), V2 = GEO.compute(w), L = V2.get(l), F = V2.get(f), dl = L.dir.x * L.dir.x + L.dir.y * L.dir.y || 1;
          const tf = ((F.x - L.p.x) * L.dir.x + (F.y - L.p.y) * L.dir.y) / dl;
          const q = GEO.addObj(w, { k: 'on', o: l, t: tf + (tf > .5 ? -.35 : .35), h: 1 });
          addTo(w, { k: 'seg', a: p, b: f }); addTo(w, { k: 'ang', a: p, o: f, b: q, m: 1 });
        } else {
          const Cc = GEO.compute(w).get(l), P0 = GEO.compute(w).get(p), d = Math.hypot(P0.x - Cc.cx, P0.y - Cc.cy);
          if (Math.abs(d - Cc.r) <= tol * 1.5){ const po = obj(p); if (po.k === 'pt'){ po.k = 'on'; po.o = l; po.t = Math.atan2(P0.y - Cc.cy, P0.x - Cc.cx); delete po.x; delete po.y; } addTo(w, { k: 'tan', p, c: l }); }
          else if (d > Cc.r){ [0, 1].forEach(i => { const t = addTo(w, { k: 'tanpt', p, c: l, i, n: GEO.nextName(w) }); addTo(w, { k: 'seg', a: p, b: t }); }); }
          else C.msg = '!That point is inside the circle: there is no tangent from it.';
        }
        return true;
      }
      if (md === 'isect'){
        const c = pickKind(w, lx, ly, tol, (o, v) => isLineV(v) || isCircV(v)); if (!c || GP.ids.includes(c.id)) return false;
        GP.ids.push(c.id); if (GP.ids.length < 2) return true;
        const [a, b] = GP.ids; GP.ids = []; let n = 0;
        for (const i of [0, 1]){ const t = { objs: w.objs.concat([{ id: '__t', k: 'isect', a, b, i }]) }; if (GEO.compute(t).get('__t') && !(i === 1 && isLineV(V.get(a)) && isLineV(V.get(b)))){ addTo(w, { k: 'isect', a, b, i, n: GEO.nextName(w) }); n++; } }
        if (!n) C.msg = '!Those two do not cross.';
        return true;
      }
      // the rest act on one thing under the pen; a point first, then whatever is closest
      const any = () => { const r = pickPoint(w, lx, ly, tol, false); return r ? obj(r.id) : pickKind(w, lx, ly, tol, () => true); };
      if (md === 'tick'){ const s = pickKind(w, lx, ly, tol, o => o.k === 'seg' || o.k === 'vec'); if (!s) return false; s.tk = ((s.tk || 0) + 1) % 4; return true; }
      if (md === 'dash'){ const s = pickKind(w, lx, ly, tol, (o, v) => !isPtV(v) && o.k !== 'ang' && o.k !== 'axes' && o.k !== 'axes3'); if (!s) return false; s.d = s.d ? 0 : 1; return true; }
      if (md === 'hide'){ const s = any(); if (!s) return false; s.uh = 1; return true; }
      if (md === 'name'){ const r = pickPoint(w, lx, ly, tol, false); if (!r) return false; const o = obj(r.id), nm = prompt('Name of the point', o.n || ''); if (nm === null) return false; o.n = nm.trim().slice(0, 8); return true; }
      if (md === 'del'){ const s = any(); if (!s) return false; GEO.removeObj(w, s.id); return true; }
      return false;
    }
    /* a tap (the pen went down and up without moving) */
    function tap(x, y, touch){
      C.msg = '';
      if (pf().mode === 'move'){   // Move: a tap picks a figure (or anything) for Duplicate, Delete, moving and sizing
        const L = H.items(); let id = H.hitTop(x, y);
        if (!id) for (let i = L.length - 1; i >= 0 && !id; i--){ const st = L[i]; if (st.t !== 'geo') continue; const q = GEO.seenBox(st), bx = st.x + q.x * st.s, by = st.y + q.y * st.s; if (x >= bx && x <= bx + q.w * st.s && y >= by && y <= by + q.h * st.s) id = st.id; }   // inside the figure counts too
        H.setSel(id ? [id] : []); const it = id && L.find(s => s.id === id);
        if (it && it.t === 'geo'){ C.geoId = id; GP.gid = id; GP.ids = []; }
        hint(); H.redraw(); return;
      }
      H.setSel([]);
      const g = target(x, y);
      if (g && g.id !== GP.gid){ GP.ids = []; }
      const builds = ['pt', 'seg', 'line', 'ray', 'vec', 'poly', 'circ', 'circ3'].includes(pf().mode);
      if (!g && !builds){ C.msg = '!Tap a figure. To start one, choose Point, Segment, Circle… or a ready-made figure.'; hint(); return; }
      const fresh = !g, w = g ? cloneOf(g) : newGeo(x, y);
      GP.ids = GP.ids.filter(id => w.objs.some(o => o.id === id));   // after an undo, a picked thing may be gone
      const [lx, ly] = toLocal(w, x, y), before = JSON.stringify(w.objs);
      step(w, lx, ly, tolL(w, touch));
      C.geoId = w.id; GP.gid = w.id;
      if (JSON.stringify(w.objs) !== before){
        H.undo();
        if (!w.objs.length){ H.setItems(H.items().filter(s => s.id !== w.id)); C.geoId = null; }
        else if (fresh) H.setItems(H.items().concat([w]));
        else put(w);
        H.changed();
      }
      hint(); H.redraw();
    }
    /* a free point (or a name, in Move) under the pen, to drag */
    function grab(x, y, touch){
      const L = H.items();
      for (let i = L.length - 1; i >= 0; i--){
        const st = L[i]; if (st.t !== 'geo') continue; const b = H.bb(st), m = 30 / H.z();
        if (x < b.x - m || x > b.x + b.w + m || y < b.y - m || y > b.y + b.h + m) continue;
        const [lx, ly] = toLocal(st, x, y), tol = tolL(st, touch);
        const p = GEO.pick(st, lx, ly, tol, (o, v) => seen(o) && isPtV(v) && GEO.draggable(o)); if (p) return { gid: st.id, oid: p.id };
        if (pf().mode === 'move'){ const lb = GEO.labelAt(st, lx, ly); if (lb) return { gid: st.id, oid: lb.id, label: true, lo: (lb.lo || [0, 0]).slice() }; }
      }
      return null;
    }
    /* g: { drag (from grab), x0, y0, cur }. The first move remembers the list for Undo. */
    function drag(g, x, y){
      if (!g.cur){ const L = H.items(), i = idx(L, g.drag.gid); if (i < 0) return; H.undo(); const c = cloneOf(L[i]), N = L.slice(); N[i] = c; H.setItems(N); g.cur = c; C.geoId = c.id; }
      const w = g.cur, [lx, ly] = toLocal(w, x, y), o = w.objs.find(q => q.id === g.drag.oid); if (!o) return;
      if (g.drag.label){ o.lo = [r1(g.drag.lo[0] + (x - g.x0) / w.s), r1(g.drag.lo[1] + (y - g.y0) / w.s)]; }
      else GEO.dragTo(w, o.id, lx, ly);
      H.forget(w);
    }
    function place(g){ H.undo(); H.setItems(H.items().concat([g])); C.geoId = g.id; GP.gid = g.id; GP.ids = []; H.changed(); }
    /* a ready-made figure is not put down at once: pick it, then drag it out, its size shown as it grows */
    function template(k){
      if (k === 'oxy' || k === 'oxyz'){   // axes have no size to choose: they go in the middle of the view
        const t = GEO.templates[k](pf().tri), [cx, cy] = H.mid(), g = newGeo(cx, cy, t.objs); g.n = t.n;
        { const wb = GEO.worldBox(Object.assign({}, g, { x: 0, y: 0, s: 1 })), f = Math.min(1, H.room() / Math.max(wb.w, wb.h)); g.s *= f; g.lw /= f; g.fs /= f; }   // lines and names keep their size on screen
        g.lw = Math.max(1.4, Math.min(3, H.pen().w));
        GP.arm = null; place(g); pf().mode = 'move'; H.savePrefs(); syncPanel(); C.msg = (GEO.TEMPLATE_NAMES[k] || 'Figure') + ' placed. Drag its free points to fit your problem.'; hint(); return;
      }
      GP.arm = GP.arm === k ? null : k; syncPanel();
      C.msg = GP.arm ? (GEO.TEMPLATE_NAMES[k] || 'Figure') + ': drag from one corner to the other. Its size shows as you go.' : ''; hint();
    }
    /* the figure k, fitted to the box dragged from (x0, y0) to (x1, y1); it keeps its shape and grows from the corner where the drag began */
    function tplIn(k, x0, y0, x1, y1){
      const t = GEO.templates[k](pf().tri), z = H.z(), g = newGeo(0, 0, t.objs); g.n = t.n;
      const dw = Math.abs(x1 - x0), dh = Math.abs(y1 - y0); if (Math.max(dw, dh) * z < 6) return null;
      const b = GEO.seenBox(g); if (!(b.w > 0 || b.h > 0)) return null;
      const s = Math.max(b.w > 0 ? dw / b.w : 0, b.h > 0 ? dh / b.h : 0);   // what shows of the figure spans the drag; it keeps its shape
      g.s = s; g.lw = Math.max(1.4, Math.min(5, H.pen().w)) / (s * z); g.fs = 17 / (s * z);   // lines and names keep their size on screen
      g.x = r1((x1 >= x0 ? x0 : x0 - b.w * s) - b.x * s); g.y = r1((y1 >= y0 ? y0 : y0 - b.h * s) - b.y * s);
      return g;
    }
    /* g: { k, x0, y0, moved, cur }: the armed figure follows the drag */
    function tplStep(g, x, y){
      if (!g.moved && Math.hypot(x - g.x0, y - g.y0) * H.z() < 6) return;
      const f = tplIn(g.k, g.x0, g.y0, x, y); if (!f) return;
      if (!g.moved){ g.moved = true; H.undo(); H.setItems(H.items().concat([f])); }
      else { const L = H.items().slice(), i = g.cur ? idx(L, g.cur.id) : -1; if (i >= 0){ f.id = g.cur.id; L[i] = f; H.setItems(L); } }
      g.cur = f;
    }
    /* the drag is over: the figure is selected, ready for Move. false: it was only a tap */
    function tplEnd(g){
      if (!g.moved || !g.cur){ C.msg = (GEO.TEMPLATE_NAMES[g.k] || 'Figure') + ': drag to draw it. Its size shows as you go.'; hint(); H.redraw(); return false; }
      GP.arm = null; C.geoId = g.cur.id; GP.gid = g.cur.id; GP.ids = []; pf().mode = 'move'; H.savePrefs(); H.setSel([g.cur.id]); syncPanel();
      C.msg = (GEO.TEMPLATE_NAMES[g.k] || 'Figure') + ' drawn. Drag its points to fit your problem, or the figure to move it.'; hint(); H.changed(); return true;
    }
    function graph(text){
      let r; try { r = GEO.readInput(text); } catch (e) { C.msg = '!' + (e.message ? e.message.replace(/\.?$/, '.') : 'Could not read that.') + ' Try y = x^2 - 2x + 1, x^2 + y^2 = 9 or A(2; 3).'; hint(); return false; }
      const three = r.kind === 'point' && r.v.length === 3, need = three ? 'axes3' : 'axes';
      let g = item(C.geoId), ax = g && g.objs.find(o => o.k === need), w;
      if (ax){ w = cloneOf(g); }
      else { const t = GEO.templates[three ? 'oxyz' : 'oxy'](), [cx, cy] = H.mid(); w = newGeo(cx, cy, t.objs); w.n = t.n; w.lw = Math.max(1.4, Math.min(3, H.pen().w)); ax = w.objs[0]; g = null;
        const wb = GEO.worldBox(Object.assign({}, w, { x: 0, y: 0, s: 1 })), f = Math.min(1, H.room() / Math.max(wb.w, wb.h)); w.s *= f; w.lw /= f; w.fs /= f; }
      if (r.kind === 'point'){
        if (three) GEO.addObj(w, { k: 'p3', ax: ax.id, u: r.v[0], v: r.v[1], w: r.v[2], n: r.name || GEO.nextName(w), pr: 1 });
        else GEO.addObj(w, { k: 'cpt', ax: ax.id, u: r.v[0], v: r.v[1], n: r.name || GEO.nextName(w) });
      } else {
        const n = w.objs.filter(o => o.k === 'fn' || o.k === 'eq').length, own = colourOf(w).c;
        GEO.addObj(w, { k: r.kind, e: r.e, ax: ax.id, c: own || GRAPH_COLS[n % GRAPH_COLS.length] });
      }
      if (g){ H.undo(); put(w); C.geoId = w.id; H.changed(); } else place(w);
      C.msg = ''; hint(); syncRange(); return true;
    }
    const axesOf = () => { const g = item(C.geoId); return g && g.objs.find(o => o.k === 'axes'); };
    function syncRange(){ const a = axesOf(), box = $in('.fb-grange'); if (!box) return; box.hidden = !a; if (!a) return; [['x0', a.xr[0]], ['x1', a.xr[1]], ['y0', a.yr[0]], ['y1', a.yr[1]]].forEach(([k, v]) => { const el = box.querySelector('[data-r="' + k + '"]'); if (el && document.activeElement !== el) el.value = v; }); }
    function setRange(){
      const g = item(C.geoId); if (!g) return; const box = $in('.fb-grange'), val = k => parseFloat((box.querySelector('[data-r="' + k + '"]').value || '').replace(',', '.'));
      const x0 = val('x0'), x1 = val('x1'), y0 = val('y0'), y1 = val('y1'); if (![x0, x1, y0, y1].every(isFinite) || x1 - x0 < 1 || y1 - y0 < 1 || x1 - x0 > 200 || y1 - y0 > 200) return;
      const w = cloneOf(g), a = w.objs.find(o => o.k === 'axes'); if (!a) return;
      const u = a.u * Math.min((a.xr[1] - a.xr[0]) / (x1 - x0), (a.yr[1] - a.yr[0]) / (y1 - y0));   // the picture keeps its size: the unit shrinks when the range grows
      a.xr = [x0, x1]; a.yr = [y0, y1]; a.u = Math.round(u * 100) / 100;
      H.undo(); put(w); H.changed();
    }
    function panelHTML(){
      const P = pf(), pre = H.pre, chip = (attr, val, label, cur) => '<button type="button" class="sym-chip fb-gc' + (cur ? ' cur' : '') + '" ' + attr + '="' + val + '">' + label + '</button>';
      let h = '<div class="fb-ghint" id="' + pre + 'Hint"></div>';
      h += '<div class="fb-gsec"><div class="fb-gh">Build</div><div class="fb-gchips">' + MODES.map(m => chip('data-gm', m[0], m[1], P.mode === m[0])).join('') + '</div>';
      h += '<div class="fb-gopts"><label><input type="checkbox" data-go="val"' + (P.val ? ' checked' : '') + '> Show degrees</label><span>Arcs ' + [1, 2, 3].map(n => chip('data-arcs', n, String(n), P.arcs === n)).join('') + '</span></div>';
      h += '<div class="fb-gopts">' + chip('data-gx', 'new', 'New figure') + chip('data-gx', 'unhide', 'Show hidden') + '</div></div>';
      h += '<div class="fb-gsec"><div class="fb-gh">Graphs</div><div class="fb-gchips">' + chip('data-gt', 'oxy', 'Axes Oxy') + chip('data-gt', 'oxyz', 'Axes Oxyz') + '</div>';
      h += '<div class="fb-gin"><input type="text" id="' + pre + 'In" data-gin="1" placeholder="y = x^2 - 2x · x^2 + y^2 = 9 · A(2; 3)" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button type="button" class="sym-chip fb-gc" data-gx="add">Add</button></div>';
      h += '<div class="fb-grange" id="' + pre + 'Range" hidden>x from <input data-r="x0" inputmode="decimal"> to <input data-r="x1" inputmode="decimal"> · y from <input data-r="y0" inputmode="decimal"> to <input data-r="y1" inputmode="decimal"></div>';
      h += '<div class="fb-gnote">Lines: y = 2x + 1 or 2x − y + 3 = 0. Conics: x^2/9 + y^2/4 = 1, y^2 = 4x, x^2/4 − y^2 = 1. Circles: (x − 1)^2 + (y + 2)^2 = 4. Points in space: M(1; 2; 3) on Oxyz.</div></div>';
      TPL.forEach(([title, ks], gi) => {
        h += '<div class="fb-gsec"><div class="fb-gh">' + title + '</div><div class="fb-gchips">' + ks.map(k => chip('data-gt', k, GEO.TEMPLATE_NAMES[k], GP.arm === k)).join('') + '</div>';
        if (!gi) h += '<div class="fb-gopts fb-gtri">With ' + TRI.map(([k, l]) => '<label><input type="checkbox" data-gtri="' + k + '"' + (P.tri[k] ? ' checked' : '') + '> ' + l + '</label>').join('') + '</div>';
        h += '</div>';
      });
      return h;
    }
    function syncPanel(){
      const b = H.body(); if (!b) return; const P = pf();
      b.querySelectorAll('[data-gm]').forEach(c => c.classList.toggle('cur', c.dataset.gm === P.mode));
      b.querySelectorAll('[data-arcs]').forEach(c => c.classList.toggle('cur', +c.dataset.arcs === P.arcs));
      b.querySelectorAll('[data-gt]').forEach(c => c.classList.toggle('cur', c.dataset.gt === GP.arm));
      hint(); syncRange();
    }
    /* fill the panel and answer its buttons (once per body element) */
    function open(){
      const b = H.body(); if (!b) return; b.innerHTML = panelHTML(); hint(); syncRange();
      if (b._geoBound) return; b._geoBound = true;
      b.addEventListener('click', e => {
        const m = e.target.closest('[data-gm]'); if (m){ pf().mode = m.dataset.gm; GP.arm = null; H.savePrefs(); H.onTool(); reset(); syncPanel(); return; }
        const a = e.target.closest('[data-arcs]'); if (a){ pf().arcs = +a.dataset.arcs; H.savePrefs(); syncPanel(); return; }
        const t = e.target.closest('[data-gt]'); if (t){ H.onTool(); template(t.dataset.gt); return; }
        const x = e.target.closest('[data-gx]'); if (!x) return;
        if (x.dataset.gx === 'new'){ C.geoId = null; GP.gid = null; reset('The next point starts a new figure.'); }
        else if (x.dataset.gx === 'unhide'){ const g = item(C.geoId); if (!g || !g.objs.some(o => o.uh)){ C.msg = '!Nothing is hidden in this figure.'; hint(); return; } const w = cloneOf(g); w.objs.forEach(o => delete o.uh); H.undo(); put(w); H.changed(); }
        else if (x.dataset.gx === 'add'){ const inp = b.querySelector('[data-gin]'); H.onTool(); if (inp.value.trim() && graph(inp.value)) inp.value = ''; }
      });
      b.addEventListener('change', e => {
        const o = e.target.closest('[data-go]'); if (o){ pf().val = !!o.checked; H.savePrefs(); return; }
        const tr = e.target.closest('[data-gtri]'); if (tr){ pf().tri[tr.dataset.gtri] = !!tr.checked; H.savePrefs(); return; }
        if (e.target.closest('[data-r]')) setRange();
      });
      b.addEventListener('keydown', e => {
        if (e.key === 'Enter' && e.target.matches('[data-gin]')){ e.preventDefault(); H.onTool(); if (e.target.value.trim() && graph(e.target.value)) e.target.value = ''; }
        if (e.key === 'Enter' && e.target.closest('[data-r]')){ e.preventDefault(); setRange(); }
      });
    }
    /* what is picked for the step, in orange; the figure being built gets a faint frame. ctx is in the list's units. */
    function overlay(c){
      const g = item(C.geoId); if (!g) return;
      const z = H.z(), b = H.bb(g); c.save(); c.strokeStyle = '#f9731655'; c.lineWidth = 1 / z; c.setLineDash([5 / z, 4 / z]); c.strokeRect(b.x, b.y, b.w, b.h); c.setLineDash([]);
      if (GP.gid === g.id && GP.ids.length){
        const V = GEO.compute(g), hi = Object.assign({}, g, { c: '#f97316', lw: (g.lw || 2) * 1.9, objs: g.objs.map(o => Object.assign({}, o, { c: undefined, n: undefined, h: GP.ids.includes(o.id) ? 0 : 1 })) });
        GEO.draw(c, hi);
        GP.ids.forEach(id => { const v = V.get(id); if (isPtV(v)){ const X = g.x + v.x * g.s, Y = g.y + v.y * g.s; c.strokeStyle = '#f97316'; c.lineWidth = 2.2 / z; c.beginPath(); c.arc(X, Y, 8 / z, 0, 7); c.stroke(); } });
      }
      c.restore();
    }
    return Object.assign(C, { reset, hint, item, tap, grab, drag, template, tplIn, tplStep, tplEnd, graph, syncRange, syncPanel, panelHTML, open, overlay, newGeo });
  }
  window.FBGeoUI = { create, MODES, TPL, TRI };
})();
