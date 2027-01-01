(() => {
  const panels = [...document.querySelectorAll('.work-panel')];
  function fitPanels() {
    const heights = panels.map(panel => panel.offsetHeight);
    panels.forEach((panel, i) => {
      panel.style.setProperty('--pin', Math.min(0, innerHeight - heights[i]) + 'px');
    });
  }
  window.addEventListener('resize', fitPanels);
  const sizes = new ResizeObserver(fitPanels);
  panels.forEach((panel, index) => {
    // Keyboard focus can move backwards into a panel hidden by the stack.
    panel.addEventListener('focusin', event => {
      if (!event.target.matches(':focus-visible')) return;
      const next = panels[index + 1];
      if (next && next.getBoundingClientRect().top < event.target.getBoundingClientRect().bottom) {
        panel.previousElementSibling.scrollIntoView({behavior: 'instant'});
      }
    });
    sizes.observe(panel);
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
