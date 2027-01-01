(() => {
  const root = document.documentElement;
  const mark = document.querySelector('.mast .mark');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let events;

  function finish() {
    events?.abort();
    root.classList.remove('rk-opening');
  }

  function play() {
    if (motion.matches || document.hidden || scrollY > 1) return finish();
    events = new AbortController();
    const options = {passive:true, signal:events.signal};
    for (const name of ['scroll','wheel','keydown','pointerdown','pagehide']) {
      window.addEventListener(name,finish,options);
    }
    document.addEventListener('visibilitychange',finish,options);
    document.querySelector('.baseline').addEventListener('animationend',finish,options);
    root.classList.add('rk-opening');
    const timer = setTimeout(finish,1300);
    events.signal.addEventListener('abort',() => clearTimeout(timer));
    try { localStorage.setItem('name-intro-v1','seen'); } catch {}
  }

  function syncMotion() {
    if (motion.matches) finish();
    mark.title = motion.matches ? 'Roopesh KP home' : 'Replay introduction';
    mark.setAttribute('aria-label',mark.title);
  }
  motion.addEventListener('change',syncMotion);
  syncMotion();
  mark.addEventListener('click',event => {
    if (!motion.matches && scrollY <= 1 && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      finish();
      void mark.offsetWidth;
      play();
    }
  });
  if (root.classList.contains('rk-opening')) play();
})();
