/* Project detail modal — globe de hard skills + soft skills narrativas */
(function () {
  const LAYER_OF = {
    React: 4, TypeScript: 4, HTML: 4, CSS: 4, JavaScript: 4, Charts: 4,
    Java: 3, 'Spring Boot': 3, 'Node.js': 3, Express: 3, Kotlin: 3, PHP: 3, Python: 3,
    MySQL: 2, Prisma: 2, SQLite: 2, 'Dados Públicos': 2, 'Public Data': 2,
    Docker: 1, Git: 1, JWT: 1, 'REST APIs': 3, authentication: 3
  };

  const PROJECTS = {
    janos: {
      github: 'https://github.com/Janosys-Log',
      techs: ['React', 'TypeScript', 'Java', 'Spring Boot', 'MySQL', 'Docker']
    },
    normas: {
      github: 'https://github.com/LuccasLukaDev/Janosys-Project',
      techs: ['HTML', 'CSS', 'JavaScript', 'MySQL']
    },
    aerocode: {
      github: 'https://github.com/LuccasLukaDev/AV3',
      techs: ['React', 'TypeScript', 'Node.js', 'Express', 'Prisma']
    },
    censo: {
      github: 'https://github.com/LuccasLukaDev/Janosys-Project',
      techs: ['JavaScript', 'Charts', 'Dados Públicos']
    }
  };

  const backdrop = document.getElementById('projectModal');
  if (!backdrop) return;

  const modal = backdrop.querySelector('.modal');
  const closeBtn = document.getElementById('modalClose');
  const titleEl = document.getElementById('modalTitle');
  const tagEl = document.getElementById('modalTag');
  const participationEl = document.getElementById('modalParticipation');
  const challengeEl = document.getElementById('modalChallenge');
  const hardPointsEl = document.getElementById('modalHardPoints');
  const softEl = document.getElementById('modalSoftSkills');
  const githubEl = document.getElementById('modalGithub');
  const globeRoot = document.getElementById('modalGlobe');

  let lastFocus = null;
  let currentId = null;
  let closing = false;
  let modalGlobe = null;

  function t(key) {
    const lang = localStorage.getItem('lang') || (navigator.language.startsWith('pt') ? 'pt' : 'en');
    const dict = (window.translations || translations)[lang] || translations.en;
    return dict[key] !== undefined ? dict[key] : key;
  }

  function toGlobeTechs(names) {
    return names.map(name => ({
      text: name,
      layer: LAYER_OF[name] || 3
    }));
  }

  function ensureGlobe() {
    if (modalGlobe) return modalGlobe;
    if (!window.createTechGlobe || !globeRoot) return null;
    modalGlobe = window.createTechGlobe(globeRoot, {
      compact: true,
      techs: [{ text: '…', layer: 4 }]
    });
    return modalGlobe;
  }

  function renderPoints(container, prefix, kind) {
    // kind: 'hard' | 'soft'  → keys prefix + kind + '.1.title'
    container.innerHTML = '';
    const itemClass = kind === 'hard' ? 'modal__tech-point' : 'modal__soft-item';
    const titleClass = kind === 'hard' ? 'modal__tech-point-title' : 'modal__soft-item-title';
    const descClass = kind === 'hard' ? 'modal__tech-point-desc' : 'modal__soft-item-desc';
    for (let i = 1; i <= 6; i++) {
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

  function fill(id) {
    const meta = PROJECTS[id];
    if (!meta) return;
    currentId = id;
    const prefix = 'modal.' + id + '.';

    tagEl.textContent = t(prefix + 'tag');
    titleEl.textContent = t(prefix + 'title');
    participationEl.textContent = t(prefix + 'participation');
    challengeEl.textContent = t(prefix + 'challenge');

    // Hard: globe + technical growth points
    const g = ensureGlobe();
    if (g && g.setTechs) {
      g.setTechs(toGlobeTechs(meta.techs));
    }
    renderPoints(hardPointsEl, prefix, 'hard');

    // Soft: narrative cards
    renderPoints(softEl, prefix, 'soft');

    githubEl.href = meta.github;
    backdrop.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const dict = (window.translations || translations)[
        localStorage.getItem('lang') || (navigator.language.startsWith('pt') ? 'pt' : 'en')
      ] || translations.en;
      if (dict[key] !== undefined) el.textContent = dict[key];
    });
  }

  function open(id) {
    if (closing) return;
    fill(id);
    lastFocus = document.activeElement;
    backdrop.hidden = false;
    void backdrop.offsetWidth;
    backdrop.classList.add('is-open');
    document.body.classList.add('modal-open');
    // start/resume globe after layout is visible
    requestAnimationFrame(() => {
      const g = ensureGlobe();
      if (g) {
        if (g.resize) g.resize();
        if (g.forceStart) g.forceStart();
      }
    });
    closeBtn.focus();
  }

  function close() {
    if (!backdrop.classList.contains('is-open') || closing) return;
    closing = true;
    backdrop.classList.add('is-closing');
    backdrop.classList.remove('is-open');
    document.body.classList.remove('modal-open');

    const done = () => {
      backdrop.classList.remove('is-closing');
      backdrop.hidden = true;
      closing = false;
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    };
    modal.addEventListener('transitionend', function handler(e) {
      if (e.target !== modal) return;
      modal.removeEventListener('transitionend', handler);
      done();
    });
    setTimeout(done, 350);
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.project-card__details');
    if (btn) {
      e.preventDefault();
      const card = btn.closest('.project-card');
      const id = card && card.dataset.project;
      if (id) open(id);
      return;
    }
    if (e.target === backdrop) close();
  });

  closeBtn.addEventListener('click', close);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && backdrop.classList.contains('is-open')) {
      e.preventDefault();
      close();
    }
  });

  window.__refreshProjectModal = function () {
    if (currentId && backdrop.classList.contains('is-open')) fill(currentId);
  };
})();
