/* Project detail SPA page — visual architecture/ER + rich content */
(function () {
  const LAYER_OF = {
    React: 4, TypeScript: 4, HTML: 4, CSS: 4, JavaScript: 4, Charts: 4,
    Java: 3, 'Spring Boot': 3, 'Node.js': 3, Express: 3, Kotlin: 3, PHP: 3, Python: 3,
    MySQL: 2, Prisma: 2, SQLite: 2, 'Dados Públicos': 2, 'Public Data': 2,
    Docker: 1, Git: 1, JWT: 1, 'REST APIs': 3, authentication: 3, Flask: 3
  };

  const PROJECTS = {
    janos: {
      github: 'https://github.com/Janosys-Log',
      techs: ['React', 'TypeScript', 'Java', 'Spring Boot', 'MySQL', 'Docker'],
      screens: [
        { src: 'assets/img/janosys-motoristas.jpg', alt: 'Painel de motoristas — filtros e status em tempo real' }
      ],
      archLayers: [
        { id: 'fe', label: 'Frontend', sub: 'React · TypeScript · Vite', layer: 'ui' },
        { id: 'api', label: 'API', sub: 'Spring Boot · JWT · REST', layer: 'api' },
        { id: 'db', label: 'Dados', sub: 'MySQL 8', layer: 'data' },
        { id: 'ops', label: 'Infra', sub: 'Docker · CI', layer: 'ops' }
      ],
      archFlow: [
        ['fe', 'api'],
        ['api', 'db'],
        ['ops', 'api'],
        ['ops', 'db']
      ],
      entities: [
        { name: 'Motorista', fields: ['id', 'nome', 'status', 'veiculo_id', 'avaliacao_media'], pk: 'id' },
        { name: 'Veiculo', fields: ['id', 'categoria', 'subcategoria', 'placa'], pk: 'id' },
        { name: 'Manifesto', fields: ['id', 'motorista_id', 'rentabilidade', 'data', 'destino'], pk: 'id' },
        { name: 'Avaliacao', fields: ['id', 'motorista_id', 'nota', 'observacao', 'manifesto_id'], pk: 'id' },
        { name: 'Usuario', fields: ['id', 'email', 'perfil', 'ativo'], pk: 'id' }
      ],
      relations: [
        { from: 'Motorista', to: 'Veiculo', label: 'N:1' },
        { from: 'Manifesto', to: 'Motorista', label: 'N:1' },
        { from: 'Avaliacao', to: 'Motorista', label: 'N:1' },
        { from: 'Avaliacao', to: 'Manifesto', label: 'N:1' }
      ],
      code: [
        {
          title: 'Disponibilidade com ordenação por fila',
          lang: 'java',
          whyKey: 'janos.code1.why',
          code: `@GetMapping("/motoristas")
public Page<MotoristaDTO> listar(
    @RequestParam Status status,
    @RequestParam(required = false) String categoria,
    Pageable pageable
) {
  // Status é a fonte de verdade: Disponível → Em Rota → Indisponível
  // Ordenação por manifesto mais antigo prioriza quem espera há mais tempo
  return service.buscarDisponiveis(status, categoria, pageable);
}`
        },
        {
          title: 'Ranking mensal no backend',
          lang: 'java',
          whyKey: 'janos.code2.why',
          code: `@Query("""
  SELECT m.motorista.id, AVG(m.rentabilidade)
  FROM Manifesto m
  WHERE YEAR(m.data) = :y AND MONTH(m.data) = :m
  GROUP BY m.motorista.id
  ORDER BY AVG(m.rentabilidade) DESC
""")
List<Object[]> rankingMensal(int y, int m);`
        },
        {
          title: 'Filtros no client com cache curto',
          lang: 'typescript',
          whyKey: 'janos.code3.why',
          code: `const useDrivers = (filters: DriverFilters) =>
  useQuery({
    queryKey: ['drivers', filters],
    queryFn: () => api.get('/motoristas', { params: filters }),
    staleTime: 15_000, // evita spam na API em digitação
  });`
        },
        {
          title: 'JWT com perfil embutido',
          lang: 'java',
          whyKey: 'janos.code4.why',
          code: `String token = Jwts.builder()
  .setSubject(user.getEmail())
  .claim("perfil", user.getPerfil()) // OPERACIONAL | GERENCIA
  .setExpiration(exp)
  .signWith(key)
  .compact();`
        }
      ]
    },
    normas: {
      github: 'https://github.com/LuccasLukaDev/Janosys-Project-1-Akaer',
      techs: ['HTML', 'CSS', 'JavaScript', 'MySQL'],
      screens: [
        { src: 'assets/img/janosys-app.jpg', alt: 'Sistema de Gestão de Normas Aeronáuticas' }
      ],
      archLayers: [
        { id: 'ui', label: 'Interface', sub: 'HTML · CSS · JS', layer: 'ui' },
        { id: 'api', label: 'Backend', sub: 'API · Auth · Regras', layer: 'api' },
        { id: 'db', label: 'MySQL', sub: 'Normas · Histórico', layer: 'data' }
      ],
      archFlow: [['ui', 'api'], ['api', 'db']],
      entities: [
        { name: 'Usuario', fields: ['id', 'nome', 'email', 'perfil_id'], pk: 'id' },
        { name: 'Perfil', fields: ['id', 'nome', 'permissoes'], pk: 'id' },
        { name: 'Norma', fields: ['id', 'codigo', 'orgao', 'categoria', 'versao', 'status'], pk: 'id' },
        { name: 'Historico', fields: ['id', 'norma_id', 'usuario_id', 'diff', 'em'], pk: 'id' },
        { name: 'Favorito', fields: ['usuario_id', 'norma_id'], pk: 'usuario_id+norma_id' }
      ],
      relations: [
        { from: 'Usuario', to: 'Perfil', label: 'N:1' },
        { from: 'Historico', to: 'Norma', label: 'N:1' },
        { from: 'Historico', to: 'Usuario', label: 'N:1' },
        { from: 'Favorito', to: 'Norma', label: 'N:1' }
      ],
      code: [
        {
          title: 'Gate de permissão por perfil',
          lang: 'javascript',
          whyKey: 'normas.code1.why',
          code: `function canEditNorma(user, norma) {
  if (user.perfil === 'ADMIN') return true;
  if (user.perfil === 'CHECKER' && norma.status === 'PENDENTE')
    return true;
  return false;
}`
        },
        {
          title: 'Registro de histórico em alteração',
          lang: 'sql',
          whyKey: 'normas.code2.why',
          code: `INSERT INTO historico_alteracoes
  (norma_id, usuario_id, diff, criado_em)
VALUES
  (?, ?, ?, NOW());
-- Nunca sobrescreve a norma sem trilha de auditoria`
        },
        {
          title: 'Filtro composto por órgão e código',
          lang: 'javascript',
          whyKey: 'normas.code3.why',
          code: `const filtrar = (normas, { orgao, codigo, categoria }) =>
  normas.filter(n =>
    (!orgao || n.orgao === orgao) &&
    (!codigo || n.codigo.includes(codigo)) &&
    (!categoria || n.categoria === categoria)
  );`
        }
      ]
    },
    aerocode: {
      github: 'https://github.com/LuccasLukaDev/AV3',
      techs: ['React', 'TypeScript', 'Node.js', 'Express', 'Prisma'],
      screens: [],
      archLayers: [
        { id: 'fe', label: 'Frontend', sub: 'React 19 · TS · Vite', layer: 'ui' },
        { id: 'api', label: 'API', sub: 'Express · Prisma', layer: 'api' },
        { id: 'db', label: 'MySQL', sub: 'Schema via Prisma', layer: 'data' }
      ],
      archFlow: [['fe', 'api'], ['api', 'db']],
      entities: [
        { name: 'Aeronave', fields: ['id', 'codigo', 'status'], pk: 'id' },
        { name: 'Peca', fields: ['id', 'codigo', 'status', 'aeronaveId?'], pk: 'id' },
        { name: 'Etapa', fields: ['id', 'status', 'ordem', 'aeronaveId'], pk: 'id' },
        { name: 'Teste', fields: ['id', 'tipo', 'resultado', 'aeronaveId'], pk: 'id' },
        { name: 'Funcionario', fields: ['id', 'username', 'nivel'], pk: 'id' }
      ],
      relations: [
        { from: 'Peca', to: 'Aeronave', label: 'N:1' },
        { from: 'Etapa', to: 'Aeronave', label: 'N:1' },
        { from: 'Teste', to: 'Aeronave', label: 'N:1' }
      ],
      code: [
        {
          title: 'Progressão linear de etapas',
          lang: 'typescript',
          whyKey: 'aerocode.code1.why',
          code: `async function avancarEtapa(etapaId: string) {
  const etapa = await prisma.etapa.findUnique({ where: { id: etapaId } });
  const anterior = await prisma.etapa.findFirst({
    where: { aeronaveId: etapa.aeronaveId, ordem: etapa.ordem - 1 }
  });
  if (anterior && anterior.status !== 'CONCLUIDA')
    throw new Error('Etapa anterior ainda em andamento');
  return prisma.etapa.update({
    where: { id: etapaId },
    data: { status: 'ANDAMENTO' }
  });
}`
        },
        {
          title: 'Schema Prisma — Aeronave e Etapa',
          lang: 'prisma',
          whyKey: 'aerocode.code2.why',
          code: `model Aeronave {
  id     String  @id @default(cuid())
  codigo String  @unique
  pecas  Peca[]
  etapas Etapa[]
  testes Teste[]
}
model Etapa {
  id         String      @id
  status     StatusEtapa
  ordem      Int
  aeronaveId String
  aeronave   Aeronave    @relation(...)
}`
        },
        {
          title: 'Middleware de nível de acesso',
          lang: 'typescript',
          whyKey: 'aerocode.code3.why',
          code: `function requireNivel(...niveis: Nivel[]) {
  return (req, res, next) => {
    if (!niveis.includes(req.user.nivel))
      return res.status(403).json({ error: 'Sem permissão' });
    next();
  };
}
// ADM → tudo | ENGENHEIRO → peças/etapas/testes | OPERADOR → peças`
        }
      ]
    },
    censo: {
      github: 'https://github.com/LuccasLukaDev/Janosys-Project',
      techs: ['Python', 'JavaScript', 'Charts', 'Dados Públicos'],
      screens: [
        { src: 'assets/img/prefeitura-censo.jpg', alt: 'Painel de Censo — Prefeitura de SJC' }
      ],
      archLayers: [
        { id: 'ui', label: 'Painel', sub: 'HTML · Charts.js', layer: 'ui' },
        { id: 'app', label: 'App', sub: 'Flask / static', layer: 'api' },
        { id: 'data', label: 'Dataset', sub: 'Censo 2010 × 2022', layer: 'data' }
      ],
      archFlow: [['ui', 'app'], ['app', 'data']],
      entities: [
        { name: 'Regiao', fields: ['id', 'nome', 'zona'], pk: 'id' },
        { name: 'Populacao', fields: ['regiao_id', 'ano', 'total', 'faixa_etaria'], pk: 'regiao_id+ano' },
        { name: 'Indicador', fields: ['regiao_id', 'crescimento', 'idosos', 'infantil'], pk: 'regiao_id' }
      ],
      relations: [
        { from: 'Populacao', to: 'Regiao', label: 'N:1' },
        { from: 'Indicador', to: 'Regiao', label: '1:1' }
      ],
      code: [
        {
          title: 'Comparativo 2010 × 2022 no chart',
          lang: 'javascript',
          whyKey: 'censo.code1.why',
          code: `function filterByRegion(regionId) {
  const subset = fullDataset.filter(d => d.regiao === regionId);
  chart.data.labels = subset.map(d => d.label);
  chart.data.datasets[0].data = subset.map(d => d.pop2010);
  chart.data.datasets[1].data = subset.map(d => d.pop2022);
  chart.update('none'); // sem animação pesada em troca rápida
}`
        },
        {
          title: 'Agregação de crescimento relativo',
          lang: 'javascript',
          whyKey: 'censo.code2.why',
          code: `const crescimento = (r) =>
  ((r.pop2022 - r.pop2010) / Math.max(r.pop2010, 1)) * 100;

const topCrescimento = dataset
  .map(r => ({ ...r, delta: crescimento(r) }))
  .sort((a, b) => b.delta - a.delta)
  .slice(0, 10);`
        },
        {
          title: 'Pipeline de dados no load',
          lang: 'javascript',
          whyKey: 'censo.code3.why',
          code: `async function boot() {
  const raw = await fetch('/bd/censo.json').then(r => r.json());
  // normaliza chaves e pré-calcula deltas uma vez
  fullDataset = raw.map(normalizeRow);
  renderAll(fullDataset);
}`
        }
      ]
    }
  };

  const page = document.getElementById('projectPage');
  const main = document.querySelector('main');
  const footer = document.querySelector('.footer');
  const backBtn = document.getElementById('projectBack');
  const loader = document.getElementById('pageLoader');

  if (!page) return;

  let currentId = null;
  let pdGlobe = null;
  let firstLoad = true;

  function t(key) {
    const lang = localStorage.getItem('lang') || (navigator.language && navigator.language.startsWith('pt') ? 'pt' : 'en');
    const dict = (window.translations || translations)[lang] || (window.translations || translations).en || {};
    if (dict[key] !== undefined && dict[key] !== '') return dict[key];
    // fallback: other language then key
    const other = lang === 'pt' ? 'en' : 'pt';
    const otherDict = (window.translations || translations)[other] || {};
    if (otherDict[key] !== undefined && otherDict[key] !== '') return otherDict[key];
    return key;
  }

  function toGlobeTechs(names) {
    return names.map(name => ({ text: name, layer: LAYER_OF[name] || 3 }));
  }

  function ensureGlobe() {
    if (pdGlobe) return pdGlobe;
    const root = document.getElementById('pdGlobe');
    if (!window.createTechGlobe || !root) return null;
    pdGlobe = window.createTechGlobe(root, {
      compact: true,
      techs: [{ text: '…', layer: 4 }]
    });
    return pdGlobe;
  }

  function renderPoints(container, prefix, kind) {
    container.innerHTML = '';
    const itemClass = kind === 'hard' ? 'modal__tech-point' : 'modal__soft-item';
    const titleClass = kind === 'hard' ? 'modal__tech-point-title' : 'modal__soft-item-title';
    const descClass = kind === 'hard' ? 'modal__tech-point-desc' : 'modal__soft-item-desc';
    for (let i = 1; i <= 8; i++) {
      const title = t(prefix + kind + '.' + i + '.title');
      const desc = t(prefix + kind + '.' + i + '.desc');
      if (!title || title === prefix + kind + '.' + i + '.title') break;
      const item = document.createElement('div');
      item.className = itemClass;
      const tEl = document.createElement('div');
      tEl.className = titleClass;
      tEl.textContent = title;
      const dEl = document.createElement('p');
      dEl.className = descClass;
      dEl.textContent = desc;
      item.appendChild(tEl);
      item.appendChild(dEl);
      container.appendChild(item);
    }
  }

  function renderDecisions(container, prefix) {
    container.innerHTML = '';
    for (let i = 1; i <= 6; i++) {
      const title = t(prefix + 'decision.' + i + '.title');
      const desc = t(prefix + 'decision.' + i + '.desc');
      if (!title || title === prefix + 'decision.' + i + '.title') break;
      const item = document.createElement('article');
      item.className = 'pd-decision';
      const h = document.createElement('h3');
      h.className = 'pd-decision__title';
      h.textContent = title;
      const p = document.createElement('p');
      p.className = 'pd-decision__desc';
      p.textContent = desc;
      item.appendChild(h);
      item.appendChild(p);
      container.appendChild(item);
    }
  }

  // seta desenhada em SVG (horizontal por padrão; o CSS gira para vertical)
  const ARROW_SVG =
    '<svg viewBox="0 0 24 12" width="24" height="12" aria-hidden="true" focusable="false">' +
    '<line x1="1" y1="6" x2="17" y2="6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M16 1.5 L23 6 L16 10.5 Z" fill="currentColor"/></svg>';

  function makeArrow(extraClass) {
    const a = document.createElement('div');
    a.className = 'arch-arrow' + (extraClass ? ' ' + extraClass : '');
    a.innerHTML = ARROW_SVG;
    return a;
  }

  function makeNode(node) {
    const box = document.createElement('div');
    box.className = 'arch-node arch-node--' + node.layer;
    const label = t('arch.' + node.layer) !== 'arch.' + node.layer ? t('arch.' + node.layer) : node.label;
    box.innerHTML =
      '<div class="arch-node__label">' + label + '</div>' +
      '<div class="arch-node__sub">' + node.sub + '</div>';
    return box;
  }

  // As setas seguem o archFlow de cada projeto (quem chama quem).
  // A cadeia principal (interface → API → dados) fica na linha de cima.
  // A infraestrutura (Docker, CI) não está "depois" do banco: ela sustenta a API e o banco,
  // então vai numa faixa embaixo, com setas apontando PARA CIMA, só para quem ela sustenta.
  function renderArch(container, meta) {
    container.innerHTML = '';
    if (!meta.archLayers) return;
    const flowEdges = meta.archFlow || [];
    const hasEdge = (a, b) => flowEdges.some(e => e[0] === a && e[1] === b);

    const ops = meta.archLayers.filter(n => n.layer === 'ops');
    const main = meta.archLayers.filter(n => n.layer !== 'ops');

    const flow = document.createElement('div');
    flow.className = 'arch-flow';
    main.forEach((node, idx) => {
      if (idx > 0 && (!flowEdges.length || hasEdge(main[idx - 1].id, node.id))) {
        flow.appendChild(makeArrow());
      }
      flow.appendChild(makeNode(node));
    });
    container.appendChild(flow);

    ops.forEach(opsNode => {
      const targets = flowEdges.filter(e => e[0] === opsNode.id).map(e => e[1]);

      // linha de setas para cima, alinhada embaixo de cada nó que a infra sustenta
      const up = document.createElement('div');
      up.className = 'arch-up';
      main.forEach((node, idx) => {
        if (idx > 0) {
          const gap = document.createElement('div');
          gap.className = 'arch-up__gap';
          up.appendChild(gap);
        }
        const cell = document.createElement('div');
        cell.className = 'arch-up__cell';
        if (targets.includes(node.id)) cell.appendChild(makeArrow('arch-arrow--up'));
        up.appendChild(cell);
      });
      container.appendChild(up);

      const base = document.createElement('div');
      base.className = 'arch-base';
      base.appendChild(makeNode(opsNode));
      container.appendChild(base);
    });
  }

  function renderER(container, meta) {
    container.innerHTML = '';
    if (!meta.entities) return;
    const grid = document.createElement('div');
    grid.className = 'er-grid';
    grid.style.setProperty('--er-cols', meta.entities.length); // uma coluna por entidade = tudo em uma linha
    meta.entities.forEach(ent => {
      const card = document.createElement('div');
      card.className = 'er-entity';
      const head = document.createElement('div');
      head.className = 'er-entity__name';
      head.textContent = ent.name;
      card.appendChild(head);
      const list = document.createElement('ul');
      list.className = 'er-entity__fields';
      ent.fields.forEach(f => {
        const li = document.createElement('li');
        if (f === ent.pk || (ent.pk && ent.pk.split('+').includes(f))) {
          li.className = 'is-pk';
          li.innerHTML = '<span class="er-pk">PK</span> ' + f;
        } else if (f.endsWith('_id') || f.endsWith('Id') || f.endsWith('Id?')) {
          li.className = 'is-fk';
          li.innerHTML = '<span class="er-fk">FK</span> ' + f;
        } else {
          li.textContent = f;
        }
        list.appendChild(li);
      });
      card.appendChild(list);
      grid.appendChild(card);
    });
    container.appendChild(grid);
    if (meta.relations && meta.relations.length) {
      const rels = document.createElement('div');
      rels.className = 'er-relations';
      meta.relations.forEach(r => {
        const chip = document.createElement('span');
        chip.className = 'er-rel';
        chip.textContent = r.from + '  — ' + r.label + ' →  ' + r.to;
        rels.appendChild(chip);
      });
      container.appendChild(rels);
    }
  }

  function fill(id) {
    const meta = PROJECTS[id];
    if (!meta) return;
    currentId = id;
    const prefix = 'modal.' + id + '.';
    const pPrefix = 'project.' + id + '.';

    document.getElementById('pdTag').textContent = t(prefix + 'tag');
    document.getElementById('pdTitle').textContent = t(prefix + 'title');
    document.getElementById('pdLead').textContent = t(pPrefix + 'lead') || t(prefix + 'challenge');
    document.getElementById('pdParticipation').textContent = t(prefix + 'participation');
    document.getElementById('pdChallenge').textContent = t(prefix + 'challenge');
    document.getElementById('pdImpact').textContent = t(pPrefix + 'impact');
    document.getElementById('pdArchitecture').textContent = t(pPrefix + 'architecture');
    document.getElementById('pdDatabase').textContent = t(pPrefix + 'database');
    document.getElementById('pdGithub').href = meta.github;

    renderArch(document.getElementById('pdArchDiagram'), meta);
    renderER(document.getElementById('pdDbSchema'), meta);
    renderDecisions(document.getElementById('pdDecisions'), pPrefix);

    const screensEl = document.getElementById('pdScreens');
    screensEl.innerHTML = '';
    if (meta.screens && meta.screens.length) {
      meta.screens.forEach(s => {
        const fig = document.createElement('figure');
        fig.className = 'pd-screen';
        const img = document.createElement('img');
        img.src = s.src;
        img.alt = s.alt;
        img.loading = 'eager'; // carrega já: o loader espera essa imagem ficar pronta antes de sumir
        fig.appendChild(img);
        const cap = document.createElement('figcaption');
        cap.textContent = s.alt;
        fig.appendChild(cap);
        screensEl.appendChild(fig);
      });
    } else {
      screensEl.innerHTML = '<p class="pd-empty">' + t('project.noScreens') + '</p>';
    }

    const codeEl = document.getElementById('pdCodeSnippets');
    codeEl.innerHTML = '';
    (meta.code || []).forEach((snippet, sidx) => {
      const wrap = document.createElement('div');
      wrap.className = 'pd-snippet';
      const head = document.createElement('div');
      head.className = 'pd-snippet__head';
      const n = sidx + 1;
      const titleKey = pPrefix + 'code' + n + '.title';
      const titleVal = t(titleKey);
      const title = (titleVal !== titleKey ? titleVal : snippet.title);
      head.innerHTML = '<span>' + title + '</span><span class="pd-snippet__lang">' + snippet.lang + '</span>';
      // A explicação vem em dois blocos separados por quebra de linha:
      // "O que faz: ..." e "Por que fiz assim: ...". Cada um vira um parágrafo com rótulo.
      const why = document.createElement('div');
      why.className = 'pd-snippet__why';
      const whyKey = pPrefix + 'code' + n + '.why';
      const whyVal = t(whyKey);
      if (whyVal !== whyKey) {
        whyVal.split('\n').forEach(part => {
          const cut = part.indexOf(': ');
          const p = document.createElement('p');
          if (cut > 0 && cut < 40) {
            const label = document.createElement('span');
            label.className = 'pd-snippet__why-label';
            label.textContent = part.slice(0, cut);
            p.appendChild(label);
            p.appendChild(document.createTextNode(part.slice(cut + 2)));
          } else {
            p.textContent = part;
          }
          why.appendChild(p);
        });
      }
      const pre = document.createElement('pre');
      pre.className = 'pd-code';
      pre.textContent = snippet.code;
      wrap.appendChild(head);
      if (why.textContent) wrap.appendChild(why);
      wrap.appendChild(pre);
      codeEl.appendChild(wrap);
    });

    const g = ensureGlobe();
    if (g && g.setTechs) g.setTechs(toGlobeTechs(meta.techs));
    renderPoints(document.getElementById('pdHardPoints'), prefix, 'hard');
    renderPoints(document.getElementById('pdSoftSkills'), prefix, 'soft');

    page.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const dict = (window.translations || translations)[
        localStorage.getItem('lang') || (navigator.language.startsWith('pt') ? 'pt' : 'en')
      ] || translations.en;
      if (dict[key] !== undefined) el.textContent = dict[key];
    });
  }

  /* ------------------------------------------------------------------
     TELA DE CARREGAMENTO
     Ideia central: a troca de tela acontece POR TRÁS do loader, enquanto ele
     ainda está 100% opaco. Só depois que a tela nova está montada e pronta é
     que o loader começa a sumir. Assim, ao terminar o carregamento, o que
     aparece já é a tela nova — a tela antiga nunca "pisca" por baixo.
     ------------------------------------------------------------------ */

  // espera a tela nova ficar realmente pronta (fontes + imagens), com um limite
  // de tempo para o loader nunca ficar preso se alguma imagem demorar demais
  function waitUntilReady(maxMs) {
    const imgs = Array.from(page.querySelectorAll('img')).filter(img => !img.complete);
    const imgPromises = imgs.map(img => new Promise(res => {
      img.addEventListener('load', res, { once: true });
      img.addEventListener('error', res, { once: true });
    }));
    const fonts = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    const timeout = new Promise(res => setTimeout(res, maxMs));
    return Promise.race([Promise.all([fonts, ...imgPromises]), timeout]);
  }

  // espera o navegador pintar a tela nova (2 quadros) antes de descobrir o loader
  function nextPaint() {
    const paint = new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
    // plano B: se a aba estiver em segundo plano o navegador não pinta quadros;
    // nesse caso não esperamos para sempre
    const fallback = new Promise(res => setTimeout(res, 150));
    return Promise.race([paint, fallback]);
  }

  // mostra o loader, roda as "linhas do terminal", chama swapScreen() com o loader
  // ainda opaco e só então faz o loader sumir
  function runLoader(swapScreen) {
    return new Promise(resolve => {
      if (!loader) {
        swapScreen && swapScreen();
        resolve();
        return;
      }
      loader.hidden = false;
      loader.classList.remove('is-done');
      loader.setAttribute('aria-hidden', 'false');
      const out = document.getElementById('loaderOut');
      const bar = document.getElementById('loaderBar');
      const cmd = document.getElementById('loaderCmd');
      const lines = ['resolving routes…', 'loading modules…', 'hydrating UI…', 'ready.'];
      let i = 0;
      if (out) out.textContent = '';
      if (bar) bar.style.width = '0%';
      if (cmd) cmd.textContent = firstLoad ? 'boot --portfolio' : 'navigate --spa';

      const finish = async () => {
        // 1) troca a tela por trás do loader (ele continua cobrindo tudo)
        swapScreen && swapScreen();
        // 2) deixa a tela nova ficar pronta e ser pintada
        await waitUntilReady(1200);
        await nextPaint();
        // 3) agora sim: o loader some, revelando a tela nova já montada
        loader.classList.add('is-done');
        setTimeout(() => {
          loader.hidden = true;
          loader.setAttribute('aria-hidden', 'true');
          firstLoad = false;
          resolve();
        }, 380);
      };

      const tick = () => {
        if (i < lines.length) {
          if (out) out.textContent += (out.textContent ? '\n' : '') + '> ' + lines[i];
          if (bar) bar.style.width = ((i + 1) / lines.length * 100) + '%';
          i++;
          setTimeout(tick, firstLoad ? 280 : 160);
        } else {
          setTimeout(finish, 180);
        }
      };
      setTimeout(tick, 120);
    });
  }

  /* ------------------------------------------------------------------
     TROCA DE TELA (sem loader — o loader chama estas funções por baixo dos panos)
     ------------------------------------------------------------------ */
  function showProject(id) {
    fill(id);
    page.hidden = false;
    if (main) main.hidden = true;
    if (footer) footer.hidden = true;
    document.body.classList.add('project-open');
    window.scrollTo(0, 0);
    const g = ensureGlobe();
    if (g) {
      if (g.resize) g.resize();
      if (g.forceStart) g.forceStart();
    }
    requestAnimationFrame(() => {
      const g2 = ensureGlobe();
      if (g2) {
        if (g2.resize) g2.resize();
        if (g2.forceStart) g2.forceStart();
      }
    });
  }

  function showHome(scrollToId) {
    page.hidden = true;
    if (main) main.hidden = false;
    if (footer) footer.hidden = false;
    document.body.classList.remove('project-open');
    currentId = null;
    if (location.hash.startsWith('#/project/')) {
      history.replaceState(null, '', '#projects');
    }
    // vai direto (sem rolagem animada) para a seção desejada, ainda por trás do loader
    const targetEl = scrollToId && document.getElementById(scrollToId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'auto', block: 'start' });
    } else {
      window.scrollTo(0, 0);
    }
  }

  /* ------------------------------------------------------------------
     NAVEGAÇÃO
     'where' é "home" ou o id de um projeto. Se chegar um pedido enquanto o
     loader ainda está rodando, guardamos só o mais recente e executamos depois
     (evita dois loaders brigando, que era o que acontecia no botão "voltar").
     ------------------------------------------------------------------ */
  let current = 'home';   // tela que está visível agora
  let busy = false;       // true enquanto o loader está rodando
  let queued = null;      // último pedido que chegou durante o loader

  function whereFromHash() {
    const m = (location.hash || '').match(/^#\/project\/([a-z0-9-]+)/i);
    return (m && PROJECTS[m[1]]) ? m[1] : 'home';
  }

  function sectionFromHash() {
    const h = location.hash || '';
    if (h.length > 1 && !h.startsWith('#/')) return h.slice(1);
    return null;
  }

  async function go(where, opts) {
    opts = opts || {};
    if (busy) { queued = { where, opts }; return; }
    if (where === current && !opts.force) {
      // já estamos nessa tela: se for a home e pediram uma seção, só rola até ela
      if (where === 'home' && opts.scrollToId) {
        const el = document.getElementById(opts.scrollToId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    busy = true;
    await runLoader(() => {
      if (where === 'home') {
        showHome(opts.scrollToId || 'projects');
      } else {
        showProject(where);
      }
      current = where;
    });
    busy = false;
    if (queued) {
      const q = queued;
      queued = null;
      go(q.where, q.opts);
    }
  }

  function routeFromHash() {
    const where = whereFromHash();
    go(where, { scrollToId: where === 'home' ? (sectionFromHash() || 'projects') : null });
  }

  document.querySelectorAll('.project-card__details').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const card = btn.closest('[data-project]');
      const id = card && card.getAttribute('data-project');
      if (!id || !PROJECTS[id]) return;
      history.pushState(null, '', '#/project/' + id);
      go(id);
    });
  });

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      history.pushState(null, '', '#projects');
      go('home', { scrollToId: 'projects' });
    });
  }

  window.addEventListener('hashchange', routeFromHash);
  window.addEventListener('popstate', routeFromHash);

  // primeira carga: o loader já está na tela desde o HTML; a rota inicial
  // (home ou um projeto aberto direto pelo link) é montada por trás dele
  busy = true;
  runLoader(() => {
    const where = whereFromHash();
    if (where === 'home') {
      // mantém a rolagem natural da home (ex.: link com #sobre)
    } else {
      showProject(where);
    }
    current = where;
  }).then(() => {
    busy = false;
    if (queued) {
      const q = queued;
      queued = null;
      go(q.where, q.opts);
    }
  });

  window.__refreshProjectModal = function () {
    if (currentId) fill(currentId);
  };
})();
