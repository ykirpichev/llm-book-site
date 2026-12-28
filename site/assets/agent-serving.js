// A finite, closed burst. Times are milliseconds, lengths are prompt tokens.
// No dependence on a browser or wall clock in the event model.
function simulateAgents({agents, wait, growth, gib, rewrite = false, cap = agents}) {
  const capacity = gib * 8192; // 128 KiB per token
  const turns = 8;
  if (![agents, wait, growth, gib, cap].every(Number.isInteger) ||
      agents < 1 || cap < 1 || wait < 0 || growth < 0 || 1024 + 7 * growth > capacity) {
    throw new RangeError('Invalid workload or insufficient KV for a single prompt');
  }
  const cache = new Map(); // least recently served first
  const ready = [], events = [], finished = [];
  let clock = 0, next = 0, used = 0;
  const admit = () => ready.push({id: ++next, turn: 1, due: clock, admitted: clock});
  while (next < Math.min(agents, cap)) admit();
  while (ready.length) {
    ready.sort((a, b) => a.due - b.due || a.id - b.id);
    const {id, turn, due, admitted} = ready.shift();
    const start = Math.max(clock, due);
    const length = 1024 + (turn - 1) * growth;
    const prior = turn === 1 ? 0 : length - growth;
    const match = rewrite && (turn === 4 || turn === 7) ? 256 : prior;
    const resident = cache.get(id) || 0;
    const reused = Math.min(match, resident);
    // Attribute invalidation first. Only still-matching tokens can be lost to eviction.
    const edited = prior - match, lost = match - reused, fresh = length - prior;
    used -= resident;
    cache.delete(id);
    const victims = [];
    while (used + length > capacity) {
      const victim = cache.keys().next().value;
      victims.push(victim);
      used -= cache.get(victim);
      cache.delete(victim);
    }
    cache.set(id, length);
    used += length;
    clock = start + 20 + (length - reused) / 16;
    events.push({id, turn, length, reused, edited, lost, fresh, victims, start,
      finish: clock, queue: start - due, latency: clock - due, used, resident: [...cache]});
    if (turn < turns) {
      ready.push({id, turn: turn + 1, due: clock + wait, admitted});
    } else {
      finished.push({id, admitted, finish: clock});
      cache.delete(id);
      used -= length;
      if (next < agents) admit();
    }
  }
  const total = key => events.reduce((n, x) => n + x[key], 0);
  const p95 = values => values.sort((a, b) => a - b)[Math.ceil(0.95 * values.length) - 1];
  return {events, finished, capacity, elapsed: clock,
    evictions: events.reduce((n, x) => n + x.victims.length, 0),
    replay: total('edited') + total('lost'), edited: total('edited'), lost: total('lost'),
    prefill: total('length') - total('reused'), reused: total('reused'),
    turn95: p95(events.map(x => x.latency)), session95: p95(finished.map(x => x.finish)),
    admission95: p95(finished.map(x => x.admitted))};
}

if (typeof module !== 'undefined') module.exports = simulateAgents;

function mountAgentLab(heading) {
  const lab = document.createElement('section');
  lab.className = 'agent-lab';
  lab.setAttribute('aria-label', 'Interactive agent-serving simulator');
  heading.after(lab);
  const find = selector => lab.querySelector(selector);
  const format = n => n.toLocaleString('en-US');
  const seconds = n => (n / 1000).toFixed(3) + ' s';
  const controls = [
    ['agents', 'Agents arriving together', 1, 24, 1, 8, ''],
    ['wait', 'Tool wait', 0, 2000, 50, 200, ' ms'],
    ['growth', 'Growth per turn', 0, 1024, 128, 512, ' tokens'],
    ['gib', 'GPU memory for KV', 1, 16, 1, 2, ' GiB']
  ];
  lab.innerHTML = `
    <div class="ag-top"><b>8 turns · simulation</b><button type="button" id="ag-reset">Reset</button></div>
    <div class="ag-inputs">${controls.map(([id, label, min, max, step, initial, unit]) => `
      <div><label for="ag-${id}">${label}</label><output for="ag-${id}"></output>
      <input id="ag-${id}" type="range" min="${min}" max="${max}" step="${step}" value="${initial}" data-unit="${unit}"></div>
    `).join('')}</div>
    <div class="ag-policy">
      <label>Session cap <select id="ag-cap"><option value="0">All</option><option>2</option><option>4</option><option>8</option></select></label>
      <label><input id="ag-edit" type="checkbox"> Rewrite history on turns 4 and 7</label>
    </div>
    <div class="ag-totals" role="status"></div>
    <div class="ag-plot">
      <div class="ag-top"><b>Prompt tokens per call</b><span id="ag-scale"></span></div>
      <div class="ag-key"><span>Reused</span><span>New</span><span>Evicted</span><span>Rewritten</span></div>
      <div class="ag-bars" aria-hidden="true"></div>
      <div class="ag-player">
        <button id="ag-play" type="button">Play</button>
        <input type="range" min="1" aria-label="Inspect model call" id="ag-call">
        <button type="button" id="ag-jump">First eviction</button>
      </div>
      <div class="ag-top"><b id="ag-step"></b><span id="ag-time"></span></div>
      <div class="ag-cache" aria-hidden="true"></div>
      <div id="ag-detail"></div>
    </div>
    <div class="ag-compare"></div>
    <details><summary>How to read the trace</summary>
      Each bar is one call in service order. Height counts prompt tokens, not time.
      Drag the playhead or use the arrow keys. The strip shows the KV pool during that call,
      oldest on the left and current agent in dark teal. Empty space is free.
      Turn latency includes waiting for the worker and service. Session time also counts
      admission and tool waits. Both p95s use the nearest rank. The example below gives the full model.
    </details>`;
  const cap = find('#ag-cap'), edit = find('#ag-edit'), slider = find('#ag-call');
  const play = find('#ag-play'), jump = find('#ag-jump'), bars = find('.ag-bars');
  let run, timer, first;
  function pause() {
    clearInterval(timer);
    timer = null;
    play.textContent = slider.value === slider.max ? 'Replay' : 'Play';
  }
  function inspect(i) {
    const e = run.events[i];
    slider.value = i + 1;
    bars.querySelector('.current')?.classList.remove('current');
    bars.children[i].classList.add('current');
    find('#ag-step').textContent = `Call ${i+1}/${run.events.length} · A${e.id} · Turn ${e.turn}`;
    find('#ag-time').textContent = 'Start ' + seconds(e.start);
    const pool = find('.ag-cache');
    pool.replaceChildren();
    for (const [id, tokens] of e.resident) {
      const block = document.createElement('span');
      block.style.width = (100 * tokens / run.capacity) + '%';
      block.title = `A${id} · ${format(tokens)} tokens`;
      if (tokens / run.capacity * pool.clientWidth > 31) block.textContent = 'A' + id;
      pool.append(block);
    }
    const removed = e.victims.length ? ' Evicted ' + e.victims.map(id=>'A'+id).join(', ') + '.' : '';
    const line = `${format(e.used)} / ${format(run.capacity)} KV tokens.${removed} Reused ${format(e.reused)}, processed ${format(e.fresh)} new and replayed ${format(e.lost + e.edited)} (${format(e.lost)} evicted, ${format(e.edited)} rewritten). Waited ${e.queue} ms, ran ${e.finish-e.start} ms.`;
    find('#ag-detail').textContent = line;
    slider.setAttribute('aria-valuetext', find('#ag-step').textContent + '. ' + line);
    if (i === run.events.length - 1 || !timer) pause();
  }
  function redraw() {
    pause();
    const opts = {rewrite: edit.checked};
    for (const [id] of controls) {
      const input = find('#ag-' + id);
      opts[id] = input.valueAsNumber;
      input.previousElementSibling.value = format(opts[id]) + input.dataset.unit;
      input.setAttribute('aria-valuetext', format(opts[id]) + input.dataset.unit);
    }
    const baseline = simulateAgents(opts);
    run = +cap.value ? simulateAgents({...opts, cap: +cap.value}) : baseline;
    const stats = [['Evictions', format(run.evictions)], ['Replayed tokens', format(run.replay)],
      ['p95 turn', seconds(run.turn95)], ['p95 session', seconds(run.session95)]];
    find('.ag-totals').innerHTML = stats.map(([label,value]) => `<div>${label}<strong>${value}</strong></div>`).join('');
    const max = 1024 + 7 * opts.growth;
    find('#ag-scale').textContent = '0 – ' + format(max);
    bars.innerHTML = run.events.map(e => '<div>' + ['reused','fresh','lost','edited'].map(k =>
      `<i style="height:${100 * e[k] / max}%"></i>`).join('') + '</div>').join('');
    first = run.events.findIndex(e => e.victims.length);
    jump.disabled = first < 0;
    slider.max = run.events.length;
    inspect(Math.max(0, first));
    const compare = find('.ag-compare');
    const reference = +cap.value && +cap.value < opts.agents ? baseline :
      simulateAgents({...opts, gib: Math.ceil(max * opts.agents / 8192)});
    const name = reference === baseline ? 'Admitting everyone at once' : 'With enough KV for every session';
    compare.textContent = `Of ${format(run.prefill)} prefill tokens, ${format(run.lost)} are replayed after eviction and ${format(run.edited)} after edits. Admission p95 is ${seconds(run.admission95)}. ${name}, session p95 would be ${seconds(reference.session95)}.`;
  }
  for (const input of lab.querySelectorAll('input:not(#ag-call),select')) input.addEventListener('input', redraw);
  slider.oninput = () => { pause(); inspect(+slider.value - 1); };
  jump.onclick = () => { pause(); inspect(first); };
  bars.onclick = e => {
    pause();
    inspect(Math.max(0, Math.min(run.events.length - 1,
      Math.floor((e.clientX - bars.getBoundingClientRect().left) / bars.clientWidth * run.events.length))));
  };
  play.onclick = () => {
    if (timer) return pause();
    if (slider.value === slider.max) inspect(0);
    play.textContent = 'Pause';
    timer = setInterval(() => inspect(+slider.value), 620);
  };
  find('#ag-reset').onclick = () => {
    for (const input of lab.querySelectorAll('.ag-inputs input')) input.value = input.defaultValue;
    cap.value = '0';
    edit.checked = false;
    redraw();
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  redraw();
}

if (typeof document !== 'undefined') mountAgentLab(document.getElementById('agent-serving-simulator'));
