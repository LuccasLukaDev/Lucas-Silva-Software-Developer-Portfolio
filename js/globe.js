/* Globo 3D interativo de tecnologias.
   - #techGlobe (stack): 20 techs em dodecaedro
   - modais de projeto: N techs em esfera de Fibonacci
   API: window.createTechGlobe(root, { techs, compact })
   techs = [{ text, layer }]  layer 1..4
*/
(function () {
  const LAYER_COLOR = { 4: '#38bdf8', 3: '#818cf8', 2: '#34d399', 1: '#f59e0b' };
  const LAYER_KEY = { 4: 'stack.layer4', 3: 'stack.layer3', 2: 'stack.layer2', 1: 'stack.layer1' };

  function normalize(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }

  function fibonacciSphere(n) {
    const pts = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = n === 1 ? 0 : 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      pts.push(normalize([Math.cos(theta) * r, y, Math.sin(theta) * r]));
    }
    return pts;
  }

  /* Poliedros regulares / semi-regulares com N vértices bem distribuídos na esfera */
  function polyhedronVerts(n) {
    const PHI = (1 + Math.sqrt(5)) / 2;
    if (n <= 1) return [[0, 1, 0]];
    if (n === 2) return [normalize([0, 1, 0]), normalize([0, -1, 0])];
    if (n === 3) {
      return [0, 1, 2].map(i => {
        const a = (i / 3) * Math.PI * 2;
        return normalize([Math.cos(a), 0.15, Math.sin(a)]);
      });
    }
    if (n === 4) {
      // tetraedro
      return [
        [1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]
      ].map(normalize);
    }
    if (n === 5) {
      // bipirâmide triangular
      return [
        [0, 1, 0], [0, -1, 0],
        [1, 0, 0], [-0.5, 0, Math.sqrt(3) / 2], [-0.5, 0, -Math.sqrt(3) / 2]
      ].map(normalize);
    }
    if (n === 6) {
      // octaedro
      return [
        [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]
      ].map(normalize);
    }
    if (n === 7) {
      // bipirâmide pentagonal
      const pts = [[0, 1, 0], [0, -1, 0]];
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        pts.push([Math.cos(a), 0, Math.sin(a)]);
      }
      return pts.map(normalize);
    }
    if (n === 8) {
      // cubo
      const s = 1 / Math.sqrt(3);
      const pts = [];
      [-1, 1].forEach(x => [-1, 1].forEach(y => [-1, 1].forEach(z => pts.push([x * s, y * s, z * s]))));
      return pts;
    }
    if (n === 12) {
      // icosaedro
      const pts = [];
      [-1, 1].forEach(a => [-1, 1].forEach(b => {
        pts.push([0, a, b * PHI]);
        pts.push([a, b * PHI, 0]);
        pts.push([a * PHI, 0, b]);
      }));
      return pts.map(normalize);
    }
    if (n === 20) return dodecaVerts();
    return fibonacciSphere(n);
  }

  function dodecaVerts() {
    const PHI = (1 + Math.sqrt(5)) / 2, IP = 1 / PHI;
    let verts = [];
    [-1, 1].forEach(x => [-1, 1].forEach(y => [-1, 1].forEach(z => verts.push([x, y, z]))));
    [-1, 1].forEach(a => [-1, 1].forEach(b => {
      verts.push([0, a * IP, b * PHI]);
      verts.push([a * IP, b * PHI, 0]);
      verts.push([a * PHI, 0, b * IP]);
    }));
    verts = verts.map(normalize);
    verts.sort((p, q) => (q[1] - p[1]) || (p[0] - q[0]) || (p[2] - q[2]));
    return verts;
  }

  /* Arestas: k-vizinhos mais próximos em cada vértice → grafo denso e conectado (parece um globo) */
  function buildEdges(nodes) {
    const n = nodes.length;
    const edges = [];
    const neigh = nodes.map(() => []);
    if (n < 2) return { edges, neigh };

    const k = n <= 4 ? n - 1 : (n <= 6 ? 4 : (n <= 12 ? 3 : 3));
    const added = new Set();

    for (let i = 0; i < n; i++) {
      const others = [];
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        others.push({ j, d: dist(nodes[i].v, nodes[j].v) });
      }
      others.sort((a, b) => a.d - b.d);
      const take = Math.min(k, others.length);
      for (let t = 0; t < take; t++) {
        const j = others[t].j;
        const key = i < j ? i + ',' + j : j + ',' + i;
        if (added.has(key)) continue;
        added.add(key);
        edges.push([i, j]);
        neigh[i].push(j);
        neigh[j].push(i);
      }
    }

    // Garante grafo conexo: se algum nó ficou isolado, liga ao mais próximo
    for (let i = 0; i < n; i++) {
      if (neigh[i].length) continue;
      let best = -1, bd = Infinity;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const d = dist(nodes[i].v, nodes[j].v);
        if (d < bd) { bd = d; best = j; }
      }
      if (best >= 0) {
        edges.push([i, best]);
        neigh[i].push(best);
        neigh[best].push(i);
      }
    }
    return { edges, neigh };
  }

  function createTechGlobe(root, options) {
    if (!root) return null;
    const opts = options || {};
    const compact = !!opts.compact;
    const stage = root.querySelector('.globe__stage');
    const canvas = root.querySelector('.globe__canvas');
    if (!stage || !canvas) return null;
    const info = root.querySelector('.globe__info') || document.getElementById('globeInfo');
    const chips = Array.from(root.querySelectorAll('.globe__chip'));
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let techDef = opts.techs;
    if (!techDef || !techDef.length) {
      techDef = [
        { layer: 4, text: 'HTML' }, { layer: 4, text: 'CSS' }, { layer: 4, text: 'JavaScript' },
        { layer: 4, text: 'TypeScript' }, { layer: 4, text: 'React Native' }, { layer: 4, text: 'UX/UI' },
        { layer: 3, text: 'Java' }, { layer: 3, text: 'Kotlin' }, { layer: 3, text: 'Python' },
        { layer: 3, text: 'C#' }, { layer: 3, text: 'PHP' },
        { layer: 2, text: 'MySQL' }, { layer: 2, text: 'SQLite' },
        { layer: 2, text: null, key: 'stack.dataStructures' }, { layer: 2, text: null, key: 'stack.modeling' },
        { layer: 1, text: 'Git' }, { layer: 1, text: 'Docker' },
        { layer: 1, text: null, key: 'stack.cloud' }, { layer: 1, text: 'POO' },
        { layer: 1, text: null, key: 'stack.arch' }
      ];
    }

    const N = techDef.length;
    const verts = (N === 20 && !opts.techs) ? dodecaVerts() : polyhedronVerts(N);
    let nodes = techDef.map((t, i) => ({
      layer: t.layer,
      text: t.text,
      key: t.key,
      v: verts[i] || verts[verts.length - 1],
      x: 0, y: 0, z: 0, sx: 0, sy: 0, t: 0, s: 1, w: 0, h: 0
    }));
    let { edges, neigh } = buildEdges(nodes);

    function newPulse() {
      if (!edges.length) return { e: 0, p: 0, dir: 1, sp: 0.005 };
      return { e: (Math.random() * edges.length) | 0, p: Math.random(), dir: Math.random() < .5 ? 1 : -1, sp: .004 + Math.random() * .006 };
    }
    let pulses = reduceMotion ? [] : Array.from({ length: Math.min(16, Math.max(4, edges.length)) }, newPulse);

    let W = 0, H = 0, dpr = 1, R = 0;
    let ax = 0.32, ay = -0.5, vx = 0, vy = 0;
    const AUTO = reduceMotion ? 0 : (compact ? 0.006 : 0.0045);
    let dragging = false, lastX = 0, lastY = 0, moved = 0;
    let hover = -1, activeLayer = null, lockedLayer = null;
    let visible = false, rafId = 0;
    let col = { text: '#e7ecf5', muted: '#93a0b8', surface: '#0d1119' };
    let destroyed = false;

    function readColors() {
      const cs = getComputedStyle(document.documentElement);
      col = {
        text: cs.getPropertyValue('--text').trim() || col.text,
        muted: cs.getPropertyValue('--text-muted').trim() || col.muted,
        surface: cs.getPropertyValue('--surface').trim() || col.surface
      };
    }
    readColors();
    const themeObs = new MutationObserver(readColors);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const lang = () => (document.documentElement.lang || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en';
    const dict = () => (typeof translations !== 'undefined' && (translations[lang()] || translations.en)) || {};
    const full = n => n.text || dict()[n.key] || n.key;
    const SHORT = {
      pt: { 'stack.arch': 'Arquitetura', 'stack.cloud': 'Cloud', 'stack.dataStructures': 'Estr. de Dados' },
      en: { 'stack.arch': 'Architecture', 'stack.cloud': 'Cloud', 'stack.dataStructures': 'Data Structures' }
    };
    const label = n => n.text || (SHORT[lang()] && SHORT[lang()][n.key]) || dict()[n.key] || n.key;

    function resize() {
      if (destroyed) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = stage.getBoundingClientRect();
      W = r.width; H = r.height;
      if (W < 2 || H < 2) return;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = compact ? Math.min(W * 0.38, H * 0.44) : Math.min(W * 0.34, H * 0.4);
    }
    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    resize();

    function project() {
      const cy_ = Math.cos(ay), sy_ = Math.sin(ay), cx_ = Math.cos(ax), sx_ = Math.sin(ax);
      const F = R * 4.2;
      for (const n of nodes) {
        let [x, y, z] = n.v;
        let X = x * cy_ + z * sy_;
        let Z = -x * sy_ + z * cy_;
        let Y = y * cx_ - Z * sx_;
        Z = y * sx_ + Z * cx_;
        n.x = X * R; n.y = Y * R; n.z = Z * R;
        const persp = F / (F - n.z);
        n.sx = W / 2 + n.x * persp;
        n.sy = H / 2 - n.y * persp;
        n.t = (Z + 1) / 2;
        n.s = (0.6 + 0.38 * n.t) * Math.min(1, Math.max(.62, W / (compact ? 420 : 760)));
      }
    }

    function rrect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    const focusLayer = () => lockedLayer || activeLayer;

    function draw() {
      if (destroyed || W < 2) return;
      ctx.clearRect(0, 0, W, H);
      project();
      const fl = focusLayer();
      const hl = new Set();
      if (hover >= 0) { hl.add(hover); (neigh[hover] || []).forEach(k => hl.add(k)); }

      /* esfera de referência (só no modal) — reforça a leitura de "globo" */
      if (compact && R > 8) {
        ctx.save();
        ctx.globalAlpha = 0.14;
        ctx.strokeStyle = col.muted;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, R * 0.98, 0, Math.PI * 2);
        ctx.stroke();
        // elipses de latitude
        ctx.globalAlpha = 0.09;
        for (const tilt of [-0.45, 0, 0.45]) {
          const ry = Math.abs(Math.cos(tilt)) * R * 0.98;
          const oy = Math.sin(tilt) * R * 0.55;
          ctx.beginPath();
          ctx.ellipse(W / 2, H / 2 + oy, R * 0.98, Math.max(4, ry * 0.35), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.lineCap = 'round';
      for (const [i, j] of edges) {
        const a = nodes[i], b = nodes[j];
        const t = (a.t + b.t) / 2;
        const hot = hover >= 0 && (i === hover || j === hover);
        let alpha = 0.07 + 0.38 * t;
        if (fl && !(a.layer === fl && b.layer === fl)) alpha *= .35;
        ctx.globalAlpha = hot ? 0.95 : alpha;
        ctx.lineWidth = hot ? (compact ? 2.2 : 1.8) : (compact ? 1.35 : 1);
        if (hot) { ctx.strokeStyle = LAYER_COLOR[nodes[hover].layer]; }
        else {
          const g = ctx.createLinearGradient(a.sx, a.sy, b.sx, b.sy);
          g.addColorStop(0, LAYER_COLOR[a.layer]); g.addColorStop(1, LAYER_COLOR[b.layer]);
          ctx.strokeStyle = g;
        }
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
      }

      for (const p of pulses) {
        if (!edges.length) break;
        p.p += p.sp * p.dir;
        if (p.p > 1 || p.p < 0) { Object.assign(p, newPulse(), { p: p.dir > 0 ? 0 : 1 }); continue; }
        const [i, j] = edges[p.e], a = nodes[i], b = nodes[j];
        if (!a || !b) continue;
        const x = a.sx + (b.sx - a.sx) * p.p, y = a.sy + (b.sy - a.sy) * p.p;
        const t = a.t + (b.t - a.t) * p.p;
        ctx.globalAlpha = 0.25 + 0.7 * t;
        ctx.fillStyle = col.text;
        ctx.shadowColor = LAYER_COLOR[a.layer]; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(x, y, 1.6 + 1.6 * t, 0, 6.2832); ctx.fill();
        ctx.shadowBlur = 0;
      }

      const order = nodes.map((n, i) => i).sort((p, q) => nodes[p].z - nodes[q].z);
      for (const i of order) {
        const n = nodes[i];
        const isH = i === hover, near = hl.has(i);
        const c = LAYER_COLOR[n.layer];
        let alpha = 0.3 + 0.7 * n.t;
        if (fl && n.layer !== fl) alpha *= .22;
        if (hover >= 0 && !near) alpha *= .55;
        const s = n.s * (isH ? 1.18 : 1);
        const fs = Math.max(compact ? 10 : 9, (compact ? 11.5 : 12.5) * s);
        ctx.font = '600 ' + fs + 'px "JetBrains Mono", ui-monospace, monospace';
        const txt = label(n);
        const tw = ctx.measureText(txt).width;
        const pad = (compact ? 9 : 11) * s, dot = (compact ? 3.6 : 4.2) * s;
        const w = tw + pad * 2 + dot * 2 + 6 * s, h = (compact ? 24 : 27) * s;
        n.w = w; n.h = h;
        const x = n.sx - w / 2, y = n.sy - h / 2;

        ctx.globalAlpha = alpha;
        ctx.shadowColor = c; ctx.shadowBlur = isH ? 26 : (near ? 14 : 5 + 8 * n.t);
        rrect(x, y, w, h, h / 2);
        ctx.fillStyle = col.surface; ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = isH ? 2 : 1.2;
        ctx.strokeStyle = c; ctx.stroke();
        if (isH) { ctx.globalAlpha = alpha * .16; ctx.fillStyle = c; ctx.fill(); ctx.globalAlpha = alpha; }

        ctx.fillStyle = c;
        ctx.beginPath(); ctx.arc(x + pad + dot * .2, n.sy, dot, 0, 6.2832); ctx.fill();
        ctx.fillStyle = col.text; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.fillText(txt, x + pad + dot * 2 + 2 * s, n.sy + .5);
      }
      ctx.globalAlpha = 1;
    }

    function step() {
      if (destroyed) return;
      if (!dragging) {
        vy += (AUTO * (hover >= 0 ? .25 : 1) - vy) * 0.04;
        vx *= 0.94;
        if (Math.abs(vx) < 0.0008) { ax += (0.32 - norm(ax)) * 0.01; }
      }
      ay += vy; ax += vx;
      ax = norm(ax);
      draw();
      rafId = visible ? requestAnimationFrame(step) : 0;
    }
    function norm(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

    const io = new IntersectionObserver(es => {
      visible = es[0].isIntersecting;
      if (visible && !rafId) rafId = requestAnimationFrame(step);
    }, { threshold: 0.05 });
    io.observe(stage);

    function hit(px, py) {
      let best = -1, bz = -Infinity;
      nodes.forEach((n, i) => {
        if (Math.abs(px - n.sx) <= n.w / 2 && Math.abs(py - n.sy) <= n.h / 2 && n.z > bz) { best = i; bz = n.z; }
      });
      return best;
    }
    function setHover(i) {
      if (i === hover) return;
      hover = i;
      canvas.style.cursor = dragging ? '' : (i >= 0 ? 'pointer' : '');
      if (info) {
        if (i >= 0) {
          const n = nodes[i], d = dict();
          info.innerHTML = '<strong>' + full(n) + '</strong> <em style="color:' + LAYER_COLOR[n.layer] + '">· 0' + n.layer + ' ' + (d[LAYER_KEY[n.layer]] || '') + '</em>';
        } else info.innerHTML = '&nbsp;';
      }
    }
    function local(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

    canvas.addEventListener('pointerdown', e => {
      dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-grabbing');
    });
    canvas.addEventListener('pointermove', e => {
      if (dragging) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
        vy = dx * 0.0065; vx = e.pointerType === 'mouse' ? dy * 0.0065 : 0;
        ay += vy; ax += vx;
      } else if (e.pointerType === 'mouse') {
        const [px, py] = local(e); setHover(hit(px, py));
      }
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false; canvas.classList.remove('is-grabbing');
      if (moved < 6 && e && e.type === 'pointerup') { const [px, py] = local(e); setHover(hit(px, py)); }
    }
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !dragging) setHover(-1); });

    chips.forEach(ch => {
      const L = +ch.dataset.layer;
      ch.addEventListener('mouseenter', () => { activeLayer = L; });
      ch.addEventListener('mouseleave', () => { activeLayer = null; });
      ch.addEventListener('focus', () => { activeLayer = L; });
      ch.addEventListener('blur', () => { activeLayer = null; });
      ch.addEventListener('click', () => {
        lockedLayer = lockedLayer === L ? null : L;
        chips.forEach(c => c.classList.toggle('is-active', +c.dataset.layer === lockedLayer));
      });
    });

    canvas.tabIndex = 0;
    canvas.addEventListener('keydown', e => {
      const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (k) { vy += k[0] * .03; vx += k[1] * .03; e.preventDefault(); }
    });

    // force visible when in modal (may start hidden)
    function forceStart() {
      resize();
      visible = true;
      if (!rafId) rafId = requestAnimationFrame(step);
    }

    function setTechs(list) {
      if (!list || !list.length) return;
      techDef = list;
      const n = list.length;
      const v = polyhedronVerts(n);
      nodes = list.map((t, i) => ({
        layer: t.layer, text: t.text, key: t.key,
        v: v[i], x: 0, y: 0, z: 0, sx: 0, sy: 0, t: 0, s: 1, w: 0, h: 0
      }));
      const built = buildEdges(nodes);
      edges = built.edges;
      neigh = built.neigh;
      pulses = reduceMotion ? [] : Array.from({ length: Math.min(12, Math.max(3, edges.length)) }, newPulse);
      hover = -1;
      lockedLayer = null;
      activeLayer = null;
      chips.forEach(c => c.classList.remove('is-active'));
      forceStart();
    }

    function destroy() {
      destroyed = true;
      visible = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      ro.disconnect();
      io.disconnect();
      themeObs.disconnect();
    }

    draw();
    return { forceStart, setTechs, destroy, resize };
  }

  window.createTechGlobe = createTechGlobe;

  // main stack globe
  const main = document.getElementById('techGlobe');
  if (main) createTechGlobe(main, { compact: false });
})();
