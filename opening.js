(() => {
  const root = document.documentElement;
  const stage = document.querySelector('.stage');
  const mark = stage.querySelector('.mast .mark');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const opening = 'rk-opening';
  const clamp = x => Math.min(1, Math.max(0, x));
  const smooth = x => x*x*(3-2*x);
  let cancel;

  // Sample the same bold Arial letterforms and tracking as the header.
  function makeMark() {
    const mask = document.createElement('canvas');
    mask.width = 196;
    mask.height = 104;
    const ink = mask.getContext('2d', {willReadFrequently:true});
    ink.font = 'bold 128px Arial, sans-serif';
    ink.fillStyle = '#f3f4f6';
    const advance = ink.measureText('R').width - 128*.09;
    ink.fillText('R', 0, 96);
    ink.fillText('K', advance, 96);
    ink.fillStyle = '#65ffd2';
    ink.fillText('.', advance*2, 96);
    const pixels = ink.getImageData(0,0,mask.width,mask.height).data;
    const dots = [];
    for (let y=0; y<mask.height; y+=2) {
      for (let x=0; x<mask.width; x+=2) {
        const i = (y*mask.width+x)*4;
        if (pixels[i+3] < 100) continue;
        const angle = Math.random()*Math.PI*2;
        const radius = .12 + Math.random()*.6;
        dots.push({
          x:x-96, y:y-50,
          dx:Math.cos(angle)*radius, dy:Math.sin(angle)*radius,
          delay: Math.random()*.14 + x*.0005,
          mint:pixels[i]<160 || Math.random()<.12
        });
      }
    }
    return { mask, dots };
  }

  function play() {
    if (motion.matches || document.hidden || scrollY > 1 || cancel) {
      if (!cancel) root.classList.remove(opening);
      return;
    }
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return root.classList.remove(opening);
    const w = stage.clientWidth, h = stage.clientHeight;
    const ratio = Math.min(devicePixelRatio,2);
    canvas.width = w*ratio;
    canvas.height = h*ratio;
    canvas.id = 'rk-particles';
    canvas.setAttribute('aria-hidden','true');
    ctx.scale(ratio,ratio);
    const {mask,dots} = makeMark();
    const rect = mark.getBoundingClientRect();
    const endScale = parseFloat(getComputedStyle(mark).fontSize)/128;
    const startScale = Math.min(w*.46/196,h*.26/104,1.4);
    const centerX = w/2, centerY = h/2;
    const destX = rect.left + rect.width/2;
    const destY = rect.top + rect.height/2;
    const distance = Math.min(w,h);
    const events = new AbortController();
    let frame, start;

    cancel = () => {
      cancelAnimationFrame(frame);
      events.abort();
      root.classList.remove(opening);
      stage.style.removeProperty('--arrival');
      stage.style.removeProperty('--headline');
      stage.style.removeProperty('--handoff');
      canvas.remove();
      cancel = null;
    };
    for (const event of ['scroll','wheel','keydown','pointerdown','resize','pagehide']) {
      window.addEventListener(event,cancel,{passive:true,signal:events.signal});
    }
    document.addEventListener('visibilitychange',cancel,{signal:events.signal});
    root.classList.add(opening);
    stage.append(canvas);
    try { localStorage.setItem('rk-intro-v1','seen'); } catch { /* Replay still works. */ }

    function paint(now) {
      start ??= now;
      const ms = now-start;
      if (ms >= 1160 || !root.classList.contains(opening)) return cancel();
      const arrival = 1 - (1-clamp((ms-660)/500))**3;
      const move = smooth(clamp((ms-625)/470));
      const solid = smooth(clamp((ms-410)/155));
      const handoff = smooth(clamp((ms-1030)/100));
      stage.style.setProperty('--arrival',arrival);
      stage.style.setProperty('--headline',smooth(clamp((ms-(w/h < .8 ? 930 : 830))/(w/h < .8 ? 230 : 330))));
      stage.style.setProperty('--handoff',handoff);
      ctx.clearRect(0,0,w,h);
      if (solid < 1) {
        const point = Math.max(1.4,startScale*1.7);
        for (const dot of dots) {
          const p = clamp((ms/535-dot.delay)/.76);
          const spread = (1-p)**3;
          const x = centerX + dot.x*startScale + distance*spread*(dot.dx - dot.dy*p);
          const y = centerY + dot.y*startScale + distance*spread*(dot.dy + dot.dx*p);
          ctx.fillStyle = dot.mint ? '#65ffd2' : '#f3f4f6';
          ctx.globalAlpha = (.22+.78*p)*(1-solid);
          ctx.fillRect(x,y,point,point);
        }
      }
      if (solid > 0) {
        const scale = startScale+(endScale-startScale)*move;
        const x = centerX+(destX-centerX)*move;
        const y = destY+(centerY-destY)*(1-move)**2;
        ctx.globalAlpha = solid*(1-handoff);
        ctx.drawImage(mask,x-98*scale,y-52*scale,196*scale,104*scale);
      }
      frame = requestAnimationFrame(paint);
    }
    frame = requestAnimationFrame(paint);
  }

  function syncMotion() {
    if (motion.matches) cancel?.();
    const label = motion.matches ? 'Roopesh KP home' : 'Replay RK intro';
    mark.title = mark.ariaLabel = label;
  }
  motion.addEventListener('change',syncMotion);
  syncMotion();
  mark.addEventListener('click',event => {
    if (!motion.matches && scrollY <= 1 && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      play();
    }
  });
  function autoPlay() {
    if (root.classList.contains(opening)) play();
  }
  // WebKit can run deferred scripts before the hero stylesheet applies.
  if (getComputedStyle(stage).position === 'sticky') autoPlay();
  else window.addEventListener('load', autoPlay, {once:true});
})();
