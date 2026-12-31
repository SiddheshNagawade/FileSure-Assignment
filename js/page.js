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
  let book = null;          // The uploaded file: { name, sheets, sheet, columns, use }.
  let places = null;        // Where each line came from in the file: { row, column }.
  let edited = false;       // The box was changed after the file was read.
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
        else seen.set(r.number, placeOf(r));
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
    if (show === 'all' || show === 'file') arrive(rowEls(), show === 'file' ? 350 : 0);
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

  const COUNT_TIME = 750; // How long the counts take to climb.

  // A whole new list arrives in order: first the counts and the bar, then the rows.
  function arrive(rows, wait = 0) {
    if (!rows.length) return;
    if (rows.length < rowEls().length) { // Only a few new rows, while typing.
      Motion.rows(rows);
      Motion.countUp(counts, number, 400);
      return;
    }
    counts.forEach(c => { c.from = 0; });
    Motion.countUp(counts, number, COUNT_TIME, wait);
    Motion.growBar($('bar'), COUNT_TIME, wait);
    // The rows start just as the counts settle, so the two parts feel like one movement.
    const next = results.length > 1 ? wait + COUNT_TIME - 140 : wait;
    document.querySelectorAll('.after').forEach(el => Motion.appear(el, next));
    Motion.rows(rows, next);
  }

  function placeOf(r) {
    const p = places && places[r.line - 1];
    return !p ? `line ${r.line}` : book && book.use.length > 1 ? `cell ${p.column}${p.row}` : `row ${p.row}`;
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
    $('save-title').textContent = filter === 'all' ? `Save ${list.length === 1 ? 'this result' : `all ${number(list.length)} results`}` : `Save these ${number(list.length)} (${WORDS[filter].toLowerCase()})`;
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
    const tag = fixNote(r) ? '<span class="tag">Fixed</span>' : r.repeatOf ? `<span class="tag">Same as ${safe(r.repeatOf)}</span>` : '';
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
    const steps = [[true, `Read from ${placeOf(r)}: ${short(r.raw)}`]];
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
  input.addEventListener('paste', () => {
    pasted = true;
    if (input.selectionEnd - input.selectionStart === input.value.length) closeFile(); // A new list replaces the file.
  });
  input.addEventListener('input', () => {
    clearTimeout(timer);
    edited = true;
    if (places && input.value.split('\n').length !== places.length) places = null; // Lines moved, so row numbers no longer fit.
    if (!input.value) closeFile();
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

  function setText(text, show = 'all') {
    clearTimeout(timer);
    input.value = text;
    edited = false;
    results = [];
    fixed.clear();
    kept.clear();
    if (show === 'file') run(show); // The file card already says that work is going on.
    else start(show);
  }
  $('example').addEventListener('click', () => { closeFile(); setText(EXAMPLE); });
  $('clear').addEventListener('click', () => { closeFile(); setText(''); input.focus(); });

  // ---------- Saving and printing ----------

  // What you see is what you save: a filter also applies to the file.
  function table() {
    const list = results.filter(visible);
    const rows = list.map(r => Exports.row(r, placeOf(r), fixNote(r)));
    return [rows, Exports.summary(rows, book && book.name, filter === 'all' ? '' : WORDS[filter].toLowerCase())];
  }

  document.querySelector('.save').addEventListener('click', async e => {
    const button = e.target.closest('[data-save]');
    if (!button || button.disabled) return;
    const kind = button.dataset.save;
    const label = button.textContent;
    const finish = text => {
      button.textContent = text;
      $('status').textContent = text;
      setTimeout(() => { button.textContent = label; }, 1600);
    };
    if (kind === 'print') { print(); return; }
    button.disabled = true;
    button.textContent = 'Wait…';
    await nextFrame();
    try {
      const [rows, head] = table();
      if (kind === 'pdf' && rows.length > Exports.PDF_MAX &&
        !confirm(`A PDF holds the first ${number(Exports.PDF_MAX)} of your ${number(rows.length)} results. Excel holds all of them. Make the PDF anyway?`)) { finish(label); return; }
      if (kind === 'copy') await navigator.clipboard.writeText(Exports.text(rows));
      if (kind === 'excel') Exports.download(await Exports.excel(rows, head), Exports.fileName('xlsx'));
      if (kind === 'csv') Exports.download(Exports.csv(rows), Exports.fileName('csv'));
      if (kind === 'pdf') Exports.download(await Exports.pdf(rows, head), Exports.fileName('pdf'));
      finish(kind === 'copy' ? 'Copied' : 'Saved');
    } catch (error) {
      console.error(error);
      finish('Failed');
    } finally {
      button.disabled = false;
    }
  });

  // Also runs when someone prints from the browser's own menu.
  addEventListener('beforeprint', () => {
    document.body.classList.toggle('has-paper', results.length > 0);
    if (results.length) $('paper').innerHTML = Exports.paper(...table());
  });
  addEventListener('afterprint', () => { $('paper').innerHTML = ''; });

  // ---------- Uploaded files ----------

  const nextFrame = () => new Promise(done => setTimeout(done, 30)); // Lets the screen update.
  let turn = 0; // Goes up with each file, so a slow old file cannot replace a newer one.

  function closeFile() {
    turn++;
    book = places = null;
    $('file').hidden = true;
    $('picker').value = '';
  }

  function fileCard(kind, title, body) {
    $('file').className = `file f-${kind}`;
    $('file').innerHTML = `<div class="f-top"><b>${safe(short(title))}</b><button class="link" data-close>${kind === 'busy' ? 'Cancel' : 'Remove'}</button></div>${body}`;
    $('file').hidden = false;
  }

  async function openFile(file) {
    if (input.value && (edited || fixed.size) && !confirm('This file will replace the list in the box. Continue?')) { $('picker').value = ''; return; }
    closeFile();
    const mine = turn;
    // Small files are ready at once. For larger ones, say what is happening.
    const say = async text => {
      if (file.size < 200000) return;
      fileCard('busy', file.name, `<p>${text}</p><i class="busy-bar"></i>`);
      $('status').textContent = text;
      await nextFrame();
    };
    try {
      await say('Opening the file…');
      const got = await Files.read(file);
      if (mine !== turn) return;
      if (got.text != null) {
        book = { name: file.name, use: [] };
        setText(got.text.replace(/\r\n?/g, '\n').trim(), 'file');
        fileCard('done', file.name, ticks([`Read ${lineCount(input.value)}`, `Checked ${amount(results.length)}`]));
      } else {
        const sheets = got.sheets.filter(s => s.rows.some(r => r.some(Boolean)));
        if (!sheets.length) throw new Files.FileProblem('This file has no text in it.');
        await say('Looking for the CIN column…');
        if (mine !== turn) return;
        sheets.forEach(s => Object.assign(s, Files.findColumns(s.rows)));
        const hits = s => s.columns.filter(c => s.use.includes(c.index)).reduce((n, c) => n + c.cin + c.llpin, 0);
        const best = sheets.reduce((a, b) => (hits(b) > hits(a) ? b : a));
        book = { name: file.name, sheets, sheet: sheets.indexOf(best), use: best.use };
        await say('Checking the numbers…');
        if (mine !== turn) return;
        useColumns();
      }
      Motion.fileCard($('file'));
      $('file').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) {
      if (mine !== turn) return;
      if (!(e instanceof Files.FileProblem)) console.error(e);
      const text = e instanceof Files.FileProblem ? e.message : 'Something went wrong while reading this file. Please try another file.';
      fileCard('bad', file.name, `<p>${safe(text)}</p>`);
      $('status').textContent = text;
      $('file').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  const amount = n => `${number(n)} number${n === 1 ? '' : 's'}`;
  const lineCount = text => { const n = text.split('\n').length; return `${number(n)} line${n === 1 ? '' : 's'}`; };
  const ticks = list => `<ul class="ticks">${list.map(t => `<li>${ICONS.ok}${safe(t)}</li>`).join('')}</ul>`;

  // Puts the chosen columns into the box and checks them.
  function useColumns(keepOpen) {
    const sheet = book.sheets[book.sheet];
    const chosen = sheet.columns.filter(c => book.use.includes(c.index));
    const name = c => `column ${c.letter}${c.heading ? `, “${short(c.heading).slice(0, 30)}”` : ''}`;
    let body;
    if (chosen.length) {
      const got = Files.take(sheet.rows, chosen);
      places = got.places;
      setText(got.text, 'file');
      body = ticks([`Read ${number(sheet.rows.length)} rows`, `Using column${chosen.length > 1 ? 's' : ''} ${chosen.map(c => c.letter + (c.heading ? ` (${short(c.heading).slice(0, 30)})` : '')).join(' and ')}`, `Checked ${amount(results.length)}`]);
      const skipped = [];
      if (got.headings === 1) skipped.push('Row 1 was read as the heading.');
      if (got.headings > 1) skipped.push(`Rows 1 to ${number(got.headings)} were read as headings.`);
      if (got.empty) skipped.push(`${number(got.empty)} row${got.empty === 1 ? '' : 's'} without a number ${got.empty === 1 ? 'was' : 'were'} skipped.`);
      if (got.left) skipped.push(`Only the first ${number(got.places.length)} numbers were read. ${number(got.left)} were left out.`);
      if (skipped.length) body += `<p>${skipped.join(' ')}</p>`;
    } else {
      body = '<p>We found no CINs or LLPINs in this file. Choose the column to check.</p>';
    }

    // Columns that hold numbers get a button. The rest are in a list.
    const likely = sheet.columns.filter(c => c.cin + c.llpin || book.use.includes(c.index));
    const others = sheet.columns.filter(c => !likely.includes(c));
    let choose = '';
    if (book.sheets.length > 1) {
      choose += `<label>Sheet <select data-sheet>${book.sheets.map((s, i) => `<option value="${i}"${i === book.sheet ? ' selected' : ''}>${safe(short(s.name))}</option>`).join('')}</select></label>`;
    }
    if (likely.length > 1) choose += likely.map(c => `<button class="pick" data-column="${c.index}" aria-pressed="${book.use.includes(c.index)}">${safe(name(c)).replace('column', 'Column')}</button>`).join('');
    if (others.length) choose += `<select data-other aria-label="Use another column"><option value="">${chosen.length ? 'Another column' : 'Choose a column'}</option>${others.map(c => `<option value="${c.index}">${safe(name(c)).replace('column', 'Column')}</option>`).join('')}</select>`;
    fileCard(chosen.length ? 'done' : 'odd', book.name, body + (choose && `<details class="how"${keepOpen || !chosen.length ? ' open' : ''}><summary>Change ${book.sheets.length > 1 ? 'sheet or ' : ''}column</summary><div class="choose">${choose}</div></details>`));
  }

  // Reading the file again would lose fixes made since, so ask first.
  const mayReload = () => !(edited || fixed.size) || confirm('This reads the file again. Your fixes and edits in the box will be lost. Continue?');

  $('file').addEventListener('click', e => {
    if (e.target.closest('[data-close]')) {
      if ($('file').classList.contains('f-done')) setText('');
      closeFile();
      input.focus();
      return;
    }
    const pick = e.target.closest('[data-column]');
    if (!pick || !mayReload()) return;
    const c = +pick.dataset.column;
    const use = book.use.includes(c) ? book.use.filter(x => x !== c) : [...book.use, c];
    if (!use.length) return; // At least one column stays on.
    book.use = use;
    useColumns(true);
    $('file').querySelector(`[data-column="${c}"]`).focus({ preventScroll: true });
  });
  $('file').addEventListener('change', e => {
    const { sheet, other } = e.target.dataset;
    if (sheet === undefined && other === undefined) return;
    if (!mayReload()) { useCard(e.target, sheet !== undefined); return; }
    if (sheet !== undefined) { book.sheet = +e.target.value; book.use = book.sheets[book.sheet].use; }
    else if (e.target.value) book.use = [+e.target.value];
    useColumns(true);
  });
  const useCard = (select, isSheet) => { select.value = isSheet ? book.sheet : ''; };

  $('upload').addEventListener('click', () => $('picker').click());
  $('picker').addEventListener('change', () => { const f = $('picker').files[0]; if (f) openFile(f); });

  // Dropping a file anywhere on the page works too.
  const hasFile = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  addEventListener('dragover', e => { if (hasFile(e)) { e.preventDefault(); $('form').classList.add('dropping'); } });
  addEventListener('dragleave', e => { if (!e.relatedTarget) $('form').classList.remove('dropping'); });
  addEventListener('drop', e => {
    if (!hasFile(e)) return;
    e.preventDefault();
    $('form').classList.remove('dropping');
    if (e.dataTransfer.files[0]) openFile(e.dataTransfer.files[0]);
  });

  const phone = matchMedia('(max-width:640px)');
  phone.addEventListener('change', () => results.length && draw());

  if (input.value) run(); // Some browsers keep the text after a refresh.
})();
