(() => {
  const panels = [...document.querySelectorAll('.work-panel')];
  const dialogs = panels.map(panel => panel.querySelector('dialog'));
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('is-active', entry.isIntersecting);
    }
  });
  // A tall panel must finish scrolling before its successor can cover it.
  const sizes = new ResizeObserver(entries => {
    for (const {target} of entries) {
      target.style.top = Math.min(0, window.innerHeight - target.offsetHeight) + 'px';
    }
  });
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
    visibility.observe(panel);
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
