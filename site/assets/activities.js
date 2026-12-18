/* One self-contained activity per chapter. All strings come from the local book. */
(() => {
  const data = JSON.parse(document.getElementById('activity-data').textContent);
  const lab = document.getElementById('activity');
  const area = lab.querySelector('.interactive');
  const format = new Intl.NumberFormat('en-US', {maximumFractionDigits: 4});
  const element = (tag, parent, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  };
  const button = (parent, text, action) => {
    const node = element('button', parent, '', text);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  };

  function calculator() {
    const label = element('label', area, '', data.control);
    label.htmlFor = 'parameter';
    const output = element('output', label);
    output.htmlFor.add('parameter');
    const slider = element('input', area);
    slider.type = 'range';
    slider.id = 'parameter';
    slider.min = 0;
    slider.max = data.values.length - 1;
    slider.value = data.initial;
    const chart = element('div', area, 'comparison');
    chart.setAttribute('aria-live', 'polite');
    const rows = data.labels.map(name => {
      const row = element('div', chart, 'measure');
      element('span', row, '', name);
      const value = element('strong', row);
      const rail = element('div', row, 'rail');
      const bar = element('i', rail);
      return {value, bar};
    });
    const maximum = Math.max(...data.results.flat());
    function draw() {
      const index = slider.valueAsNumber;
      output.value = format.format(data.values[index]);
      slider.setAttribute('aria-valuetext', output.value);
      data.results[index].forEach((amount, i) => {
        const join = ['%', '×'].includes(data.unit) ? '' : ' ';
        rows[i].value.textContent = format.format(amount) + join + data.unit;
        rows[i].bar.style.width = (100 * amount / maximum) + '%';
      });
    }
    slider.addEventListener('input', draw);
    button(area, 'Reset example', () => { slider.value = data.initial; draw(); }).className = 'reset';
    draw();
  }

  function animation() {
    const {frames, columns, layout} = data;
    const last = frames.length - 1;
    const stage = element('div', area, 'stage ' + layout);
    stage.style.setProperty('--cols', columns);
    stage.setAttribute('aria-hidden', 'true');
    const cells = frames[0][1].map(() => element('div', stage, 'cell'));
    const marker = layout === 'trace' ? element('i', stage, 'cursor') : null;
    const narration = element('div', area, 'narration');
    narration.setAttribute('aria-live', 'polite');
    narration.setAttribute('aria-atomic', 'true');
    const number = element('strong', narration);
    const caption = element('span', narration);
    const controls = element('div', area, 'playback');
    area.prepend(controls);
    let index = 0;
    let timer = null;
    const play = button(controls, 'Play', () => {
      if (timer) return pause();
      if (index === last) draw(0);
      play.textContent = 'Pause';
      timer = window.setInterval(() => draw(index + 1), layout === 'queue' ? 950 : 3500);
    });
    const back = button(controls, '←', () => seek(index - 1));
    back.setAttribute('aria-label', 'Previous step');
    const scrub = element('input', controls);
    scrub.type = 'range';
    scrub.min = 0;
    scrub.max = last;
    scrub.setAttribute('aria-label', 'Animation step');
    scrub.addEventListener('input', () => seek(scrub.valueAsNumber));
    const next = button(controls, '→', () => seek(index + 1));
    next.setAttribute('aria-label', 'Next step');
    function pause() {
      window.clearInterval(timer);
      timer = null;
      play.textContent = index === last ? 'Replay' : 'Play';
    }
    function seek(step) {
      draw(step);
      pause();
    }
    function draw(step) {
      index = step;
      const [description, state] = frames[step];
      state.forEach(([label, tone], i) => {
        cells[i].textContent = label;
        cells[i].className = 'cell ' + tone;
      });
      if (marker) marker.style.left = (100 * (step + .5) / columns) + '%';
      number.textContent = 'Step ' + (step+1) + ' of ' + frames.length;
      caption.textContent = description;
      scrub.value = index;
      scrub.setAttribute('aria-valuetext', number.textContent);
      back.disabled = index === 0;
      next.disabled = index === last;
      if (index === last) pause();
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    window.addEventListener('pagehide', pause);
    lab.addEventListener('toggle', () => { if (!lab.open) pause(); });
    draw(0);
  }

  function diagnostic() {
    const choices = element('div', area, 'choices');
    const feedback = element('p', area, 'feedback');
    feedback.setAttribute('role', 'status');
    for (const [label, explanation] of data.choices) {
      const option = button(choices, label, () => {
        for (const other of choices.children) other.setAttribute('aria-pressed', String(other === option));
        feedback.textContent = explanation;
      });
      option.setAttribute('aria-pressed', 'false');
    }
  }

  function logits() {
    area.innerHTML = `
      <label for="length">Prompt length <output for="length" id="tokens"></output></label>
      <input type="range" id="length" min="1" max="4096" value="2048">
      <canvas class="tensor" width="1280" height="320" aria-hidden="true"></canvas>
      <div class="legend"><span>Earlier positions</span><span>Last position</span></div>
      <div class="numbers" aria-live="polite"><div>All positions<strong id="all"></strong></div>
      <div>Last position only<strong>64 KiB</strong></div><div>Size ratio<strong id="ratio"></strong></div></div>`;
    const slider = document.getElementById('length');
    const ctx = area.querySelector('canvas').getContext('2d');
    function draw() {
      const count = slider.valueAsNumber;
      const number = format.format(count);
      const description = number + (count === 1 ? ' token' : ' tokens');
      document.getElementById('tokens').value = description;
      slider.setAttribute('aria-valuetext', description);
      for (let i = 0; i < 4096; i++) {
        ctx.fillStyle = i === count - 1 ? '#f56a32' : i < count ? '#087a6a' : '#d6e0d9';
        ctx.fillRect((i % 128)*10, Math.floor(i / 128)*10, 8, 8);
      }
      document.getElementById('all').textContent = count >= 16 ? count / 16 + ' MiB' : count * 64 + ' KiB';
      document.getElementById('ratio').textContent = number + '×';
    }
    slider.addEventListener('input', draw);
    draw();
  }

  function cache() {
    area.innerHTML = `
      <fieldset><legend>Tokens per block</legend></fieldset>
      <div class="pages" aria-hidden="true"></div>
      <div class="legend"><span>Reusable</span><span>Recomputed</span></div>
      <div class="numbers" aria-live="polite"><div>Full blocks<strong id="blocks"></strong></div>
      <div>Tokens reused<strong id="used"></strong></div><div>Recomputed<strong id="tail"></strong></div></div>`;
    const pages = area.querySelector('.pages');
    const group = area.querySelector('fieldset');
    for (const size of [4, 8, 16, 32, 64]) {
      const label = element('label', group);
      const input = element('input', label);
      input.type = 'radio';
      input.name = 'block';
      input.value = size;
      input.checked = size === 16;
      element('span', label, '', size);
    }
    function draw() {
      const size = Number(group.querySelector(':checked').value);
      const blocks = Math.floor(500 / size);
      const tail = 500 % size;
      const cols = Math.min(16, Math.ceil(512 / size));
      pages.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
      pages.innerHTML = '<i></i>'.repeat(blocks);
      if (tail) {
        const last = element('i', pages);
        const pct = tail / size * 100 + '%';
        last.style.background = 'linear-gradient(to right, var(--orange) ' + pct + ', #d8e2db ' + pct + ')';
      }
      document.getElementById('blocks').textContent = blocks;
      document.getElementById('used').textContent = blocks*size;
      document.getElementById('tail').textContent = tail;
    }
    group.addEventListener('change', draw);
    draw();
  }

  if (data.widget === 'logits') logits();
  else if (data.widget === 'cache') cache();
  else if (data.frames) animation();
  else if (data.choices) diagnostic();
  else calculator();
  if (data.lesson) element('p', lab, 'lesson', data.lesson);
  lab.hidden = false;

  // A few diagrams also have adjustable examples at the point of explanation.
  function range(parent, name, id, min, max, initial, update) {
    const label = element('label', parent, 'adjust', name);
    label.htmlFor = id;
    const value = element('output', label);
    value.htmlFor.add(id);
    const slider = element('input', label);
    Object.assign(slider, {id, type: 'range', min, max, value: initial});
    value.value = slider.value;
    slider.addEventListener('input', () => {
      value.value = slider.value;
      update();
    });
    return slider;
  }

  function roofline(parent) {
    element('p', parent, '', 'Keep the compute limit at 100 TFLOP/s. Slide the workload past the bend, then double the bandwidth and find the new bend.');
    const intensity = range(parent, 'FLOP per byte', 'intensity', 0, 200, 64, draw);
    const bandwidth = range(parent, 'Bandwidth (TB/s)', 'bandwidth', 1, 4, 1, draw);
    const plot = element('div', parent, 'roofline');
    plot.innerHTML = `<svg viewBox="0 0 440 186" aria-hidden="true">
      <path d="M48 16V144H416 M48 24H416 M48 84H416" fill="none" stroke="#afc2bb"/>
      <g fill="currentColor" font-size="12">
        <text x="12" y="28">100</text><text x="20" y="88">50</text><text x="28" y="148">0</text>
        <text x="45" y="164">0</text><text x="219" y="164">100</text><text x="393" y="164">200</text>
        <text x="191" y="183">FLOP / byte</text><text x="50" y="14">TFLOP / s</text>
      </g>
      <path class="ceiling" stroke="#087a6a" stroke-width="4" fill="none"/>
      <path class="guides" stroke="#344f50" stroke-width="1.5" stroke-dasharray="4 4" fill="none"/>
      <circle r="6.5" fill="#ff9258" stroke="#142e36" stroke-width="1.5"/>
    </svg>`;
    const result = element('p', parent, 'readout');
    result.setAttribute('role', 'status');
    function draw() {
      const rate = bandwidth.valueAsNumber;
      const peak = Math.min(100, intensity.valueAsNumber * rate);
      const x = 48 + intensity.valueAsNumber * 1.84;
      const y = 144 - 1.2 * peak;
      plot.querySelector('.ceiling').setAttribute('d', 'M48 144L' + (48 + 184/rate) + ' 24H416');
      plot.querySelector('.guides').setAttribute('d', 'M48 ' + y + 'H' + x + 'V144');
      plot.querySelector('circle').setAttribute('cx', x);
      plot.querySelector('circle').setAttribute('cy', y);
      result.textContent = 'Theoretical limit of ' + peak + ' TFLOP/s. The two limits meet at ' +
        format.format(100/rate) + ' FLOP per byte. ' + (peak < 100 ?
        'More bandwidth could raise this ceiling.' : 'More bandwidth alone cannot raise this ceiling.');
    }
    draw();
  }

  function bubbles(parent) {
    element('p', parent, '', 'Each row is a stage in a forward pass. Follow the numbered microbatches from left to right. Crosses mark idle slots.');
    const stages = range(parent, 'Stages', 'stages', 1, 6, 4, draw);
    const batches = range(parent, 'Microbatches', 'batches', 1, 8, 4, draw);
    const grid = element('div', parent, 'stage schedule');
    grid.setAttribute('aria-hidden', 'true');
    const result = element('p', parent, 'readout');
    result.setAttribute('role', 'status');
    function draw() {
      const s = stages.valueAsNumber;
      const m = batches.valueAsNumber;
      const ticks = s + m - 1;
      grid.replaceChildren();
      grid.style.setProperty('--cols', ticks);
      for (let stage = 0; stage < s; stage++) {
        for (let tick = 0; tick < ticks; tick++) {
          const id = tick - stage + 1;
          const busy = id > 0 && id <= m;
          element('div', grid, busy ? 'cell done' : 'cell masked', busy ? id : '×');
        }
      }
      result.textContent = s*m + ' of ' + s*ticks + ' stage slots do useful work. ' +
        (100*(s-1)/ticks).toFixed(1) + '% of the schedule is idle.';
    }
    draw();
  }

  function batching(parent) {
    element('p', parent, '', 'Four requests arrive together. A, B, C and D need 5, 2, 3 and 1 decode steps. Two slots are available. Each step takes the same time.');
    const tick = range(parent, 'Elapsed steps', 'elapsed', 1, 8, 3, draw);
    const schedules = [
      ['Static batches', ['AAAAACCC', 'BB---D--']],
      ['Continuous batching', ['AAAAAD--', 'BBCCC---']]
    ];
    const boards = schedules.map(([name, slots]) => {
      element('strong', parent, 'schedule-label', name);
      const grid = element('div', parent, 'stage schedule');
      grid.setAttribute('aria-hidden', 'true');
      grid.style.setProperty('--cols', 8);
      const cells = [...slots.join('')].map(() => element('div', grid, 'cell'));
      return {cells, slots};
    });
    const result = element('p', parent, 'readout');
    result.setAttribute('role', 'status');
    function draw() {
      const elapsed = tick.valueAsNumber;
      const totals = boards.map(({cells, slots}) => {
        let work = 0;
        cells.forEach((cell, i) => {
          const t = i % 8;
          const request = slots[Math.floor(i/8)][t];
          const busy = request !== '-';
          if (busy && t < elapsed) work++;
          cell.textContent = busy ? request : '×';
          cell.className = 'cell ' + (t >= elapsed ? 'idle' : !busy ? 'masked' : t === elapsed-1 ? 'active' : 'done');
        });
        return work;
      });
      result.textContent = 'After ' + elapsed + (elapsed === 1 ? ' step, ' : ' steps, ') +
        'static batching has generated ' + totals[0] + ' tokens and continuous batching has generated ' +
        totals[1] + '. C can start in step 3 as soon as B finishes.';
    }
    draw();
  }

  const explorers = {
    'explore-roofline': roofline,
    'explore-continuous_batching': batching,
    'explore-pipeline_bubbles': bubbles
  };
  for (const panel of document.querySelectorAll('.explorer')) {
    explorers[panel.id](panel);
    panel.hidden = false;
    if (location.hash === '#' + panel.id) panel.open = true;
  }
})();
