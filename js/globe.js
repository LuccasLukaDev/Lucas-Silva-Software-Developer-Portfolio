/* Globo 3D interativo das tecnologias (dodecaedro: 20 vértices = 20 tecnologias).
   Arraste para girar · passe o mouse para destacar · legenda filtra por camada. */
(function(){
  const root = document.getElementById('techGlobe');
  if(!root) return;
  const stage  = root.querySelector('.globe__stage');
  const canvas = root.querySelector('.globe__canvas');
  const info   = document.getElementById('globeInfo');
  const chips  = Array.from(root.querySelectorAll('.globe__chip'));
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const LAYER_COLOR = { 4:'#38bdf8', 3:'#818cf8', 2:'#34d399', 1:'#f59e0b' };
  const LAYER_KEY   = { 4:'stack.layer4', 3:'stack.layer3', 2:'stack.layer2', 1:'stack.layer1' };

  /* [camada, texto] ou [camada, null, chave-i18n] */
  const TECH = [
    [4,'HTML'],[4,'CSS'],[4,'JavaScript'],[4,'TypeScript'],[4,'React Native'],[4,'UX/UI'],
    [3,'Java'],[3,'Kotlin'],[3,'Python'],[3,'C#'],[3,'PHP'],
    [2,'MySQL'],[2,'SQLite'],[2,null,'stack.dataStructures'],[2,null,'stack.modeling'],
    [1,'Git'],[1,'Docker'],[1,null,'stack.cloud'],[1,'POO'],[1,null,'stack.arch']
  ];

  /* ---------- geometria: 20 vértices de um dodecaedro ---------- */
  const PHI = (1 + Math.sqrt(5)) / 2, IP = 1 / PHI;
  let verts = [];
  [-1,1].forEach(x => [-1,1].forEach(y => [-1,1].forEach(z => verts.push([x,y,z]))));
  [-1,1].forEach(a => [-1,1].forEach(b => {
    verts.push([0, a*IP, b*PHI]);
    verts.push([a*IP, b*PHI, 0]);
    verts.push([a*PHI, 0, b*IP]);
  }));
  verts = verts.map(v => { const l = Math.hypot(...v); return v.map(n => n / l); });
  /* de cima p/ baixo = interface → fundação (camadas empilhadas na esfera) */
  verts.sort((p, q) => (q[1] - p[1]) || (p[0] - q[0]) || (p[2] - q[2]));

  const nodes = TECH.map((t, i) => ({ layer:t[0], text:t[1], key:t[2], v:verts[i], x:0, y:0, z:0, sx:0, sy:0, t:0, s:1, w:0, h:0 }));

  /* arestas = pares de vértices à distância mínima */
  let dmin = Infinity;
  for(let i = 0; i < 20; i++) for(let j = i + 1; j < 20; j++) dmin = Math.min(dmin, dist(nodes[i].v, nodes[j].v));
  const edges = [];
  const neigh = nodes.map(() => []);
  for(let i = 0; i < 20; i++) for(let j = i + 1; j < 20; j++){
    if(dist(nodes[i].v, nodes[j].v) < dmin * 1.02){ edges.push([i, j]); neigh[i].push(j); neigh[j].push(i); }
  }
  function dist(a, b){ return Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]); }

  /* pulsos de luz correndo pelas arestas */
  const pulses = reduceMotion ? [] : Array.from({ length: 16 }, () => newPulse());
  function newPulse(){ return { e: (Math.random() * edges.length) | 0, p: Math.random(), dir: Math.random() < .5 ? 1 : -1, sp: .004 + Math.random() * .006 }; }

  /* ---------- estado ---------- */
  let W = 0, H = 0, dpr = 1, R = 0;
  let ax = 0.32, ay = -0.5, vx = 0, vy = 0;
  const AUTO = reduceMotion ? 0 : 0.0045;
  let dragging = false, lastX = 0, lastY = 0, moved = 0;
  let hover = -1, activeLayer = null, lockedLayer = null;
  let visible = false, rafId = 0;
  let col = { text:'#e7ecf5', muted:'#93a0b8', surface:'#0d1119' };

  function readColors(){
    const cs = getComputedStyle(document.documentElement);
    col = {
      text: cs.getPropertyValue('--text').trim() || col.text,
      muted: cs.getPropertyValue('--text-muted').trim() || col.muted,
      surface: cs.getPropertyValue('--surface').trim() || col.surface
    };
  }
  readColors();
  new MutationObserver(readColors).observe(document.documentElement, { attributes:true, attributeFilter:['data-theme'] });

  const lang = () => (document.documentElement.lang || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en';
  const dict = () => (typeof translations !== 'undefined' && (translations[lang()] || translations.en)) || {};
  const full = n => n.text || dict()[n.key] || n.key;
  /* nomes curtos no globo (evita chips gigantes se sobrepondo); o nome completo aparece na linha de baixo */
  const SHORT = { pt:{ 'stack.arch':'Arquitetura', 'stack.cloud':'Cloud', 'stack.dataStructures':'Estr. de Dados' },
                  en:{ 'stack.arch':'Architecture', 'stack.cloud':'Cloud', 'stack.dataStructures':'Data Structures' } };
  const label = n => n.text || (SHORT[lang()] && SHORT[lang()][n.key]) || dict()[n.key] || n.key;

  function resize(){
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    R = Math.min(W * 0.34, H * 0.4);
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  /* ---------- projeção ---------- */
  function project(){
    const cy_ = Math.cos(ay), sy_ = Math.sin(ay), cx_ = Math.cos(ax), sx_ = Math.sin(ax);
    const F = R * 4.2;
    for(const n of nodes){
      let [x, y, z] = n.v;
      let X = x * cy_ + z * sy_;           // gira em Y
      let Z = -x * sy_ + z * cy_;
      let Y = y * cx_ - Z * sx_;           // gira em X
      Z = y * sx_ + Z * cx_;
      n.x = X * R; n.y = Y * R; n.z = Z * R;
      const persp = F / (F - n.z);
      n.sx = W / 2 + n.x * persp;
      n.sy = H / 2 - n.y * persp;
      n.t = (Z + 1) / 2;                   // 0 = atrás, 1 = frente
      n.s = (0.6 + 0.38 * n.t) * Math.min(1, Math.max(.62, W / 760));
    }
  }

  /* ---------- desenho ---------- */
  function rrect(x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  const focusLayer = () => lockedLayer || activeLayer;

  function draw(){
    ctx.clearRect(0, 0, W, H);
    project();
    const fl = focusLayer();
    const hl = new Set();
    if(hover >= 0){ hl.add(hover); neigh[hover].forEach(k => hl.add(k)); }

    /* arestas */
    ctx.lineCap = 'round';
    for(const [i, j] of edges){
      const a = nodes[i], b = nodes[j];
      const t = (a.t + b.t) / 2;
      const hot = hover >= 0 && (i === hover || j === hover);
      let alpha = 0.07 + 0.38 * t;
      if(fl && !(a.layer === fl && b.layer === fl)) alpha *= .35;
      ctx.globalAlpha = hot ? 0.95 : alpha;
      ctx.lineWidth = hot ? 1.8 : 1;
      if(hot){ ctx.strokeStyle = LAYER_COLOR[nodes[hover].layer]; }
      else {
        const g = ctx.createLinearGradient(a.sx, a.sy, b.sx, b.sy);
        g.addColorStop(0, LAYER_COLOR[a.layer]); g.addColorStop(1, LAYER_COLOR[b.layer]);
        ctx.strokeStyle = g;
      }
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    }

    /* pulsos */
    for(const p of pulses){
      p.p += p.sp * p.dir;
      if(p.p > 1 || p.p < 0){ Object.assign(p, newPulse(), { p: p.dir > 0 ? 0 : 1 }); continue; }
      const [i, j] = edges[p.e], a = nodes[i], b = nodes[j];
      const x = a.sx + (b.sx - a.sx) * p.p, y = a.sy + (b.sy - a.sy) * p.p;
      const t = a.t + (b.t - a.t) * p.p;
      ctx.globalAlpha = 0.25 + 0.7 * t;
      ctx.fillStyle = col.text;
      ctx.shadowColor = LAYER_COLOR[a.layer]; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + 1.6 * t, 0, 6.2832); ctx.fill();
      ctx.shadowBlur = 0;
    }

    /* nós (de trás pra frente) */
    const order = nodes.map((n, i) => i).sort((p, q) => nodes[p].z - nodes[q].z);
    for(const i of order){
      const n = nodes[i];
      const isH = i === hover, near = hl.has(i);
      const c = LAYER_COLOR[n.layer];
      let alpha = 0.3 + 0.7 * n.t;
      if(fl && n.layer !== fl) alpha *= .22;
      if(hover >= 0 && !near) alpha *= .55;
      const s = n.s * (isH ? 1.18 : 1);
      const fs = Math.max(9, 12.5 * s);
      ctx.font = '600 ' + fs + 'px "JetBrains Mono", ui-monospace, monospace';
      const txt = label(n);
      const tw = ctx.measureText(txt).width;
      const pad = 11 * s, dot = 4.2 * s;
      const w = tw + pad * 2 + dot * 2 + 6 * s, h = 27 * s;
      n.w = w; n.h = h;
      const x = n.sx - w / 2, y = n.sy - h / 2;

      ctx.globalAlpha = alpha;
      ctx.shadowColor = c; ctx.shadowBlur = isH ? 26 : (near ? 14 : 5 + 8 * n.t);
      rrect(x, y, w, h, h / 2);
      ctx.fillStyle = col.surface; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = isH ? 2 : 1.2;
      ctx.strokeStyle = c; ctx.stroke();
      if(isH){ ctx.globalAlpha = alpha * .16; ctx.fillStyle = c; ctx.fill(); ctx.globalAlpha = alpha; }

      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(x + pad + dot * .2, n.sy, dot, 0, 6.2832); ctx.fill();
      ctx.fillStyle = col.text; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText(txt, x + pad + dot * 2 + 2 * s, n.sy + .5);
    }
    ctx.globalAlpha = 1;
  }

  function step(){
    if(!dragging){
      vy += (AUTO * (hover >= 0 ? .25 : 1) - vy) * 0.04;
      vx *= 0.94;
      if(Math.abs(vx) < 0.0008){ ax += (0.32 - norm(ax)) * 0.01; }
    }
    ay += vy; ax += vx;
    ax = norm(ax);
    draw();
    rafId = visible ? requestAnimationFrame(step) : 0;
  }
  function norm(a){ return Math.atan2(Math.sin(a), Math.cos(a)); }

  /* só anima quando está na tela */
  new IntersectionObserver(es => {
    visible = es[0].isIntersecting;
    if(visible && !rafId) rafId = requestAnimationFrame(step);
  }, { threshold: 0.05 }).observe(stage);

  /* ---------- interação ---------- */
  function hit(px, py){
    let best = -1, bz = -Infinity;
    nodes.forEach((n, i) => {
      if(Math.abs(px - n.sx) <= n.w / 2 && Math.abs(py - n.sy) <= n.h / 2 && n.z > bz){ best = i; bz = n.z; }
    });
    return best;
  }
  function setHover(i){
    if(i === hover) return;
    hover = i;
    canvas.style.cursor = dragging ? '' : (i >= 0 ? 'pointer' : '');
    if(i >= 0){
      const n = nodes[i], d = dict();
      info.innerHTML = '<strong>' + full(n) + '</strong> <em style="color:' + LAYER_COLOR[n.layer] + '">· 0' + n.layer + ' ' + (d[LAYER_KEY[n.layer]] || '') + '</em>';
    } else info.innerHTML = '&nbsp;';
  }
  function local(e){ const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }

  canvas.addEventListener('pointerdown', e => {
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-grabbing');
  });
  canvas.addEventListener('pointermove', e => {
    if(dragging){
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      vy = dx * 0.0065; vx = e.pointerType === 'mouse' ? dy * 0.0065 : 0;
      ay += vy; ax += vx;
    } else if(e.pointerType === 'mouse'){
      const [px, py] = local(e); setHover(hit(px, py));
    }
  });
  function endDrag(e){
    if(!dragging) return;
    dragging = false; canvas.classList.remove('is-grabbing');
    if(moved < 6 && e && e.type === 'pointerup'){ const [px, py] = local(e); setHover(hit(px, py)); } /* toque = seleciona */
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('pointerleave', e => { if(e.pointerType === 'mouse' && !dragging) setHover(-1); });

  /* legenda: passa o mouse = destaca a camada, clique = trava */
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

  /* teclado: setas giram o globo quando o canvas está focado */
  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', e => {
    const k = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] }[e.key];
    if(k){ vy += k[0] * .03; vx += k[1] * .03; e.preventDefault(); }
  });

  draw();
})();
