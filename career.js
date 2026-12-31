(() => {
  const groups = [...document.querySelectorAll('.toolkit details')];
  const layers = document.querySelectorAll('.stack-visual use');
  function highlight() {
    const selected = groups.findIndex(group => group.open);
    for (const layer of layers) {
      const index = Number(layer.dataset.index);
      layer.classList.toggle('lit', index === selected);
      layer.classList.toggle('above', index < selected);
    }
  }
  groups.forEach(group => group.addEventListener('toggle', highlight));
  highlight();

  const timeline = document.querySelector('.timeline');
  const track = timeline.querySelector('.track');
  const roles = [...timeline.querySelectorAll('article')];
  const year = document.querySelector('.year');
  let active = -1;
  let pending = false;
  function render() {
    pending = false;
    const top = timeline.getBoundingClientRect().top;
    if (top > innerHeight || top + timeline.offsetHeight < 0) return;
    const offsets = roles.map(role => role.offsetTop);
    const length = offsets.at(-1);
    const distance = Math.max(0, Math.min(length, innerHeight * .38 - top - 11));
    track.style.height = length + 'px';
    track.style.setProperty('--progress', length ? distance / length : 0);
    const index = offsets.findLastIndex(offset => offset <= distance);
    if (active === index || index < 0) return;
    active = index;
    roles.forEach((role, i) => {
      role.classList.toggle('current', i === index);
      role.classList.toggle('visited', i <= index);
    });
    year.textContent = roles[index].dataset.year;
    year.classList.add('changed');
  }
  year.addEventListener('animationend', () => year.classList.remove('changed'));
  function schedule() {
    if (!pending) requestAnimationFrame(render);
    pending = true;
  }
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  const observer = new ResizeObserver(schedule);
  observer.observe(timeline);
  observer.observe(document.querySelector('#skills'));
  render();
})();
