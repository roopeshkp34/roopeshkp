(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const view = document.querySelector('.route-view');
  const nodes = [...view.querySelectorAll('.route-nodes span')];
  const description = view.querySelector('p');
  const routes = [
    [nodes.map(node => node.textContent), description.textContent],
    [['API', 'RabbitMQ', 'Celery worker'], 'The API sends a job to RabbitMQ. A Celery worker picks it up so the user can continue. I check what happens if the same job runs twice.'],
    [['Service event', 'Tornado', 'WebSocket client'], 'Tornado pushes events to connected clients over WebSockets. I test how clients reconnect after a dropped connection.'],
    [['Document', 'LangGraph', 'Specialist agents'], 'LangGraph coordinates agents that check customer documents and flag potential fraud. SQL audit trails help reviewers trace the queries behind a result.']
  ];
  const buttons = document.querySelectorAll('.routes-menu button');
  buttons.forEach((button, index) => {
    button.onclick = () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      buttons.forEach(item => item.setAttribute('aria-pressed', item === button));
      const [labels, text] = routes[index];
      nodes.forEach((node, i) => node.textContent = labels[i]);
      description.textContent = text;
      view.classList.add('changed');
    };
  });
  view.addEventListener('animationend', () => view.classList.remove('changed'));

  const email = document.querySelector('.email a');
  const copy = document.querySelector('#copy-email');
  const status = document.querySelector('.email [role=status]');
  let clearMessage;
  copy.hidden = false;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(email.textContent);
      status.textContent = 'Email copied';
    } catch {
      getSelection().selectAllChildren(email);
      status.textContent = 'Email selected. Use Copy to save it.';
    }
    clearTimeout(clearMessage);
    clearMessage = setTimeout(() => status.textContent = '', 3000);
  };

  const stats = document.querySelector('#stats');
  const architecture = document.querySelector('#architecture');
  const contact = document.querySelector('#contact');
  const signature = contact.querySelector('.signature');
  const sections = [stats, architecture, contact];
  const visible = new Set();
  let frame;
  function update() {
    frame = null;
    for (const section of visible) {
      const top = section.getBoundingClientRect().top;
      const travel = Math.min(innerHeight * .65, section.offsetHeight);
      const progress = motion.matches ? Math.min(1, Math.max(0, (innerHeight - top) / travel)) : 1;
      if (section === contact) signature.style.setProperty('--draw', 1 - progress);
      if (section === stats) {
        [...stats.children].forEach((link, i) => {
          const amount = Math.min(1, Math.max(0, progress * 2.2 - i * .15));
          link.style.transform = 'translateY(' + (1 - amount) * 28 + 'px)';
          link.style.opacity = .35 + .65 * amount;
        });
      } else {
        const content = section === contact ? contact.querySelector('.reach') : architecture.querySelector('h2');
        content.style.transform = 'translateY(' + (1 - progress) * 44 + 'px)';
        content.style.opacity = .4 + .6 * progress;
      }
    }
  }
  function schedule() {
    if (visible.size && !frame) frame = requestAnimationFrame(update);
  }
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
      if (target === architecture) view.classList.toggle('flowing', isIntersecting);
    }
    schedule();
  });
  sections.forEach(section => observer.observe(section));
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  motion.addEventListener('change', schedule);
})();

(() => {
  const dock = document.querySelector('.dock');
  const menu = dock.querySelector('button');
  const line = document.querySelector('.reading-line');
  const links = [...dock.querySelectorAll('#dock-links a')];
  const sections = links.map(link => document.querySelector(link.hash));
  const compact = matchMedia('(max-width: 740px)');
  dock.hidden = false;
  let active, open = false, last = 0, pending = false, revealed = false;
  function toggle(expanded) {
    open = expanded;
    menu.setAttribute('aria-expanded', expanded);
    menu.textContent = expanded ? 'Close' : active?.textContent || 'Menu';
    menu.setAttribute('aria-label',expanded ? 'Close navigation' : 'Open navigation, '+menu.textContent);
  }
  function render() {
    pending = false;
    const y = Math.max(0, scrollY);
    const max = document.documentElement.scrollHeight - innerHeight;
    const tops = sections.map(section => section.getBoundingClientRect().top);
    const progress = max > 0 ? Math.min(1, y / max) : 0;
    line.style.transform = 'scaleX(' + progress + ')';
    const afterHero = tops[0] < innerHeight * .24;
    const index = progress >= .999 ? links.length-1 :
      Math.max(0, tops.findLastIndex(top => top <= innerHeight * .32));
    if (active !== links[index]) {
      active?.removeAttribute('aria-current');
      active = links[index];
      active.setAttribute('aria-current','location');
      toggle(open);
    }
    if (!afterHero) {
      if (open) toggle(false);
      dock.inert = true;
      revealed = false;
    } else {
      dock.inert = false;
      if (open || y < last - 6 || progress >= .999 || last === 0) revealed = true;
      else if (y > last + 12) revealed = false;
    }
    if (Math.abs(y-last)>12 || y === 0) last = y;
    dock.classList.toggle('away', !revealed);
  }
  let settle;
  function schedule() {
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (!dock.inert) {
        revealed = true;
        dock.classList.remove('away');
      }
    }, 380);
    if (!pending) requestAnimationFrame(render);
    pending = true;
  }
  menu.onclick = () => toggle(!open);
  dock.addEventListener('click', e => {
    if (e.target.closest('a')) {
      toggle(false);
      if (e.detail) document.activeElement.blur();
    }
  });
  document.addEventListener('pointerdown', e => {
    if (open && !dock.contains(e.target)) toggle(false);
  });
  dock.addEventListener('focusout', e => {
    if (open && e.relatedTarget && !dock.contains(e.relatedTarget)) toggle(false);
  });
  document.addEventListener('keydown', e => {
    if (open && e.key === 'Escape') {
      toggle(false);
      menu.focus();
    }
  });
  compact.addEventListener('change', () => toggle(false));
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(document.querySelector('main'));
  render();
})();
