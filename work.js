(() => {
  const panels = [...document.querySelectorAll('.work-panel')];
  const anchors = panels.map(panel => panel.previousElementSibling);
  const projects = document.querySelector('#projects');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 601px)');
  let pending = false;

  // The anchors stay in document flow. Move only the demo through the arc,
  // keeping its controls and the copy at their normal size when settled.
  const scenes = panels.map(panel => ({
    demo: panel.querySelector('.split-demo, .project-demo'),
    copy: panel.querySelectorAll('header, h2, .work-copy')
  }));
  function ease(a,b,n) {
    const t = Math.min(1,Math.max(0,(n-a)/(b-a)));
    return t*t*(3-2*t);
  }
  function render() {
    pending = false;
    const height = innerHeight;
    const tops = anchors.map(anchor => anchor.getBoundingClientRect().top);
    const compact = innerWidth <= 760;
    projects.classList.toggle('orbiting',motion.matches);
    panels.forEach((panel,i)=>{
      const scene = scenes[i];
      const enabled = motion.matches;
      const lift = enabled && i ? Math.min(height,Math.max(0,tops[i])) : 0;
      const incoming = enabled ? ease(.08,i ? .75 : .91,tops[i]/height) : 0;
      const outgoing = enabled ? 1-ease(.39,.88,(tops[i+1] ?? height)/height) : 0;
      const phase = incoming-outgoing;
      if (scene.phase === phase && scene.lift === lift && scene.width === innerWidth && scene.height === height) return;
      scene.width = innerWidth;
      scene.height = height;
      scene.phase = phase;
      panel.toggleAttribute("data-moving",Math.abs(phase) > .04);
      scene.lift = lift;
      panel.style.transform = lift ? 'translateY(-'+lift+'px)' : '';
      panel.style.opacity = Math.abs(phase) === 1 ? '0' : '';
      const text = 1-ease(0,incoming ? .165 : .34,Math.abs(phase));
      for (const part of scene.copy) {
        part.style.opacity = phase ? text : '';
        part.style.transform = phase ? 'translateY('+phase*36+'px)' : '';
      }
      const arc = Math.sin(Math.PI*incoming);
      const x = compact ? .69*incoming-.29*arc-.65*outgoing :
        .39*incoming-.29*arc-.69*outgoing;
      const y = (compact ? .18 : .16)*arc-.30*Math.sin(outgoing*Math.PI/2);
      const scale = 1-.78*incoming+arc*(compact ? .23 : .43)-.67*outgoing;
      const tilt = 13*arc-15*outgoing;
      scene.demo.style.transform = phase ?
        'translate3d('+x*innerWidth+'px,'+y*height+'px,0) perspective(1200px) rotateY('+tilt+'deg) rotateZ('+(-tilt*.42)+'deg) scale('+scale+')' : '';
      scene.demo.style.opacity = phase ? 1-ease(.58,1,outgoing) : '';
    });
  }
  function schedule() {
    if (!pending) requestAnimationFrame(render);
    pending = true;
  }
  motion.addEventListener('change',schedule);
  addEventListener('scroll',schedule,{passive:true});
  new ResizeObserver(schedule).observe(document.querySelector('main'));
  function fitPanels() {
    const heights = panels.map(panel => panel.offsetHeight);
    panels.forEach((panel, i) => {
      panel.style.setProperty('--pin', Math.min(0, innerHeight - heights[i]) + 'px');
    });
    schedule();
  }
  window.addEventListener('resize', fitPanels);
  const sizes = new ResizeObserver(fitPanels);
  panels.forEach((panel, index) => {
    panel.addEventListener('focusin', event => {
      if (!motion.matches || !event.target.matches(':focus-visible')) return;
      const rect = event.target.getBoundingClientRect();
      if (scenes[index].phase || rect.left < 0 || rect.right > innerWidth || rect.top < 0 || rect.bottom > innerHeight) {
        const top = anchors[index].getBoundingClientRect().top;
        const offset = rect.bottom-panel.getBoundingClientRect().top;
        window.scrollBy({top:top+Math.max(0,offset-innerHeight+24),behavior:'instant'});
      }
    });
    sizes.observe(panel);
  });
  render();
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
