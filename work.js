(() => {
  const panels = [...document.querySelectorAll('.work-panel')];
  const dialogs = panels.map(panel => panel.querySelector('dialog'));
  // Sticky panels remain in the viewport even when a later panel covers them.
  let visible = false, pending = false;
  function animateVisiblePanels() {
    pending = false;
    const boxes = panels.map(panel => panel.getBoundingClientRect());
    const illustrations = panels.map(panel => panel.querySelector('.work-art').getBoundingClientRect());
    panels.forEach((panel, i) => {
      const start = Math.max(0, illustrations[i].top);
      const end = Math.min(innerHeight, illustrations[i].bottom, boxes[i+1]?.top ?? Infinity);
      panel.classList.toggle('is-active', visible && end > start);
    });
  }
  function schedule() {
    if (visible && !pending) {
      pending = true;
      requestAnimationFrame(animateVisiblePanels);
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    animateVisiblePanels();
  }).observe(document.querySelector('#projects'));
  window.addEventListener('scroll', schedule, {passive:true});
  function fitPanels() {
    const heights = panels.map(panel => panel.offsetHeight);
    panels.forEach((panel, i) => {
      panel.style.setProperty('--pin', Math.min(0, innerHeight - heights[i]) + 'px');
    });
    schedule();
  }
  window.addEventListener('resize', fitPanels);
  const sizes = new ResizeObserver(fitPanels);
  function openCase(index) {
    dialogs[index].showModal();
    dialogs[index].scrollTop = 0;
  }
  panels.forEach((panel, index) => {
    // Keyboard focus can move backwards into a panel hidden by the stack.
    panel.addEventListener('focusin', event => {
      if (!event.target.matches(':focus-visible') || event.target.closest('dialog')) return;
      const next = panels[index + 1];
      if (next && next.getBoundingClientRect().top < event.target.getBoundingClientRect().bottom) {
        panel.previousElementSibling.scrollIntoView({behavior: 'instant'});
      }
    });
    sizes.observe(panel);
    panel.querySelector('.work-copy button').onclick = () => openCase(index);
    panel.querySelector('.next-case').onclick = () => {
      dialogs[index].close();
      const next = (index + 1) % panels.length;
      panels[next].previousElementSibling.scrollIntoView({behavior: 'instant'});
      panels[next].querySelector('.work-copy button').focus({preventScroll: true});
      openCase(next);
    };
  });
})();
