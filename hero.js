(() => {
  const hero = document.querySelector('#hero');
  const stage = hero.querySelector('.stage');
  const intro = hero.querySelector('.intro');
  const baseline = hero.querySelector('.baseline');
  const clock = hero.querySelector('time');
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit'
  });
  const tick = () => clock.textContent = format.format(new Date()) + ' IST';
  tick();
  setInterval(tick, 15000);

  const canvas = document.querySelector('#network');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  hero.classList.add('enhanced');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, PI } = Math;
  const tau = PI * 2;
  const stars = Array.from({length: 460}, () => [Math.random(), Math.random(), Math.random()]);
  // Wrap strands around a trefoil, using its tangent to orient each cross section.
  const steps = 192;
  const strands = Array.from({length: 48}, (_, j) => {
    const radius = .57 + .12 * sin(j * 12.3);
    return Array.from({length: steps}, (_, i) => {
      const t = tau * i / steps;
      const a = tau * j / 48 + t * 3;
      const dx = cos(t) + 4*cos(2*t);
      const dy = -sin(t) + 4*sin(2*t);
      const dz = 3*cos(3*t);
      const len = Math.hypot(dx,dy);
      const slope = Math.atan2(dz,len);
      const u = radius * cos(a), v = radius * sin(a);
      return [
        sin(t) + 2*sin(2*t) + (dy*u - dx*v*sin(slope))/len,
        cos(t) - 2*cos(2*t) - (dx*u + dy*v*sin(slope))/len,
        sin(3*t) + v*cos(slope)
      ];
    });
  });

  let w, h, narrow, pointerX = 0, pointerY = 0, yaw = 0, pitch = 0;
  let frame, visible = true, travel = 0;
  function request() {
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    w = stage.clientWidth;
    h = stage.clientHeight;
    narrow = w/h <= .8;
    travel = Math.max(0, hero.offsetHeight - h);
    previousProgress = undefined;
    lastPaint = 0;
    canvas.style.transformOrigin = narrow ? "50% 66.5%" : "";
    const ratio = Math.min(devicePixelRatio, narrow ? 1.5 : 2, Math.sqrt(2400000 / (w*h)));
    canvas.width = w*ratio;
    canvas.height = h*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    request();
  }
  let previousProgress, lastPaint = 0, phase = 0;
  function draw(now) {
    frame = null;
    const still = reduced.matches;
    if (!still) request();

    const p = !still && travel > 0 ? Math.min(1, Math.max(0,scrollY/travel)) : 0;
    const moving = p !== previousProgress;
    const zoom = p*p;
    if (moving) {
      // Zoom the phone canvas on the compositor. Keep its drawing surface
      // fixed so a swipe never magnifies the cost of drawing each strand.
      canvas.style.transform = narrow && p > 0
        ? `translate3d(0,${-16.5*p}%,0) rotate(${p}rad) scale(${1+zoom*4})`
        : '';
      previousProgress = p;
      intro.style.transform = 'scale(' + (1+zoom*3) + ')';
      intro.style.opacity = Math.max(0,1-p*1.9);
      baseline.style.opacity = Math.max(0,1-p*4);
      baseline.inert = p > .25;
    }
    // While swiping, reuse the last network frame. Resume its internal
    // motion without jumping ahead by the duration of the swipe.
    if (narrow && !still && lastPaint && (moving || p === 1)) {
      lastPaint = now;
      return;
    }
    if (!still && lastPaint) phase += Math.min(now - lastPaint, 50) / 1000;
    const t = still ? 0 : phase;
    lastPaint = now;
    const turn = narrow ? 0 : p;
    yaw += (pointerX-yaw)*.06;
    pitch += (pointerY-pitch)*.06;
    const angle = .24 + .21*sin(t*.35) + yaw + turn*1.6;
    const tilt = .38 + .16*sin(t*.29) + pitch;
    const scale = Math.min(w*(narrow ? .122 : .065), h*(narrow ? .062 : .106))*(narrow ? 1 : 1+zoom*4);
    const cx = w*(narrow ? .5 : .74-.24*p);
    const cy = h*(narrow ? .665 : .51);
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.translate(cx,cy);
    ctx.fillStyle = '#a2ffe5';
    for (const [x,y,r] of stars) {
      ctx.globalAlpha = r*.55;
      ctx.fillRect((x-.5)*scale*11,(y-.5)*scale*10,1.6*r,1.6*r);
    }
    ctx.rotate(-.37 + .13*sin(t*.3) + turn);
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0,0,0,0,0,scale*4);
    glow.addColorStop(0,'#10665b');
    glow.addColorStop(1,'#00202100');
    ctx.globalAlpha = .21;
    ctx.fillStyle = glow;
    ctx.fillRect(-4*scale,-4*scale,8*scale,8*scale);
    const ca=cos(angle), sa=sin(angle), ct=cos(tilt), st=sin(tilt);
    const stride = narrow ? 2 : 1;
    for (let j=0; j<strands.length; j+=stride) {
      const strand = strands[j];
      ctx.strokeStyle = j%5 ? '#39eabd' : '#90eafa';
      ctx.fillStyle = '#acffef';
      ctx.lineWidth = j%8 ? .65 : 1.1;
      const pulse = Math.floor((t*20+j*17)%steps);
      for (let i=0; i<=steps; i++) {
        const [x,y,z] = strand[i%steps];
        const depth = z*ca-x*sa;
        const d = depth*ct+y*st;
        const k = scale*10/(10-d);
        const X = (x*ca+z*sa)*k, Y = (y*ct-depth*st)*k;
        if (i) ctx.lineTo(X,Y);
        if (i%12===0) {
          ctx.globalAlpha = (.28+.07*d)*(j%8 ? 1 : 2);
          if (i) ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(X,Y);
        }
        if (i%4===0) {
          ctx.globalAlpha = .46+.15*d;
          ctx.fillRect(X,Y,1.35,1.35);
        }
        if (j%6===0 && i===pulse) {
          ctx.globalAlpha = .95;
          ctx.fillRect(X-1.6,Y-1.6,3.2,3.2);
          ctx.globalAlpha = .16;
          ctx.fillRect(X-4,Y-4,8,8);
        }
      }
    }
    ctx.restore();
  }
  stage.addEventListener('pointermove', e => {
    if (reduced.matches || e.pointerType !== 'mouse') return;
    pointerX = (e.clientX/w-.5)*.55;
    pointerY = (e.clientY/h-.5)*.45;
  });
  reduced.addEventListener('change', () => {
    yaw = pitch = pointerX = pointerY = 0;
    resize();
    if (!visible && reduced.matches) draw(0);
  });
  const sizes = new ResizeObserver(resize);
  sizes.observe(stage);
  sizes.observe(hero);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    request();
  }).observe(hero);
  resize();
})();

// Drive the handoff and reading highlight directly from the scroll position.
(() => {
  const about = document.querySelector('#about');
  const statement = about.querySelector('.statement');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 481px)');
  const words = statement.textContent.trim().split(/\s+/);
  const spans = words.map((word, i) => {
    const span = document.createElement('span');
    span.textContent = word;
    if (i < words.length - 1) span.style.color = 'inherit';
    return span;
  });
  statement.replaceChildren(...spans.flatMap(span => [span, ' ']));
  const clamp = x => Math.max(0, Math.min(x, 1));
  const passages = [...about.querySelectorAll('.bio-story p, .code-sample, .bio-quote')];
  const ease = value => 1 - (1 - clamp(value)) ** 3;
  let pending = false, visible = false, previous = -1;
  function update() {
    pending = false;
    const height = window.innerHeight;
    const {top} = about.getBoundingClientRect();
    // Use layout offsets so animated translations never affect the next frame.
    const positions = passages.map(el => top + el.offsetTop);
    const progress = motion.matches ? clamp(1 - top / height) : 1;
    if (progress !== previous) {
      previous = progress;
      about.style.setProperty('--veil', .85 * progress);
      const read = clamp((progress - .15) / .65);
      spans.forEach((span, i) => {
        const light = clamp((read * (words.length + 3) - i) / 4);
        span.style.opacity = .52 + .48 * light;
      });
    }
    passages.forEach((el, i) => {
      const amount = motion.matches ? ease((1.04 * height - positions[i]) / (.30 * height)) : 1;
      el.style.opacity = amount;
      el.style.transform = amount === 1 ? '' : `translateY(${(1-amount)*28}px)`;
    });
  }
  function schedule() {
    if (visible && !pending) {
      requestAnimationFrame(update);
      pending = true;
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, {rootMargin: '120px'}).observe(about);
  new ResizeObserver(schedule).observe(about);
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  motion.addEventListener('change', update);
  update();
})();

// Browser equivalent of the Python example. Work in whole cents.
(() => {
  const sample = document.querySelector('.code-sample');
  const run = sample.querySelector('button');
  const status = sample.querySelector('output');
  const cases = [...sample.querySelectorAll('li')];
  run.onclick = async () => {
    run.disabled = true;
    status.textContent = 'Checking…';
    const animate = matchMedia('(prefers-reduced-motion: no-preference)').matches;
    let passed = 0;
    cases.forEach(row => row.classList.remove('pass', 'fail'));
    for (const row of cases) {
      if (animate) await new Promise(resolve => setTimeout(resolve, 260));
      const cents = Number(row.dataset.cents);
      const count = Number(row.dataset.people);
      const base = Math.floor(cents / count);
      const shares = Array.from({length: count}, (_, i) => base + Number(i < cents % count));
      const amounts = shares.map(n => '$' + (n / 100).toFixed(2));
      const result = cents % count ? amounts.join(', ') : amounts[0] + ' each';
      const ok = result === row.querySelector('samp').textContent &&
        shares.reduce((sum, value) => sum + value, 0) === cents;
      row.classList.add(ok ? 'pass' : 'fail');
      if (ok) passed++;
    }
    status.textContent = passed + ' / ' + cases.length + ' passed';
    run.disabled = false;
  };
})();
