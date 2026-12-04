(function(){
  const html = document.documentElement;
  const root = document.body;

  /* ---------------- THEME ---------------- */
  const themeToggle = document.getElementById('themeToggle');
  const savedTheme = localStorage.getItem('theme');
  const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  html.setAttribute('data-theme', savedTheme || (prefersLight ? 'light' : 'dark'));

  themeToggle.addEventListener('click', () => {
    const current = html.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
  });

  /* ---------------- LANGUAGE ---------------- */
  const langToggle = document.getElementById('langToggle');
  const langOpts = langToggle.querySelectorAll('.lang-toggle__opt');
  let currentLang = localStorage.getItem('lang') || ((navigator.language || '').toLowerCase().startsWith('pt') ? 'pt' : 'en');

  function translateAll(){
    const dict = translations[currentLang] || translations.en;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if(dict[key] !== undefined){
        el.innerHTML = dict[key];
      }
    });
  }

  function applyLang(lang){
    currentLang = lang;
    localStorage.setItem('lang', lang);
    html.lang = lang === 'pt' ? 'pt-BR' : 'en';

    translateAll();

    langOpts.forEach(opt => {
      opt.classList.toggle('active', opt.dataset.lang === lang);
    });

    startTyping();
    if (window.__refreshProjectModal) window.__refreshProjectModal();
  }

  langToggle.addEventListener('click', () => {
    applyLang(currentLang === 'pt' ? 'en' : 'pt');
  });

  /* ---------------- TERMINAL TYPING EFFECT ---------------- */
  const typedEl = document.getElementById('typedRole');
  let typingTimeout = null;

  function startTyping(){
    if(typingTimeout) clearTimeout(typingTimeout);
    const dict = translations[currentLang] || translations.en;
    const text = dict['hero.role'];
    typedEl.textContent = '';
    let i = 0;

    function type(){
      if(i <= text.length){
        typedEl.textContent = text.slice(0, i);
        i++;
        typingTimeout = setTimeout(type, 32);
      }
    }
    type();
  }

  /* ---------------- INIT LANG (also triggers first typing) ---------------- */
  window.__applyLang = translateAll; // usado pelo carrossel ao recriar cópias dos cards
  applyLang(currentLang);

  /* ---------------- MOBILE MENU ---------------- */
  const burger = document.getElementById('burger');
  const navLinks = document.getElementById('navLinks');
  burger.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });
  navLinks.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      navLinks.classList.remove('open');
      // leave SPA project page when navigating to a section
      if (location.hash.startsWith('#/project/')) {
        history.pushState(null, '', a.getAttribute('href') || '#top');
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      }
    });
  });

  /* ---------------- SCROLL REVEAL ---------------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if(entry.isIntersecting){
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealEls.forEach(el => revealObserver.observe(el));

  /* ---------------- TIMELINE LINE DRAW ---------------- */
  const timeline = document.querySelector('.timeline');
  if(timeline){
    const timelineObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if(entry.isIntersecting){
          timeline.classList.add('is-drawn');
          timelineObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    timelineObserver.observe(timeline);
  }

  /* ---------------- STACK LAYERS STAGGER ---------------- */
  const layers = document.querySelectorAll('.stackviz__layer');
  layers.forEach((layer, idx) => {
    layer.style.transitionDelay = (idx * 0.12) + 's';
  });

  /* ---------------- CURSOR SPOTLIGHT ---------------- */
  const spotlight = document.getElementById('spotlight');
  window.addEventListener('pointermove', (e) => {
    spotlight.style.setProperty('--x', e.clientX + 'px');
    spotlight.style.setProperty('--y', e.clientY + 'px');
    spotlight.style.left = e.clientX + 'px';
    spotlight.style.top = e.clientY + 'px';
  });

  /* ---------------- FOOTER YEAR ---------------- */
  document.getElementById('year').textContent = new Date().getFullYear();

  /* ---------------- TIMELINE: linha termina no centro da última bolinha ---------------- */
  (function(){
    const tl = document.querySelector('.timeline');
    if(!tl) return;
    const items = tl.querySelectorAll('.timeline__item');
    const last = items[items.length - 1];
    if(!last) return;
    function fit(){
      // distância do fim da última bolinha até o fim da timeline
      // offsetTop/offsetHeight ignoram o translateY da animação de reveal
      const tail = tl.offsetHeight - (last.offsetTop + 2.6 * parseFloat(getComputedStyle(document.documentElement).fontSize));
      tl.style.setProperty('--tl-tail', Math.max(0, tail) + 'px');
    }
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
    if(window.ResizeObserver) new ResizeObserver(fit).observe(tl);
  })();

  /* ---------------- NAV BACKGROUND ON SCROLL ---------------- */
  const nav = document.getElementById('nav');
  window.addEventListener('scroll', () => {
    if(window.scrollY > 20){
      nav.style.boxShadow = '0 8px 30px -20px rgba(0,0,0,0.4)';
    } else {
      nav.style.boxShadow = 'none';
    }
  });
})();
