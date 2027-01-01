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

  const orb = document.querySelector('.orb');
  const ecosystem = orb.closest('.ecosystem');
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
      // Offset each meridian so the strands fan out instead of folding together.
      const latitude = t + j * 2.4;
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
        sin(3*t) + v*cos(slope),
        cos(latitude)*cos(j*PI/48), sin(latitude), cos(latitude)*sin(j*PI/48)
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
    if (!still && (!travel || scrollY < travel)) request();

    const p = !still && travel > 0 ? Math.min(1, Math.max(0,scrollY/travel)) : 0;

    const target = p < 1 ? orb.getBoundingClientRect() : null;
    const zoom = p*p;
    const morph = zoom*(3-2*p);
    if (p !== previousProgress) {
      previousProgress = p;
      intro.style.transform = 'scale(' + (1+zoom*3) + ')';
      intro.style.opacity = Math.max(0,1-p*1.9);
      baseline.style.opacity = Math.max(0,1-p*4);
      baseline.inert = p > .25;
      const appear = travel && !still ? Math.min(1, Math.max(0,(p-.6)/.32)) : 1;
      ecosystem.style.opacity = appear;
      ecosystem.inert = appear < .1;
      canvas.style.opacity = Math.min(1, (1-p)*4);
    }
    if (p === 1) return;
    if (!still && lastPaint) phase += Math.min(now - lastPaint, 50) / 1000;
    const t = still ? 0 : phase;
    lastPaint = now;
    const turn = p;
    yaw += (pointerX-yaw)*.06;
    pitch += (pointerY-pitch)*.06;
    const angle = .24 + .21*sin(t*.35) + yaw + turn*1.6;
    const tilt = .38 + .16*sin(t*.29) + pitch;
    // Each strand opens into a meridian. Aim at the actual About layout,
    // including its stacked position on phones, so reversing scroll retraces it.
    const spread = sin(PI*morph);
    const scale = Math.min(w*(narrow ? .122 : .065), h*(narrow ? .062 : .106))*(1+.55*spread);
    const cx = w*(narrow ? .5 : .74)*(1-morph) + (target.left+target.width/2)*morph;
    const cy = h*(narrow ? .665 : .51)*(1-morph) + (target.top+target.height/2)*morph;
    const radius = target.width*.43*(1+.44*spread);
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.translate(cx,cy);
    ctx.fillStyle = '#a2ffe5';
    for (const [x,y,r] of stars) {
      ctx.globalAlpha = r*.55;
      ctx.fillRect((x-.5)*scale*11,(y-.5)*scale*10,1.6*r,1.6*r);
    }
    ctx.rotate((-.37 + .13*sin(t*.3) + turn)*(1-morph) - .18*morph);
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
        const [x,y,z,sx,sy,sz] = strand[i%steps];
        const depth = z*ca-x*sa;
        const d = depth*ct+y*st;
        const k = scale*10/(10-d);
        const X = (x*ca+z*sa)*k*(1-morph) + sx*radius*morph;
        const Y = (y*ct-depth*st)*k*(1-morph) + (sy*.98-sz*.2)*radius*morph;
        if (i) ctx.lineTo(X,Y);
        if (i%12===0) {
          ctx.globalAlpha = (.28+.07*d)*(j%8 ? 1 : 2)*(1-.96*spread);
          if (i) ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(X,Y);
        }
        if (i%4===0) {
          ctx.globalAlpha = .46+.15*d+.17*spread;
          ctx.fillRect(X,Y,1.35+spread,1.35+spread);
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
  sizes.observe(orb);
  addEventListener('scroll', () => { if (!reduced.matches) request(); }, {passive:true});
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) {
      ecosystem.style.opacity = '1';
      ecosystem.inert = false;
      previousProgress = undefined;
    }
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
  const passages = [...about.querySelectorAll('.bio-story p, .bio-quote')];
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

// Rotate points on four latitude rings and project them onto the About canvas.
(() => {
  const orb = document.querySelector('.orb');
  const canvas = orb.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const buttons = [...orb.querySelectorAll('button')];
  const caption = orb.nextElementSibling.querySelector('span');
  const control = orb.nextElementSibling.querySelector('.spin');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI*2;
  const points = [];
  for (const [y, count, offset] of [[-.79,3,.2],[-.31,4,.38],[.31,4,1.1],[.79,3,.9]]) {
    for (let i=0; i<count; i++) points.push({y, angle: offset+i*tau/count});
  }
  let size, frame, last, visible, selected, drag, dragged;
  let angle = 0, paused = reduced.matches;
  function request() {
    if (!frame && visible && size) frame = requestAnimationFrame(render);
  }
  function render(time) {
    frame = null;
    if (!visible) return;
    if (!paused && !drag && !selected) {
      angle += Math.min(time-last || 0,50)*.00018;
      request();
    }
    last = time;
    const r = size*.43;
    ctx.clearRect(-size/2,-size/2,size,size);
    ctx.strokeStyle = '#69e5cf55';
    ctx.lineWidth = .8;
    ctx.beginPath();
    ctx.arc(0,0,r,0,tau);
    ctx.stroke();
    ctx.strokeStyle = '#69e5cf32';
    for (let i=0;i<8;i++) {
      const a = angle + i*Math.PI/8;
      ctx.beginPath();
      for (let k=0;k<=80;k++) {
        const t = k*tau/80;
        ctx.lineTo(r*Math.cos(t)*Math.cos(a),r*(Math.sin(t)*.98-Math.cos(t)*Math.sin(a)*.2));
      }
      ctx.stroke();
    }
    for (const y of [-.79,-.31,.31,.79]) {
      const radius = r*Math.sqrt(1-y*y);
      ctx.beginPath();
      ctx.ellipse(0,y*r*.98,radius,radius*.2,0,0,tau);
      ctx.stroke();
    }
    const nodes = points.map(({y,angle:a}) => {
      const radius = Math.sqrt(1-y*y);
      const z = radius*Math.sin(a+angle);
      const x = radius*Math.cos(a+angle);
      const v = y*.98-z*.2;
      return {x:r*(x*.984+v*.179),y:r*(v*.984-x*.179),z:z*.98+y*.2};
    });
    // Keep the initials and adjacent touch targets clear near the poles.
    for (let pass=0;pass<5;pass++) {
      nodes.forEach((node,i) => {
        const d = Math.hypot(node.x,node.y) || 1;
        const push = Math.max(0,r*.50-d);
        node.x += node.x/d*push;
        node.y += node.y/d*push;
        for(let j=0;j<i;j++) {
          const other = nodes[j];
          const dx=node.x-other.x, dy=node.y-other.y;
          const distance=Math.hypot(dx,dy) || 1;
          const gap=Math.max(0,Math.max(40,size*.15)-distance)/2;
          node.x+=dx/distance*gap; node.y+=dy/distance*gap;
          other.x-=dx/distance*gap; other.y-=dy/distance*gap;
        }
      });
    }
    ctx.beginPath();
    nodes.forEach(({x,y,z},i) => {
      const button = buttons[i];
      const active = selected === button;
      const scale = active ? 1.12 : .93+.12*z;
      button.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,0) scale(${scale})`;
      button.style.opacity = active ? 1 : .89+.11*z;
      button.style.zIndex = active ? 30 : Math.round(12+z*10);
      ctx.moveTo(0,0);
      ctx.lineTo(x*.984-y*.179,x*.179+y*.984);
    });
    ctx.strokeStyle = '#76ffdb30';
    ctx.stroke();
  }
  function highlight(button) {
    selected?.classList.remove('selected');
    selected = button;
    if (button) {
      button.classList.add('selected');
      const label = document.createElement('strong');
      label.textContent = button.getAttribute('aria-label');
      caption.replaceChildren(label, ' ' + button.dataset.note);
    } else caption.textContent = 'Select a technology to explore my work.';
    request();
  }
  buttons.forEach(button => {
    button.onpointerenter = e => { if (e.pointerType==='mouse' && !drag) highlight(button); };
    button.onpointerleave = e => { if (e.pointerType==='mouse' && !button.matches(':focus-visible')) highlight(null); };
    button.onfocus = () => highlight(button);
    button.onblur = () => highlight(null);
    button.onclick = e => { if (!dragged || !e.detail) highlight(button); };
  });
  orb.onpointerdown = e => {
    if (!e.isPrimary) return;
    dragged = false;
    if (e.target === orb || e.target === canvas) orb.setPointerCapture(e.pointerId);
    drag = {x:e.clientX, angle, id:e.pointerId};
  };
  orb.onpointermove = e => {
    if (!drag || e.pointerId!==drag.id) return;
    const dx=e.clientX-drag.x;
    if (!dragged && Math.abs(dx)<5) return;
    if (!dragged) {
      orb.setPointerCapture(e.pointerId);
      dragged=true;
      highlight(null);
    }
    angle = drag.angle-dx/size*4;
    request();
  };
  orb.onpointerup = orb.onpointercancel = orb.onlostpointercapture = () => {
    drag = null;
    request();
  };
  orb.onpointerleave = e => {
    if (!orb.hasPointerCapture(e.pointerId)) drag = null;
  };
  function setPaused(value) {
    paused = value;
    control.textContent = paused ? '▷' : 'Ⅱ';
    control.setAttribute('aria-label',paused ? 'Start rotation' : 'Pause rotation');
    request();
  }
  control.onclick = () => { highlight(null); setPaused(!paused); };
  reduced.onchange = () => setPaused(reduced.matches);
  setPaused(paused);
  new ResizeObserver(() => {
    size = orb.clientWidth;
    const ratio = Math.min(devicePixelRatio,2);
    canvas.width = canvas.height = size*ratio;
    ctx.setTransform(ratio,0,0,ratio,canvas.width/2,canvas.height/2);
    ctx.rotate(-.18);
    request();
  }).observe(orb);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    request();
  }).observe(orb);
})();
