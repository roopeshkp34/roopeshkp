(() => {
  const lab = document.querySelector('#playground');
  const switcher = document.querySelector('.lab-switch');
  const flows = document.querySelector('#flows');
  const map = lab.querySelector('svg');
  const guide = lab.querySelector('#lab-guide');
  const result = lab.querySelector('#lab-result');
  const metrics = lab.querySelector('#lab-metrics');
  const run = lab.querySelector('#lab-run');
  const change = lab.querySelector('#lab-change');
  const modes = [...lab.querySelectorAll('.lab-select button')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let mode = 0;
  const timers = new Set();

  function later(ms, callback) {
    const timer = setTimeout(() => {
      timers.delete(timer);
      callback();
    }, ms);
    timers.add(timer);
  }

  // Each experiment supplies three columns of nodes and directed connections.
  // Values come exclusively from the simulation, never from user input.
  function draw(columns, edges, path = [], offline = []) {
    const points = {};
    const boxes = columns.map((column, col) => column.map(([id, name, value], i) => {
      const x = [85,300,515][col];
      const y = 143 + (i-(column.length-1)/2)*99;
      points[id] = {x,y};
      const state = offline.includes(id) ? 'off' : path.includes(id) ? 'lit' : '';
      return `<g class="${state}" transform="translate(${x} ${y})">
        <rect x="-82" y="-39" width="164" height="78" rx="12"/>
        <text y="-5">${name}</text><text class="value" y="21">${value}</text></g>`;
    }).join('')).join('');
    const pulses = [];
    const wires = edges.map(([start,end]) => {
      const a = points[start], b = points[end];
      const bend = (a.x+b.x)/2;
      const d = `M${a.x+82} ${a.y} C${bend} ${a.y} ${bend} ${b.y} ${b.x-82} ${b.y}`;
      const active = path.includes(start) && path.includes(end);
      if (active && !reduced.matches) {
        const delay = path[0] === start ? 0 : .32;
        pulses.push(`<circle r="5" fill="#90ffe2" cx="0" cy="0" data-delay="${delay}">
          <animateMotion path="${d}" dur=".34s" begin="indefinite"/></circle>`);
      }
      return `<path class="wire${active?' lit':''}" d="${d}"/>`;
    }).join('');
    map.innerHTML = wires + pulses.join('') + boxes;
    map.setAttribute('aria-label', columns.map(col => col.map(([,name,value]) => name+' '+value).join(', ')).join(' → '));
    map.querySelectorAll('animateMotion').forEach(animation => {
      animation.beginElementAt?.(Number(animation.parentNode.dataset.delay));
    });
  }

  function report(values, message) {
    metrics.innerHTML = Object.entries(values).map(([label,value]) =>
      `<span><b>${value}</b>${label}</span>`).join('');
    if (message) result.textContent = message;
  }

  function loadBalance() {
    guide.textContent = 'Send requests in turn to three servers. Take B offline to see how round robin skips an unavailable server.';
    run.textContent = 'Send request';
    let next = 0, online = true;
    const counts = [0,0,0];
    const names = ['A','B','C'];
    function render(index, message) {
      change.textContent = online ? 'Stop B' : 'Start B';
      const total = counts.reduce((a,b)=>a+b);
      draw([[['client','Client',total+' sent']],[['lb','Balancer','Round robin']],
        names.map((name,i)=>[name,'Server '+name,i===1 && !online?'Offline':counts[i]+' served'])],
        [['client','lb'],...names.map(name=>['lb',name])],
        index == null ? [] : ['client','lb',names[index]], online ? [] : ['B']);
      report({Requests:total,Online:online?'3 / 3':'2 / 3','Next server':names[next]},message);
    }
    run.onclick = () => {
      const index = next;
      counts[index]++;
      next = (index+1)%3;
      if (!online && next===1) next=2;
      render(index,'Server '+names[index]+' handled request '+counts.reduce((a,b)=>a+b)+'.');
    };
    change.onclick = () => {
      online = !online;
      if (!online && next===1) next=2;
      render(null,online?'Server B is available again.':'B is offline. A and C now share the traffic.');
    };
    render(null,'Send the first request to server A.');
  }

  function rateLimit() {
    guide.textContent = 'This API allows five requests per 10-second window. Try a burst of six to see which request gets rejected.';
    run.textContent = 'Send request';
    change.textContent = 'Send 6 at once';
    let expires = 0, used = 0, rejected = 0;
    function render(message, status) {
      const seconds = Math.max(0,Math.ceil((expires-Date.now())/1000));
      draw([[['client','Client','GET /bill']],[['limit','Rate limit',used+' of 5']],
        [['ok','API','200 OK'],['block','Blocked','429']]],
        [['client','limit'],['limit','ok'],['limit','block']],
        status?['client','limit',status]:[],status==='block'?['block']:[]);
      report({Allowed:used,Blocked:rejected,'Resets in':seconds?seconds+'s':'—'},message);
    }
    function tick(windowEnd) {
      if (expires !== windowEnd) return;
      if (Date.now() >= expires) {
        used = rejected = expires = 0;
        render('New window. All five requests are available again.');
      } else {
        render();
        later(1000,() => tick(windowEnd));
      }
    }
    function send(n) {
      if (!expires || Date.now()>=expires) {
        used = rejected = 0;
        expires = Date.now()+10000;
        const windowEnd = expires;
        later(1000,() => tick(windowEnd));
      }
      const allowed = Math.min(5-used,n);
      used += allowed;
      rejected += n-allowed;
      render(allowed<n ? allowed+' accepted, '+(n-allowed)+' blocked. HTTP 429 means too many requests.' :
        'HTTP 200 OK. '+(5-used)+' requests left in this window.',allowed<n?'block':'ok');
    }
    run.onclick = () => send(1);
    change.onclick = () => send(6);
    render('The first request starts a 10-second window.');
  }

  function cache() {
    guide.textContent = 'Read the same bill twice. The first lookup fills Redis from PostgreSQL. The second can skip the database. Timings are illustrative.';
    run.textContent = 'Read bill';
    change.textContent = 'Clear cache';
    let stored = false, hits = 0, misses = 0;
    function render(message, latency) {
      draw([[['api','API','Bill #42']],[['redis','Redis',stored?'Cached':'Empty']],[['db','PostgreSQL',misses+' reads']]],
        [['api','redis'],['redis','db']],latency===120?['api','redis','db']:latency?['api','redis']:[]);
      report({Hits:hits,Misses:misses,'Simulated time':latency?latency+' ms':'—'},message);
    }
    run.onclick = () => {
      if (stored) {
        hits++;
        render('Cache hit. Redis returned the bill without a database read.',4);
      } else {
        misses++;
        stored = true;
        render('Cache miss. PostgreSQL returned the bill and Redis stored a copy.',120);
      }
    };
    change.onclick = () => {
      stored = false;
      render('Cached copy removed. The next read goes to PostgreSQL.');
    };
    render('The cache starts empty.');
  }

  function queue() {
    guide.textContent = 'Queue four jobs for two Celery workers. Pause dispatch to build a backlog. Jobs already running will finish.';
    run.textContent = 'Add 4 jobs';
    const waiting = [], workers = [null,null];
    let paused = false, total = 0, done = 0;
    function render(message, assigned = [], incoming = false) {
      change.textContent = paused ? 'Resume' : 'Pause';
      run.disabled = waiting.length >= 40;
      draw([[['api','API',total+' jobs']],[['broker','RabbitMQ',waiting.length+' queued']],
        workers.map((job,i)=>[i,'Worker '+(i+1),job?'Job '+job:'Idle'])],
        [['api','broker'],['broker',0],['broker',1]],incoming?['api','broker',...assigned]:assigned.length?['broker',...assigned]:[]);
      report({Queued:waiting.length,Running:workers.filter(Boolean).length,Finished:done},
        message || (paused?'Dispatch paused.':done===total?'All jobs finished.':'Workers take the oldest waiting job first.'));
    }
    function dispatch(message, incoming = false) {
      const assigned = [];
      if (paused) return render(message,assigned,incoming);
      workers.forEach((job,i) => {
        if (job || !waiting.length) return;
        workers[i] = waiting.shift();
        assigned.push(i);
        later(1800,()=>{
          workers[i] = null;
          done++;
          dispatch();
        });
      });
      render(message,assigned,incoming);
    }
    run.onclick = () => {
      for(let i=0;i<4;i++) waiting.push(++total);
      dispatch(paused?'Four jobs queued. Resume to dispatch them.':'Four jobs entered the queue.',true);
    };
    change.onclick = () => {
      paused = !paused;
      dispatch();
    };
    render('Add a batch to see two workers process jobs in parallel.');
  }

  function agents() {
    guide.textContent = 'Choose a sample task. A coordinator routes it to the appropriate specialist. These are scripted examples with no external AI calls.';
    run.textContent = 'Check invoice';
    change.textContent = 'Verify customer';
    let tasks = 0;
    function render(step, invoice, message) {
      const target = invoice?'bill':'kyc';
      const labels = ['Ready','Received','Routing','Review','Complete'];
      draw([[['task','Request',step?(invoice?'Invoice':'Customer'):'Waiting']],[['hub','Coordinator',labels[step]]],
        [['bill','Document AI',step>=3 && invoice?'Read totals':'Idle'],['kyc','KYC agent',step>=3 && !invoice?'Check ID':'Idle']]],
        [['task','hub'],['hub','bill'],['hub','kyc']],step?['task','hub',target].slice(0,Math.min(step,3)):[]);
      report({Tasks:tasks,Stage:labels[step],Agent:step>=3?(invoice?'Docs':'KYC'):'—'},message);
    }
    function start(invoice) {
      run.disabled = change.disabled = true;
      tasks++;
      const messages = invoice ? ['Invoice received.','The coordinator selects document analysis.','The agent compares line items with the total.','The sample items add up to $23, matching the invoice.'] :
        ['Customer record received.','The coordinator selects identity verification.','The agent checks the document for required fields.','The sample ID is missing an expiry date. Flagged for human review.'];
      messages.forEach((message,i)=>later(i*800,()=>{
        render(i+1, invoice, message);
        if (i===3) run.disabled = change.disabled = false;
      }));
    }
    run.onclick = () => start(true);
    change.onclick = () => start(false);
    render(0,false,'Choose a task to start the workflow.');
  }

  const experiments = [loadBalance,rateLimit,cache,queue,agents];
  function reset() {
    timers.forEach(clearTimeout);
    timers.clear();
    run.disabled = change.disabled = false;
    experiments[mode]();
  }
  modes.forEach((button,i) => button.onclick = () => {
    if (i===mode) return;
    mode = i;
    modes.forEach(item => item.setAttribute('aria-pressed',item===button));
    reset();
  });
  lab.querySelector('#lab-reset').onclick = reset;
  switcher.querySelectorAll('button').forEach(button => button.onclick = () => {
    const showLab = button.getAttribute('aria-controls') === lab.id;
    lab.hidden = !showLab;
    flows.hidden = showLab;
    switcher.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',item===button));
  });
  reset();
  switcher.hidden = lab.hidden = false;
  flows.hidden = true;
})();
