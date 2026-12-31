/* Progressive enhancement: reading and chapter navigation work without JavaScript. */
(() => {
  document.querySelectorAll('.activity-kind').forEach(label => { label.hidden = false; });
  // Keep a readable scale for dense diagrams, with an overview on narrow screens.
  const visualObserver = new ResizeObserver(entries => {
    for (const {target} of entries) {
      const tools = target.nextElementSibling;
      if (target.matches('.figure-scroll')) {
        const toggle = tools.querySelector('button');
        const fits = target.clientWidth - 2 * parseFloat(getComputedStyle(target).paddingLeft) >= 680;
        toggle.hidden = fits;
        if (fits) target.classList.add('overview');
        toggle.textContent = target.classList.contains('overview') ? 'Enlarge labels' : 'Fit diagram';
      } else {
        tools.hidden = target.scrollWidth <= target.clientWidth + 1;
      }
    }
  });
  document.querySelectorAll('.figure-scroll,.table-scroll,.equation-expression').forEach(region => {
    const tool = document.createElement('div');
    if (region.matches('.figure-scroll')) {
      region.classList.add('overview');
      const link = region.nextElementSibling;
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.hidden = true;
      toggle.onclick = () => {
        const fit = region.classList.toggle('overview');
        region.scrollLeft = 0;
        toggle.textContent = fit ? 'Enlarge labels' : 'Fit diagram';
      };
      tool.className = 'visual-tools';
      tool.append(toggle, link);
    } else {
      tool.className = 'scroll-tip';
      tool.hidden = true;
      tool.textContent = region.matches('.table-scroll') ? 'Scroll sideways for more columns ↔' : 'Scroll sideways for the full equation ↔';
    }
    region.after(tool);
    visualObserver.observe(region);
  });
  const filters = document.querySelector('.filters');
  if (filters) {
    filters.hidden = false;
    const parts = document.querySelectorAll('.part-row');
    const buttons = filters.querySelectorAll('button');
    const expanded = new Set();
    let filtering = false;
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(!button.dataset.kind));
      button.addEventListener('click', () => {
        const kind = button.dataset.kind;
        if (!filtering && !kind) return;
        for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
        let total = 0;
        for (const part of parts) {
          if (!filtering && part.open) expanded.add(part);
          let count = 0;
          for (const item of part.querySelectorAll('li')) {
            item.hidden = !!kind && item.querySelector('.activity-kind').textContent !== kind;
            if (!item.hidden) count++;
          }
          part.hidden = count === 0;
          part.open = kind ? count > 0 : expanded.has(part);
          total += count;
        }
        filtering = Boolean(kind);
        if (!filtering) expanded.clear();
        filters.querySelector('[role=status]').textContent = kind ? total + ' chapters' : '';
      });
    }
  }
  const menu = document.querySelector('.menu-toggle');
  const closeMenu = () => {
    document.body.classList.remove('nav-open');
    menu.setAttribute('aria-expanded', 'false');
  };
  menu.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    menu.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });
  document.querySelector('main').addEventListener('click', closeMenu);
  const current = document.querySelector('.sidebar [aria-current="page"]');
  if (current && window.matchMedia('(min-width: 741px)').matches) {
    const sidebar = document.querySelector('.sidebar');
    sidebar.scrollTop = Math.max(0, current.offsetTop - sidebar.clientHeight / 2);
  }
  document.querySelectorAll('pre > code').forEach(code => {
    const toolbar = document.createElement('div');
    toolbar.className = 'code-tools';
    const label = document.createElement('span');
    label.textContent = (code.className.match(/language-(\w+)/)?.[1] || 'code').toUpperCase();
    toolbar.append(label);
    if (navigator.clipboard && window.isSecureContext) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Copy';
      button.setAttribute('aria-label', 'Copy code example');
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(code.textContent);
          button.textContent = 'Copied';
        } catch { button.textContent = 'Select to copy'; }
        window.setTimeout(() => { button.textContent = 'Copy'; }, 1800);
      });
      toolbar.append(button);
    }
    code.parentElement.prepend(toolbar);
  });
  const results = document.getElementById('search-results');
  if (!results) return;
  const status = document.getElementById('search-status');
  const query = (new URLSearchParams(location.search).get('q') || '').trim().slice(0, 200);
  document.getElementById('book-search').value = query;
  if (!query) return;
  const terms = query.toLocaleLowerCase().split(/\s+/u).filter(Boolean);
  status.textContent = 'Searching…';
  try {
    const pages = JSON.parse(document.getElementById('search-index').textContent);
    const phrase = terms.join(' ');
    const matches = pages.map(page => {
      const title = page.title.toLocaleLowerCase();
      const text = page.text.toLocaleLowerCase();
      const all = title + ' ' + text;
      if (!terms.every(term => all.includes(term))) return null;
      const score = terms.reduce((n, term) => n + (title.includes(term) ? 12 : 0), 0)
        + (title.includes(phrase) ? 25 : 0);
      // Keep the chapter result when terms occur in separate sections.
      let best = {...page, score};
      const sections = page.sections || [];
      sections.forEach(({id, title: label, start}, i) => {
        const passage = page.text.slice(start, sections[i + 1]?.start);
        const lower = passage.toLocaleLowerCase();
        if (!terms.every(term => lower.includes(term))) return;
        const heading = label.toLocaleLowerCase();
        const rank = score + 1 + (lower.includes(phrase) ? 8 : 0)
          + (heading.includes(phrase) ? 20 : 0)
          + terms.filter(term => heading.includes(term)).length * 3;
        if (rank > best.score) {
          best = {...page, text: passage, section: label, url: page.url + '#' + id, score: rank};
        }
      });
      return best;
    }).filter(Boolean).sort((a, b) => b.score - a.score);
    status.textContent = matches.length
      ? `${matches.length} matching ${matches.length === 1 ? 'page' : 'pages'} for “${query}”${matches.length > 25 ? ' · showing the first 25' : ''}`
      : `No results for “${query}”. Try a shorter term, such as “KV cache” or “distillation”.`;
    matches.slice(0, 25).forEach(page => {
      const article = document.createElement('article'); article.className = 'search-result';
      const part = document.createElement('p'); part.className = 'result-part'; part.textContent = page.part || 'Reading guide';
      const heading = document.createElement('h2');
      const link = document.createElement('a'); link.href = page.url;
      link.textContent = page.section || page.title;
      if (page.section) part.textContent += ' · ' + page.title;
      heading.append(link);
      const snippet = document.createElement('p');
      const lower = page.text.toLocaleLowerCase();
      const positions = terms.map(term => lower.indexOf(term)).filter(n => n >= 0);
      const exact = lower.indexOf(phrase);
      const hit = exact >= 0 ? exact : (positions.length ? Math.min(...positions) : 0);
      const start = Math.max(0, hit - 80);
      snippet.textContent = (start ? '…' : '') + page.text.slice(start, start + 260).replace(/ ¶/g, ' ·') + (page.text.length > start + 260 ? '…' : '');
      article.append(part, heading, snippet); results.append(article);
    });
  } catch {
    status.textContent = 'Search could not load. Try again, or use the chapter contents to browse the book.';
  }
})();
