(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function reveal(node) {
    if (!reduced.matches) node.animate([{opacity:.3, transform:'translateY(5px)'}, {opacity:1, transform:'none'}], 260);
  }

  function finance(root) {
    const checks = [
      ['Verification agent', 'documents', 'expired', 'D-018 · Renewal needed'],
      ['Fraud review agent', 'payments', 'flagged', 'P-042 · Manual review']
    ];
    root.innerHTML = `
      <div class="demo-label">Review desk <span>Sample data</span></div>
      <div class="actions"><button>Check ID</button><button>Check payments</button></div>
      <label class="history">SQL audit log<select aria-label="Recent queries"></select></label>
      <div class="audit" aria-live="polite"></div>`;
    const audit = root.querySelector('.audit');
    const buttons = [...root.querySelectorAll('button')];
    const history = root.querySelector('select');
    let run = 0;
    function execute(index) {
      const entry = new Option('#'+(++run)+' · '+checks[index][1],index);
      history.prepend(entry);
      if (history.length > 10) history.lastElementChild.remove();
      history.selectedIndex = 0;
      inspect(index);
    }
    history.onchange = () => inspect(Number(history.value));
    function inspect(index) {
      const [agent,table,status,result] = checks[index];
      buttons.forEach((button,i) => button.setAttribute('aria-pressed', i === index));
      audit.innerHTML = `<div>Coordinator → ${agent}</div>
        <pre><b>SELECT</b> id <b>FROM</b> ${table}
<b>WHERE</b> customer_id = 17
  <b>AND</b> status = '${status}'</pre>
        <div>${result}</div>`;
      const evidence = document.querySelector('#evidence');
      if (evidence) {
        const context = index === 0
          ? 'D-018 has expired. This check only looked for expired documents. It says nothing about the customer’s payment history.'
          : 'P-042 was flagged for review. The flag tells the reviewer which payment to inspect. It does not establish fraud.';
        evidence.innerHTML = `<pre>${audit.querySelector('pre').innerHTML}</pre><p>${context}</p>`;
      }
      reveal(audit);
    }
    buttons.forEach((button,i) => button.onclick = () => execute(i));
    execute(0);
  }

  function streaming(root) {
    root.innerHTML = `
      <div class="demo-label">Connection lab <span>Simulation</span></div>
      <div class="lane"><strong>WebSocket</strong><span>Browser</span><i></i>Server</div>
      <div class="lane"><strong>SSE</strong><span>Browser</span><i></i>Server</div>
      <div class="actions"><button>Push update</button><button>Send reply</button></div>
      <div class="feedback" role="status">Push a server update or reply from the browser.</div>`;
    const lanes = [...root.querySelectorAll('i')];
    let updates = 0, replies = 0;
    function send(reply) {
      lanes.forEach((lane,i) => {
        const blocked = reply && i === 1;
        lane.textContent = blocked ? '×' : reply ? '→' : '←';
        lane.getAnimations().forEach(a => a.cancel());
        if (!blocked && !reduced.matches) {
          const x = lane.clientWidth*.4*(reply ? 1 : -1);
          lane.animate([{transform:'translateX('+(-x)+'px)'},{transform:'translateX('+x+'px)'}],600);
        }
      });
      root.querySelector('.feedback').textContent = reply
        ? 'Reply '+(++replies)+' reached the server via WebSocket. SSE needs a separate HTTP request for replies.'
        : 'Update '+(++updates)+' reached both browsers over their existing connections.';
    }
    root.querySelectorAll('button').forEach((button,i) => button.onclick = () => send(i === 1));
    lanes[0].textContent = '↔';
    lanes[1].textContent = '←';
  }

  function dsur(root) {
    root.innerHTML = `
      <div class="demo-label">Report builder <span>Sample data</span></div>
      <div class="actions"><label>Study <select><option>ST-104</option><option>ST-215</option></select></label>
      <label>Participants <input type="number" min="1" max="9999" required value="128"></label></div>
      <div class="paper" aria-live="polite"><div>Development Safety Update Report</div>
        <strong>Study enrolment</strong><div class="draft"></div></div>
      <button>Download Word draft (.rtf) ↓</button>`;
    const study = root.querySelector('select');
    const count = root.querySelector('input');
    const draft = root.querySelector('.draft');
    const download = root.querySelector('button');
    function render() {
      download.disabled = !count.validity.valid;
      const n = count.valueAsNumber;
      draft.textContent = download.disabled ? 'Enter a whole number from 1 to 9,999.'
        : 'Study '+study.value+' enrolled '+n+' participant'+(n === 1 ? '' : 's')+' during the reporting period.';
      reveal(draft);
    }
    study.onchange = count.oninput = render;
    download.onclick = () => {
      const text = String.raw`{\rtf1\ansi\fs22 Sample draft - Development Safety Update Report\par\par\b Study enrolment\b0\par ${draft.textContent}}`;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([text],{type:'application/rtf'}));
      link.download = study.value+'-sample.rtf';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    };
    render();
  }

  const demos = {finance, streaming, dsur};
  document.querySelectorAll('.project-demo').forEach(root => demos[root.dataset.project](root));
})();
