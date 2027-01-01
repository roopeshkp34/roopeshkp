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
    if (!dialogs[index]) return;
    panel.querySelector('.work-copy button').onclick = () => openCase(index);
    panel.querySelector('.next-case').onclick = () => {
      dialogs[index].close();
      const next = (index + 1) % panels.length;
      if (!dialogs[next]) {
        location.assign(panels[next].querySelector('.case-link').href);
        return;
      }
      panels[next].previousElementSibling.scrollIntoView({behavior: 'instant'});
      panels[next].querySelector('.work-copy button').focus({preventScroll: true});
      openCase(next);
    };
  });
})();

(() => {
  const receipt = document.querySelector('.receipt');
  const choices = [...receipt.querySelectorAll('.people button')];
  const output = receipt.querySelector('output');
  const cents = 2300;
  function divide(count) {
    receipt.classList.remove('scanning');
    choices.forEach((choice, i) => choice.setAttribute('aria-pressed', count === i + 2));
    const shares = Array.from({length: count}, (_, i) => {
      const amount = Math.floor(cents / count) + Number(i < cents % count);
      const share = document.createElement('span');
      share.textContent = '$' + (amount / 100).toFixed(2);
      return share;
    });
    output.replaceChildren(...shares);
  }
  choices.forEach((choice, i) => choice.onclick = () => divide(i + 2));
  divide(3);
  function scan() {
    receipt.classList.remove('scanning');
    void receipt.offsetWidth;
    receipt.classList.add('scanning');
  }
  receipt.querySelector('.rescan').onclick = scan;
  new IntersectionObserver(([entry], observer) => {
    if (entry.intersectionRatio >= .5) {
      scan();
      observer.disconnect();
    }
  }, {threshold: .5}).observe(receipt);
})();
