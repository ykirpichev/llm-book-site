// The browser experiment isolates parameter sharing in a softmax table.
(() => {
  const el = id => document.getElementById('bl-' + id);
  const data = JSON.parse(el('data').textContent);
  let groups, step, trace;
  function probability(g) {
    const scale = Math.max(...g.z);
    const ex = g.z.map(v => Math.exp(v - scale));
    const total = ex.reduce((a,b) => a+b, 0);
    return ex.map(v => v / total);
  }
  function measure() {
    const counts = [0,0], sums = [0,0];
    for (const g of groups.values()) {
      const p = probability(g)[g.target];
      g.count.forEach((n,i) => {counts[i] += n; sums[i] += p*n;});
    }
    trace.push(sums.map((v,i) => v/counts[i]));
  }
  function render() {
    const [train,test] = trace.at(-1).map(v => (100*v).toFixed(1)+'%');
    el('score').textContent = 'Step '+step+' · Mean correct answer probability · Train '+train+' · Held out '+test;
    const axis = Math.max(50,step);
    ['train','test'].forEach((name,i) => {
      const d = trace.map((r,t) => (t?'L':'M')+(24+286*t/axis)+' '+(130-120*r[i]));
      el(name).setAttribute('d',d.join(' '));
    });
    el('axis').textContent = axis+' steps';
  }
  function reset() {
    const mode = el('rule').value, shared = mode !== 'lookup';
    let extra = +el('extra').value;
    el('count').textContent = extra+' of 8';
    el('lr').textContent = (+el('rate').value/10).toFixed(1);
    groups = new Map();
    for (let s=0;s<8;s++) for (const a of [-1,1]) for (const b of [-1,1]) {
      const key = mode === 'parity' ? [s%2,a,b].join()
        : shared ? [a,b].join() : [s,a,b].join();
      const target = ((shared ? 0 : s)+a+b+8)%8;
      let held = s%2===0 && a!==b;
      if (held && extra>0) { extra--; held=false; }
      if (!groups.has(key)) groups.set(key,{z:Array(8).fill(0), target, count:[0,0]});
      groups.get(key).count[Number(held)]++;
    }
    trace = [];
    step = 0;
    measure();
    render();
  }
  el('step').onclick = () => {
    const lr = +el('rate').value/10;
    for (let i=0;i<10;i++) {
      for (const g of groups.values()) {
        if (!g.count[0]) continue;
        // Optimize the mean loss per represented key, one update per key.
        g.z = probability(g).map((p,j) => g.z[j]+lr*(Number(j===g.target)-p));
      }
      step++;
      measure();
    }
    render();
  };
  el('reset').onclick = reset;
  for (const name of ['rule','rate','extra']) el(name).oninput = reset;
  function budget() {
    const [d,l,k,m] = el('size').value.split(' ').map(Number);
    const n = 49152*d+l*(2*d*d+2*d*k+3*d*m+2*d)+d, b = +el('streams').value;
    const mib = x => (x/1048576).toFixed(3)+' MiB';
    el('cost').textContent = n.toLocaleString('en-US')+' parameters · BF16 '+mib(2*n)+
      ' · Training '+mib(16*n)+' · KV for '+b+(b===1?' stream ':' streams ')+mib(4*b*Number(el('length').value)*l*k);
  }
  el('size').onchange = el('length').onchange = el('streams').oninput = budget;
  function collection() {
    const selector=el('chapter'), previous=selector.value, seed=+el('seed').value;
    selector.replaceChildren();
    for (const row of seed ? data.runs[seed] : data.studies) {
      selector.add(new Option(row.chapter+' · '+(row.study || row.experiment),row.chapter));
    }
    if (seed) selector.add(new Option('97 · Sparse and masked variants','variants'));
    if (previous && (seed || previous!=='variants')) selector.value=previous;
    show();
  }
  function show() {
    const k=el('chapter').value, s=+el('seed').value;
    const row=k==='variants' ? data.runs.variants.find(r=>r.seed===s)
      : (s ? data.runs[s] : data.studies).find(r=>r.chapter===+k);
    el('result').textContent=JSON.stringify(row,null,2);
  }
  el('chapter').onchange = show;
  el('seed').onchange = collection;
  el('download').onclick = () => {
    const bytes = Uint8Array.from(atob(data.archive), c => c.charCodeAt(0));
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([bytes],{type:'application/zip'}));
    link.download = 'ModelStudies.zip';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href), 10000);
  };
  let query = [0,0,0];
  function attend(train=false) {
    const temperature = +el('temp').value/10, y = el('target').selectedIndex;
    const scores = () => probability({z:query.map(q=>q/temperature)});
    if (train) query = scores().map((p,i)=>query[i]-.6*(p-Number(i===y))/temperature);
    const weights = scores();
    el('weights').replaceChildren(...weights.map((w,i)=>{
      const label = document.createElement('label'), bar = document.createElement('progress');
      bar.max = 1;
      bar.value = w;
      label.append(['First ','Middle ','Last '][i],bar,' '+(100*w).toFixed(1)+'%');
      return label;
    }));
    el('loss').textContent = 'Temperature '+temperature.toFixed(1)+' · Loss '+
      (-Math.log(weights[y])).toFixed(3)+' nats · Query gradient norm '+
      (Math.hypot(...weights.map((p,i)=>p-Number(i===y)))/temperature).toFixed(3);
  }
  el('attend').onclick=()=>attend(true);
  el('clear').onclick=()=>{query=[0,0,0];attend();};
  el('target').onchange=el('temp').oninput=()=>attend();
  attend(); reset(); budget(); collection();
})();
