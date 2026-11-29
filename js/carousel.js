/* Carrossel infinito dos projetos (setas, teclado e swipe).
   - 2 cards por vez (1 no celular).
   - Se todos os projetos cabem na tela, vira lista estática e as setas somem. */
(function(){
  const root = document.getElementById('projCarousel');
  if(!root) return;
  const track = root.querySelector('.carousel__track');
  const prevBtn = root.querySelector('.carousel__btn--prev');
  const nextBtn = root.querySelector('.carousel__btn--next');
  const originals = Array.from(track.children);
  const N = originals.length;

  const mqMobile = window.matchMedia('(max-width: 640px)');
  const perView = () => mqMobile.matches ? 1 : 2;

  let items = originals;
  let index = 0;
  let busy = false;
  let active = false;

  function makeClones(){
    return originals.map(el => {
      const c = el.cloneNode(true);
      c.dataset.clone = '1';
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('a, button').forEach(x => x.setAttribute('tabindex', '-1'));
      return c;
    });
  }

  function place(animate){
    if(!active){ track.style.transform = ''; return; }
    track.classList.toggle('no-anim', !animate);
    track.style.transform = 'translateX(' + (-items[index].offsetLeft) + 'px)';
    if(!animate){ void track.offsetWidth; track.classList.remove('no-anim'); }
  }

  function build(){
    track.querySelectorAll('[data-clone]').forEach(c => c.remove());
    busy = false;
    active = N > perView();
    root.classList.toggle('carousel--static', !active);
    prevBtn.hidden = nextBtn.hidden = !active;
    if(active){
      /* [cópias][originais][cópias] => dá pra andar nos dois sentidos sem acabar */
      makeClones().forEach(c => track.insertBefore(c, track.firstChild));
      makeClones().forEach(c => track.appendChild(c));
    }
    items = Array.from(track.children);
    index = active ? N : 0;
    place(false);
    /* clones novos precisam receber a tradução atual */
    if(window.__applyLang) window.__applyLang();
  }

  function settle(){
    if(!busy) return;
    if(index >= 2 * N){ index -= N; place(false); }
    else if(index < N){ index += N; place(false); }
    busy = false;
  }

  function go(dir){
    if(!active || busy) return;
    busy = true;
    index += dir;
    place(true);
    setTimeout(settle, 700); /* garantia caso o transitionend não dispare */
  }

  track.addEventListener('transitionend', e => { if(e.target === track) settle(); });
  prevBtn.addEventListener('click', () => go(-1));
  nextBtn.addEventListener('click', () => go(1));
  root.addEventListener('keydown', e => {
    if(e.key === 'ArrowLeft') go(-1);
    else if(e.key === 'ArrowRight') go(1);
  });

  /* swipe (toque) */
  let startX = null;
  root.addEventListener('pointerdown', e => { if(e.pointerType !== 'mouse') startX = e.clientX; });
  root.addEventListener('pointerup', e => {
    if(startX === null) return;
    const dx = e.clientX - startX; startX = null;
    if(Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
  });
  root.addEventListener('pointercancel', () => { startX = null; });

  let lastPv = perView();
  window.addEventListener('resize', () => {
    const pv = perView();
    if(pv !== lastPv){ lastPv = pv; build(); } else place(false);
  });
  window.addEventListener('load', () => place(false));
  build();
})();
