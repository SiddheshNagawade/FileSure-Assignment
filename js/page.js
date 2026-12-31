// The page. It reads the box, asks Checker about each number, and draws the answers.
(function () {
  const $ = id => document.getElementById(id);
  const input = $('input');
  const PAGE_SIZE = 50; // Rows drawn at a time, so long lists stay smooth.
  const WORDS = { all: 'All', ok: 'Valid', odd: 'Unusual', bad: 'Not valid' };
  const COLOURS = { ok: '#15803D', odd: '#E07000', bad: '#B3261E' };
  const ICONS = {
    all: '',
    ok: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="#15803D"/><path d="M4.6 8.3l2.3 2.3 4.5-4.9" stroke="#fff" stroke-width="1.7" fill="none"/></svg>',
    odd: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .8l7.6 14H.4z" fill="#E07000"/><path d="M8 5.6v4.2M8 11.4v1.5" stroke="#fff" stroke-width="1.6"/></svg>',
    bad: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.7 0h6.6L16 4.7v6.6L11.3 16H4.7L0 11.3V4.7z" fill="#B3261E"/><path d="M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6" stroke="#fff" stroke-width="1.7"/></svg>',
  };
  const EXAMPLE = ['L17110MH1973PLC019786', 'U72200TG2O14PTC093412', 'U72900KA1995OPC018250', 'ade 0199',
    'L74899DL1993GOI054155', 'L17110MH1973PLC01978', 'U63120WR2026PTC295499'].join('\n');

  // Everything the page remembers.
  let results = [];
  let counts = [];          // The four numbers at the top, with their old and new values.
  let filter = 'all';
  let shown = PAGE_SIZE;
  let open = new Set();     // Rows that are open.
  let kept = new Set();     // Rows just fixed. They stay in view even if the filter no longer fits.
  const fixed = new Map();  // Row to { from, to, change }, so a fix can be undone.

  // Pasted text goes into the page, so it must never be treated as code.
  const safe = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const short = s => (s.length > 80 ? s.slice(0, 80) + '…' : s);
  const number = n => n.toLocaleString('en-IN');

  // ---------- Checking ----------

  // `show` says how the results arrive: 'all' unfolds the whole list, 'new' only the
  // rows that were not there before, and nothing means no movement.
  function run(show) {
    const before = results.length;
    const seen = new Map();
    results = Checker.findNumbers(input.value).map((place, i) => {
      const r = { ...Checker.check(place.raw), ...place, i };
      if (r.status !== 'bad') {
        if (seen.has(r.number)) r.repeatOf = seen.get(r.number);
        else seen.set(r.number, r.line);
      }
      return r;
    });
    if (results.length === 1 && before !== 1) open.add(0); // One number gets its full answer at once.
    if (!before) {
      // Open one row so people see that rows open. A problem is the most useful one.
      const first = results.find(r => r.status === 'bad') || results[0];
      open = new Set(first ? [first.i] : []);
      filter = 'all';
      shown = PAGE_SIZE;
    }
    if (filter !== 'all' && !results.some(visible)) filter = 'all';
    draw();
    if (show === 'all') arrive(rowEls());
    else if (show === 'new') arrive(rowEls().filter(el => +el.dataset.row >= before));
  }

  // Very long lists take a moment. Say so, let the screen update, then start.
  function start(show, then) {
    if (input.value.length < 400000) { run(show); if (then) then(); return; }
    $('found').textContent = 'Checking your list…';
    $('status').textContent = 'Checking your list';
    setTimeout(() => { run(show); if (then) then(); }, 30);
  }

  const rowEls = () => [...$('list').children];

  function arrive(rows) {
    if (!rows.length) return;
    Motion.rows(rows);
    if (rows.length === rowEls().length) {
      counts.forEach(c => { c.from = 0; });
      Motion.growBar($('bar'));
    }
    Motion.countUp(counts, number, Motion.listTime(rows.length));
  }

  const visible = r => filter === 'all' || r.status === filter || kept.has(r.i);

  // ---------- Drawing ----------

  function draw() {
    const any = results.length > 0;
    $('empty').hidden = any;
    $('results').hidden = !any;
    $('example').hidden = !!input.value;
    $('clear').hidden = !input.value;
    $('found').className = '';
    $('found').textContent = any ? `${number(results.length)} number${results.length === 1 ? '' : 's'}` : 'One number per line';
    if (!any) { counts = []; $('list').innerHTML = ''; $('status').textContent = ''; return; }

    const total = { all: results.length, ok: 0, odd: 0, bad: 0 };
    results.forEach(r => total[r.status]++);
    const old = Object.fromEntries(counts.map(c => [c.key, c.to]));
    $('summary').hidden = results.length === 1;
    $('filters').innerHTML = Object.keys(WORDS).map(k =>
      `<button data-filter="${k}" aria-pressed="${k === filter}"${total[k] ? '' : ' disabled'}><strong>${number(total[k])}</strong><span>${WORDS[k]}</span>${ICONS[k]}</button>`).join('');
    counts = Object.keys(WORDS).map(k => ({ key: k, el: $('filters').querySelector(`[data-filter="${k}"] strong`), from: old[k] || 0, to: total[k] }));
    // On a phone the icon moves next to its word.
    if (phone.matches) $('filters').querySelectorAll('svg').forEach(s => s.previousSibling.prepend(s));
    $('bar').innerHTML = Object.keys(COLOURS).filter(k => total[k]).map(k => `<i style="flex:${total[k]};background:${COLOURS[k]}"></i>`).join('');
    $('status').textContent = `${total.all} checked. ${total.ok} valid, ${total.odd} unusual, ${total.bad} not valid.`;
    drawList();
  }

  function drawList() {
    const list = results.filter(visible);
    $('list').innerHTML = list.slice(0, shown).map(rowHtml).join('');
    const left = list.length - shown;
    $('more').hidden = left <= 0;
    $('more').textContent = `Show more (${number(left)} left)`;
    labelAll();
  }

  function labelAll() {
    $('all').textContent = results.filter(visible).slice(0, shown).every(r => open.has(r.i)) ? 'Close all' : 'Open all';
  }

  // Draws one row again and leaves the others alone.
  function redrawRow(r) {
    const old = document.querySelector(`[data-row="${r.i}"]`);
    if (!old) return null;
    const hadFocus = old.contains(document.activeElement);
    old.outerHTML = rowHtml(r);
    if (hadFocus) focusRow(r.i, '.head');
    return document.querySelector(`[data-row="${r.i}"]`);
  }

  function rowHtml(r) {
    const isOpen = open.has(r.i);
    const quick = !isOpen && r.fixes.length === 1;
    return `<article class="row ${r.status}${isOpen ? ' open' : ''}${quick ? ' hasfix' : ''}" data-row="${r.i}">
      <button class="head" aria-expanded="${isOpen}">${ICONS[r.status]}<span class="no mono"><span class="sr">${WORDS[r.status]}: </span>${marked(r)}</span>${sayHtml(r)}<span class="chev"></span></button>
      ${quick ? `<button class="btn alt quick" data-fix="0" aria-label="Fix ${safe(r.number)}">Fix it</button>` : ''}
      ${isOpen ? detailsHtml(r) : ''}</article>`;
  }

  // The number, with every wrong character marked.
  function marked(r) {
    const marks = new Set(r.problems.flatMap(p => p.marks));
    if (!marks.size) return safe(short(r.parts.length ? r.number : r.raw));
    return [...r.text].slice(0, 80).map((c, i) => (marks.has(i) ? `<mark>${safe(c)}</mark>` : safe(c))).join('').replace(/<\/mark><mark>/g, '');
  }

  function sayHtml(r) {
    const c = r.company || {};
    let title = 'Not recognised';
    if (r.kind === 'llpin') title = 'Limited liability partnership (LLP)';
    if (r.kind === 'other-id') title = 'A different kind of number';
    if (r.kind === 'cin') title = (c.type || 'Company') + (c.state ? ` in ${c.state}` : '');

    // A row shows one short reason. "The year has 3 digits" says more than "20 characters".
    let concerns = [...r.problems, ...r.warnings];
    if (concerns.length > 1) concerns = concerns.filter(p => p.part !== 'length');
    let line = concerns.length ? concerns[0].text : '';
    if (concerns.length > 1) line += ` And ${concerns.length - 1} more.`;
    let slim = line;
    if (!line) {
      line = r.kind === 'llpin' ? 'State, year and listing are not part of an LLPIN' : `${c.listing}, started in ${c.year}`;
      slim = r.kind === 'llpin' ? 'Limited liability partnership' : `${c.listing} ${c.type.toLowerCase().replace(/(limited|government) company$/, '$1')}, ${c.state}, ${c.year}`;
    }
    const tag = fixNote(r) ? '<span class="tag">Fixed</span>' : r.repeatOf ? `<span class="tag">Same as line ${r.repeatOf}</span>` : '';
    return `<span class="say"><span class="wide"><b>${safe(title)}${tag}</b><small>${safe(line)}</small></span><small class="slim">${safe(slim)} ${tag}</small></span>`;
  }

  function detailsHtml(r) {
    const parts = !r.parts.length ? '' : `<div class="parts${r.kind === 'llpin' ? ' two' : ''}">${r.parts.map((p, j) => {
      const marks = r.problems.flatMap(x => x.marks);
      const some = [...p.text].some((_, k) => !marks.includes(p.at + k));
      const text = !p.text ? '?' : [...p.text].map((c, k) => (p.bad && some && marks.includes(p.at + k) ? `<mark>${safe(c)}</mark>` : safe(c))).join('');
      return `<div class="part k${r.kind === 'llpin' ? [2, 1][j] : j}${p.bad ? ' x' : ''}"><span class="chip mono">${text}</span><div><small>${p.label}</small><b>${safe(p.meaning.replace(/ limited company$/, ' limited'))}</b></div></div>`;
    }).join('')}</div>`;
    return `<div class="in">${parts}${notesHtml(r)}${howHtml(r)}</div>`;
  }

  const note = (kind, lines, buttons = '') =>
    `<div class="note n-${kind}"><div>${lines.map(l => `<p>${l}</p>`).join('')}</div>${buttons && `<div class="do">${buttons}</div>`}</div>`;

  function notesHtml(r) {
    let html = '';
    const done = fixNote(r);
    if (done) {
      html += note('ok', [`<b>Fixed.</b> ${safe(done.change)} Check it against the original document.`], '<button class="btn alt" data-undo>Undo</button>');
    }
    // With one problem, the row already says it. With more, list them all here.
    if (r.problems.length > 1) html += note('bad', r.problems.map(p => safe(p.text)));
    r.fixes.forEach((f, k) => {
      html += note('bad', [`${r.fixes.length > 1 ? 'It could be' : 'Did you mean'} <b class="mono">${safe(f.number)}</b>${r.fixes.length > 1 ? '.' : '?'}`, `${r.problems[0].part === 'length' ? safe(f.change) + ' ' : ''}Check the original document first.`],
        `<button class="btn" data-fix="${k}">Yes, fix it</button><button class="btn alt" data-copy="${safe(f.number)}">Copy</button>`);
    });
    if (r.warnings.length) html += note('odd', ['The format is correct, but something is unusual.', ...r.warnings.map(w => safe(`${w.text} ${w.more}`))]);
    const info = [...r.info];
    if (r.kind === 'llpin' && r.status !== 'bad') info.push('An LLPIN only identifies the LLP. State, year and listing are not part of it.');
    if (r.extra) info.push(`Also on this line, not checked: ${short(r.extra)}`);
    if (info.length) html += note('info', info.map(safe));
    return html;
  }

  function howHtml(r) {
    const steps = [[true, `Read from line ${r.line}: ${short(r.raw)}`]];
    if (r.cleaned.length) steps.push([true, `Cleaned: ${r.cleaned.join(', ')}`]);
    if (r.kind === 'cin') steps.push([r.text.length === 21, `Length: ${r.text.length} of 21 characters`]);
    r.parts.forEach(p => steps.push([!p.bad, `${p.label}: ${p.text || 'missing'}${p.bad ? `, ${p.meaning.toLowerCase().replace('l or u', 'L or U')}` : p.meaning !== p.text && p.label !== 'Industry code' ? `, ${p.meaning}` : ''}`]));
    if (!r.parts.length) steps.push([false, 'Compared with the shape of a CIN and an LLPIN: no match']);
    return `<details class="how"><summary>How we checked this</summary><ul>${steps.map(([ok, t]) => `<li>${ICONS[ok ? 'ok' : 'bad']}<span>${safe(t)}</span></li>`).join('')}</ul></details>`;
  }

  // ---------- Fixing ----------

  const fixNote = r => { const f = fixed.get(r.i); return f && f.to === r.raw ? f : null; };

  // Changes one number in the box, then checks everything again.
  function replace(r, text) {
    input.setRangeText(text, r.start, r.end, 'preserve');
    kept.add(r.i);
    open.add(r.i);
    run();
    Motion.countUp(counts, number, 400);
    Motion.pop(document.querySelector(`[data-row="${r.i}"] .head > svg`));
  }

  function focusRow(i, what) {
    const el = document.querySelector(`[data-row="${i}"] ${what}`);
    if (el) el.focus({ preventScroll: true });
  }

  // ---------- Clicks and typing ----------

  $('list').addEventListener('click', async e => {
    const button = e.target.closest('button');
    if (!button) return;
    const r = results[button.closest('.row').dataset.row];
    if (button.classList.contains('head')) {
      const row = button.closest('.row');
      if (open.has(r.i)) {
        open.delete(r.i);
        button.setAttribute('aria-expanded', 'false');
        Motion.closeRow(row, () => { if (!open.has(r.i) && results[r.i] === r) redrawRow(r); });
      } else {
        open.add(r.i);
        Motion.openRow(redrawRow(r));
      }
      labelAll();
    } else if (button.dataset.fix) {
      if (input.value.slice(r.start, r.end) !== r.raw) { run(); return; } // The box changed a moment ago.
      const f = r.fixes[button.dataset.fix];
      fixed.set(r.i, { from: r.raw, to: f.number, change: f.change });
      replace(r, f.number);
      $('status').textContent = `Fixed. The number is now ${f.number}.`;
      focusRow(r.i, '[data-undo]');
    } else if ('undo' in button.dataset) {
      if (input.value.slice(r.start, r.end) !== r.raw) { run(); return; }
      const { from } = fixed.get(r.i);
      fixed.delete(r.i);
      replace(r, from);
      $('status').textContent = 'Undone.';
      focusRow(r.i, '[data-fix]');
    } else if (button.dataset.copy) {
      let ok = true;
      try { await navigator.clipboard.writeText(button.dataset.copy); } catch { ok = false; }
      button.textContent = ok ? 'Copied' : 'Could not copy';
      setTimeout(() => { button.textContent = 'Copy'; }, 1600);
    }
  });

  $('filters').addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    filter = button.dataset.filter;
    kept.clear();
    shown = PAGE_SIZE;
    draw();
    Motion.rows(rowEls());
    $('filters').querySelector(`[data-filter="${filter}"]`).focus({ preventScroll: true });
  });

  $('all').addEventListener('click', () => {
    const list = results.filter(visible).slice(0, shown);
    const close = list.every(r => open.has(r.i));
    list.forEach(r => (close ? open.delete(r.i) : open.add(r.i)));
    drawList();
    if (!close) rowEls().slice(0, 12).forEach(Motion.openRow);
  });

  // Adds rows without redrawing the ones already there.
  function showMore() {
    const next = results.filter(visible).slice(shown, shown + PAGE_SIZE);
    shown += PAGE_SIZE;
    $('list').insertAdjacentHTML('beforeend', next.map(rowHtml).join(''));
    Motion.rows(rowEls().slice(-next.length));
    const left = results.filter(visible).length - shown;
    $('more').hidden = left <= 0;
    $('more').textContent = `Show more (${number(left)} left)`;
  }
  $('more').addEventListener('click', showMore);

  // Waits for a short pause in typing before checking.
  let timer;
  let pasted = false;
  input.addEventListener('paste', () => { pasted = true; });
  input.addEventListener('input', () => {
    clearTimeout(timer);
    kept.clear();
    const show = pasted ? 'all' : 'new';
    timer = setTimeout(() => start(show), pasted ? 30 : 200);
    pasted = false;
  });

  $('form').addEventListener('submit', e => {
    e.preventDefault();
    clearTimeout(timer);
    start('all', () => {
      if (results.length) { $('results').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      $('found').textContent = 'Paste at least one number first';
      $('found').className = 'ask';
      $('status').textContent = 'Paste at least one number first';
      input.focus();
    });
  });

  function setText(text) {
    input.value = text;
    results = [];
    fixed.clear();
    kept.clear();
    run('all');
  }
  $('example').addEventListener('click', () => setText(EXAMPLE));
  $('clear').addEventListener('click', () => { setText(''); input.focus(); });

  const phone = matchMedia('(max-width:640px)');
  phone.addEventListener('change', () => results.length && draw());

  if (input.value) run(); // Some browsers keep the text after a refresh.
})();
