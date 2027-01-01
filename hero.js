(() => {
  const hero = document.querySelector('#hero');
  const stage = hero.querySelector('.stage');
  const intro = hero.querySelector('.intro');
  const mast = hero.querySelector('.mast');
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
  const heading = document.querySelector('.bio-heading');
  let shiftX = 0, shiftY = 0;
  function placeOrb(x,y) {
    shiftX = x;
    shiftY = y;
    heading.style.transform = y ? 'translateY('+y+'px)' : '';
    ecosystem.style.transform = x || y ? 'translate3d('+x+'px,'+y+'px,0)' : '';
  }
  const canvas = document.querySelector('#network');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  hero.classList.add('enhanced');
  const stacked = matchMedia('(max-width: 700px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const { sin, cos, PI } = Math;
  const tau = PI * 2;
  const controls = stage.querySelector('.traffic');
  controls.hidden = false;
  const [send, toggle, pause] = controls.querySelectorAll('button');
  const status = controls.querySelector('output');
  const nodes = [
    ['Client',-.405,0], ['Balancer',-.151,0],
    ['API A',.115,-.195], ['API B',.115,.195], ['Database',.4,0]
  ];
  const edges = [[0,1],[1,2],[1,3],[2,4],[3,4]];
  const packets = [];
  let selected;
  let online = true, next = 2, paused = false, elapsed = 0, count = 0;
  let w, h, narrow, size, centerX, centerY, pointerX = 0, pointerY = 0, yaw = 0, pitch = 0;
  let frame, visible = true, travel = 0;
  function dispatch(manual = false) {
    const server = online ? next : 2;
    selected = server;
    next = server === 2 ? 3 : 2;
    count++;
    // Give a manually launched request time to reach the database.
    if (manual) elapsed = -1.45;
    if (!paused && !reduced.matches) {
      packets.push({server, age:0, manual});
      if (packets.length > 14) packets.shift();
    }
    status.textContent = 'Simulated · #'+count+' → '+nodes[server][0];
    request();
  }
  send.onclick = () => dispatch(true);
  toggle.onclick = () => {
    online = !online;
    toggle.textContent = online ? 'Stop B' : 'Start B';
    for (const packet of packets) {
      if (!online && packet.server === 3 && packet.age < 2) packet.server = 2;
    }
    next = online ? 3 : 2;
    dispatch(true);
  };
  pause.onclick = () => {
    paused = !paused;
    pause.textContent = paused ? '▷' : 'Ⅱ';
    pause.setAttribute('aria-label',paused ? 'Resume traffic' : 'Pause traffic');
    lastPaint = 0;
    request();
  };
  function request() {
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    w = stage.clientWidth;
    h = stage.clientHeight;
    narrow = w/h <= .8;
    centerX = w*(narrow ? .5 : .748);
    centerY = h*(narrow ? .586 : h <= 480 ? .432 : .46);
    size = Math.min(w*(narrow ? .94 : .47),h*(narrow ? .61 : .91));
    controls.style.left = centerX+'px';
    controls.style.top = (centerY+size*.265+28)+'px';
    pause.hidden = reduced.matches;
    travel = Math.max(0, hero.offsetHeight - h);
    previousProgress = undefined;
    lastPaint = 0;
    const ratio = Math.min(devicePixelRatio, narrow ? 1.5 : 2, Math.sqrt(2400000 / (w*h)));
    canvas.width = w*ratio;
    canvas.height = h*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    request();
  }

  // Draw each service on a stack of beveled plates, with a distinct glyph.
  const icons = [
    'M-11 -7H11V7H-11Z M-11 -3H11 M-4 11H4 M0 7V11',
    'M-10 0H-1V-8H10M-1 0V8H10M6 -12L10 -8L6 -4M6 4L10 8L6 12',
    'M-5 -7L-12 0L-5 7M5 -7L12 0L5 7M2 -9L-2 9',
    'M-5 -7L-12 0L-5 7M5 -7L12 0L5 7M2 -9L-2 9',
    'M-10 -7C-10 -13 10 -13 10 -7C10 -1 -10 -1 -10 -7V7C-10 13 10 13 10 7V-7M-10 0C-10 6 10 6 10 0'
  ].map(path=>new Path2D(path));
  const tile = new Path2D('M-37 0L0 -21L37 0L0 21Z');
  function service(i,x,y,active) {
    const offline = i===3 && !online;
    const color = offline ? '#efaa8a' : active ? '#73ffda' : '#a5c7cc';
    const scale = Math.max(.72,size/545);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.lineWidth = 1.2;
    for (let k=i===4 ? 3 : 2;k>=0;k--) {
      ctx.save();
      ctx.translate(0,k*6-7);
      ctx.fillStyle = k ? '#08171c' : active ? '#12483f' : '#10242b';
      ctx.strokeStyle = k ? active ? '#339582' : '#37565f' : color;
      ctx.fill(tile);
      ctx.stroke(tile);
      ctx.restore();
    }
    ctx.translate(0,-7);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke(icons[i]);
    ctx.restore();
    ctx.fillStyle = color;
    ctx.font = '500 '+Math.max(11,Math.min(16,size*.024))+'px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(offline ? 'B offline' : nodes[i][0],x,y+scale*36+11);
  }

  // Sample the journey from absolute scroll position so reverse scrolling
  // retraces the camera path, including after a jump from the navigation.
  function ease(start,end,value) {
    const x = Math.min(1,Math.max(0,(value-start)/(end-start)));
    return x*x*(3-2*x);
  }
  const mix = (a,b,t) => a+(b-a)*t;
  let previousProgress, lastPaint = 0;
  function draw(now) {
    frame = null;
    const moving = !reduced.matches && !paused;
    const p = !reduced.matches && travel ? Math.min(1, Math.max(0,scrollY/travel)) : 0;
    const enter = ease(0,.34,p);
    const morph = ease(.29,.58,p);
    const mobile = stacked.matches;
    const land = mobile ? ease(.3,.56,p) : ease(.56,.89,p);
    const fade = 1-ease(.28,.42,p);
    // In the stacked layout the sphere is already centered horizontally.
    // Move the canvas to meet it and leave the entire About section in flow.
    const tracking = mobile ? p > .3 && p < .72 : p > .48 && p < 1;
    const target = tracking ? orb.getBoundingClientRect() : null;
    const originX = target ? target.left+target.width/2-shiftX : 0;
    const originY = target ? target.top+target.height/2-shiftY : 0;
    // Ease into the final resting place, then match the velocity of native scrolling.
    const cx = mix(mix(centerX,w*.5,enter),originX,land);
    const lift = mobile ? 0 : travel*(1-p)*(1-ease(.82,1,p));
    const cy = mix(mix(centerY,h*.5,enter),originY-lift,land);
    if (p !== previousProgress) {
      previousProgress = p;
      const leave = ease(0,.175,p);
      intro.style.transform = 'translateY('+(-leave*h*.07)+'px) scale('+(1+leave*.25)+')';
      intro.style.opacity = 1-leave;
      mast.style.opacity = 1-ease(.04,.24,p);
      mast.inert = p >= .24;
      controls.style.opacity = baseline.style.opacity = 1-ease(0,.15,p);
      controls.inert = baseline.inert = p >= .15;
      const appear = travel && !reduced.matches ? ease(.51,.695,p) : 1;
      ecosystem.style.opacity = appear;
      heading.style.opacity = mobile || !travel || reduced.matches ? appear : ease(.8,.98,p);
      ecosystem.inert = appear < .95;
      if (!mobile && target) placeOrb(cx-originX,cy-originY);
      else placeOrb(0,0);
      canvas.style.opacity = 1-ease(.55,.72,p);
    }
    if (p >= .72) return;
    const dt = moving && lastPaint ? Math.min(now-lastPaint,60)/620 : 0;
    lastPaint = now;
    if (moving && p < .72) request();
    elapsed += dt;
    if (elapsed >= 1.55) {
      elapsed -= 1.55;
      dispatch();
    }
    for (const packet of packets) packet.age += dt;
    while (packets.length && packets[0].age>=3) packets.shift();
    yaw += (pointerX-yaw)*.08;
    pitch += (pointerY-pitch)*.08;
    const radius = mix(Math.min(w*.4,h*.36),target ? target.width*.43 : 0,ease(.48,.66,p));
    const scale = mix(1,Math.min(w*(narrow ? .91 : .96),h*1.34)/size,enter) + .52*sin(PI*morph);
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.translate(cx,cy);
    ctx.rotate(-.17*sin(PI*enter) + .34*sin(PI*morph));
    const points = nodes.map(([,x,y],i)=>[
      (size*x+yaw*(i+1))*scale,(size*y+pitch*(i+1))*scale
    ]);
    // Interpolate the same points for both the wires and moving requests.
    function point(edge,u) {
      const [a,b] = edges[edge];
      const [x,y] = points[a], [endX,endY] = points[b];
      const t = u*tau, angle = edge*PI/edges.length + (1-land)*morph*PI;
      const sx = cos(t)*cos(angle), sy = sin(t)*.98-cos(t)*sin(angle)*.2;
      return [
        (x+(endX-x)*u)*(1-morph)+(sx*.984+sy*.179)*radius*morph,
        (y+(endY-y)*u*u*(3-2*u))*(1-morph)+(sy*.984-sx*.179)*radius*morph
      ];
    }
    edges.forEach(([a,b],i)=>{
      const disabled = !online && (a===3 || b===3);
      const lit = i===0 || a===selected || b===selected;
      ctx.globalAlpha = (disabled ? .23 : lit ? .88 : .5)*(1-morph*.45);
      ctx.setLineDash(disabled ? [4,6] : []);
      ctx.strokeStyle = lit ? '#63e6c2' : '#70abc2';
      ctx.lineWidth = 1.3 + enter*(1-morph);
      ctx.beginPath();
      for(let j=0;j<=80;j++) ctx.lineTo(...point(i,j/80));
      ctx.stroke();
    });
    ctx.setLineDash([]);
    // Fine strands separate as the network opens, then close on the globe.
    const bloom = morph < 1 ? sin(PI*morph) : 0;
    if (bloom > .01) {
      ctx.lineWidth = .9;
      ctx.strokeStyle = '#82decf';
      for (let i=0;i<edges.length;i++) {
        for (let j=1;j<=7;j++) {
          ctx.globalAlpha = bloom*(.32-j*.03);
          ctx.beginPath();
          for (let k=0;k<=64;k++) {
            const u = k/64;
            const [x,y] = point(i,u);
            const r = bloom*radius*j*.055*sin(PI*u);
            ctx.lineTo(x+r*sin(tau*u+i),y+r*cos(tau*u+i));
          }
          ctx.stroke();
        }
      }
    }

    for (const packet of packets) {
      if (reduced.matches) break;
      const leg = Math.floor(packet.age);
      const edge = leg===0 ? 0 : packet.server-1+(leg-1)*2;
      const u = packet.age-leg;
      for(let j=10;j>=0;j--) {
        const [x,y] = point(edge,Math.max(0,u-j*.013));
        ctx.globalAlpha = 1-j/11;
        ctx.fillStyle = packet.manual ? '#ffcd95' : '#89ffdb';
        ctx.beginPath();
        ctx.arc(x,y,j ? 2 : packet.manual ? 5 : 3.5,0,tau);
        ctx.fill();
      }
    }
    // Keep a visible packet on each emerging orbit even when traffic is paused.
    if (morph > 0) {
      ctx.globalAlpha = morph;
      ctx.fillStyle = '#9bffe2';
      edges.forEach((_,i)=>{
        const [x,y] = point(i,(i*.213+p*1.5)%1);
        ctx.beginPath();
        ctx.arc(x,y,3.5,0,tau);
        ctx.fill();
      });
    }
    ctx.globalAlpha = fade;
    if (fade) points.forEach(([x,y],i)=>{
      ctx.save();
      ctx.translate(x,y);
      const depth = 1 + enter*.28 + morph*.65;
      ctx.scale(depth,depth);
      service(i,0,0,i !== 2 && i !== 3 || i === selected);
      ctx.restore();
    });
    ctx.restore();
  }
  stage.addEventListener('pointermove', e => {
    if (reduced.matches || paused || e.pointerType !== 'mouse') return;
    pointerX = (e.clientX/w-.5)*3;
    pointerY = (e.clientY/h-.5)*3;
  });
  stage.addEventListener('pointerleave',()=>{ pointerX = pointerY = 0; });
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
      placeOrb(0,0);
      heading.style.opacity = '1';
      ecosystem.style.opacity = '1';
      ecosystem.inert = false;
      previousProgress = undefined;
    }
    request();
  }).observe(hero);
  resize();
  dispatch();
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
  const passages = [...about.querySelectorAll('.bio-story p')];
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
    // Leave the center open and keep adjacent touch targets apart.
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
    // Leave touch gestures entirely to the browser, including diagonal swipes
    // that start on a moving icon. Taps still use the native button click.
    if (e.pointerType !== 'mouse') return;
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
