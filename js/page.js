// The page. It reads the box, asks Checker about each number, and draws the answers.
(function () {
  const $ = id => document.getElementById(id);
  const input = $('input');
  const PAGE_SIZE = 50; // Rows drawn at a time, so long lists stay smooth.
  const { WORDS, COLOURS, ICONS, safe, short, number } = Rows;
  const EXAMPLE = ['L17110MH1973PLC019786', 'U72200TG2O14PTC093412', 'U72900KA1995OPC018250', 'ade 0199',
    'L74899DL1993GOI054155', 'L17110MH1973PLC01978', 'U63120WR2026PTC295499'].join('\n');

  // Everything the page remembers.
  let results = [];
  let skipped = [];         // Lines without a number, such as headings and "NA".
  let batch = [];           // Rows corrected together with "Fix all", so that can be undone.
  let cleared = '';         // The list before Clear was pressed.
  let counts = [];          // The four numbers at the top, with their old and new values.
  let filter = 'all';
  let shown = PAGE_SIZE;
  let open = new Set();     // Rows that are open.
  let search = '';          // What is typed in the search field.
  let book = null;          // The uploaded file: { name, sheets, sheet }. sheet is -1 when all are used.
  let places = null;        // Where each line came from in the file: { sheet, row, column }.
  let labels = null;        // After a refresh: the place and name of each line, as they were.
  let edited = false;       // The box was changed after the file was read.
  let kept = new Set();     // Rows just fixed. They stay in view even if the filter no longer fits.
  const fixed = new Map();  // Row to { from, to, change }, so a fix can be undone.

  // `show` says how the results arrive: 'all' unfolds the whole list, 'new' only the
  // rows that were not there before, and nothing means no movement.
  function run(show) {
    const before = results.length;
    const all = Checker.checkAll(input.value);
    if (before && all.results.length !== before) batch = [];
    results = all.results;
    results.forEach(r => {
      r.place = placeOf(r);
      r.name = nameOf(r);
      r.fix = fixNote(r);
      if (r.sameAs !== undefined) r.same = results[r.sameAs].place;
      if (r.twinOf !== undefined) r.twin = results[r.twinOf].place;
    });
    skipped = all.skipped.map(s => ({ ...s, place: placeOf(s), name: nameOf(s) }));
    if (results.length === 1 && before !== 1) open.add(0); // One number gets its full answer at once.
    if (!before) {
      // Open one row so people see that rows open. A problem is the most useful one.
      const first = results.find(r => r.status === 'bad') || results[0];
      open = new Set(first ? [first.i] : []);
      filter = 'all';
      shown = PAGE_SIZE;
    }
    if (filter !== 'all' && !results.some(r => inFilter(r))) filter = 'all';
    draw();
    remember();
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
    if (!p) return (labels && labels.places[r.line - 1]) || `line ${r.line}`;
    const at = book.sheets[p.sheet].use.length > 1 ? `cell ${p.column}${p.row}` : `row ${p.row}`;
    return sheetsUsed().length > 1 ? `${at} of ${short(book.sheets[p.sheet].name)}` : at;
  }

  // The company name: from the file's name column, or typed beside the number.
  const COMPANY = /\b(ltd|limited|llp|pvt|corporation|corp|inc|foundation|company)\b\.?$/i;
  function nameOf(r) {
    const p = places && places[r.line - 1];
    if (p && book.sheets[p.sheet].names >= 0) return book.sheets[p.sheet].rows[p.row - 1][book.sheets[p.sheet].names] || '';
    if (labels && labels.names[r.line - 1]) return labels.names[r.line - 1];
    return (r.extra || '').split(', ').find(x => COMPANY.test(x) && x.length <= 80) || '';
  }

  const inFilter = r => filter === 'all' || r.status === filter || kept.has(r.i);
  const visible = r => inFilter(r) && matches(r);

  // Search looks at the name, number, place, state and type.
  const SEARCH_FROM = 20; // A shorter list is quicker to read than to search.
  function matches(r) {
    if (!search) return true;
    if (!r.hay) r.hay = [r.name, r.raw, r.number, r.place, r.company && r.company.state, r.company && r.company.type].join(' ').toLowerCase();
    const text = search.toLowerCase();
    return r.hay.includes(text) || (/\d/.test(text) && r.hay.includes(text.replace(/[\s-]/g, '')));
  }

  // ---------- Drawing ----------

  function showClear() {
    $('clear').textContent = input.value ? 'Clear' : 'Undo clear';
    $('clear').hidden = !input.value && !cleared;
  }

  function draw() {
    const any = results.length > 0;
    $('empty').hidden = any;
    $('results').hidden = !any;
    $('example').hidden = !!input.value;
    $('found').className = '';
    const without = skipped.length ? `, ${number(skipped.length)} line${skipped.length === 1 ? '' : 's'} without` : '';
    $('found').textContent = any ? amount(results.length) + without : skipped.length ? 'No CIN or LLPIN found' : 'One number per line';
    showClear();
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
    $('skipped').innerHTML = Rows.skipped(skipped);
    $('search').hidden = results.length <= SEARCH_FROM;
    if ($('search').hidden) $('search').value = search = '';
    $('results').classList.toggle('long', !$('search').hidden);
    drawFixAll();
    drawList();
  }

  // One button for all numbers that have a single, clear correction.
  const canFix = () => results.filter(r => r.fixes.length === 1 && r.fixes[0].sure);
  function drawFixAll() {
    batch = batch.filter(i => results[i] && results[i].fix);
    const n = canFix().length;
    $('fixall').hidden = n < 2 && !batch.length;
    $('fixall').innerHTML = n > 1
      ? `<p><b>${number(n)} numbers have one clear correction each.</b> Check them against your documents after.</p><button class="btn" data-all="fix">Fix all ${number(n)}</button>`
      : `<p><b>${number(batch.length)} number${batch.length === 1 ? '' : 's'} corrected.</b> Check them against your documents.</p><button class="btn alt" data-all="undo">Undo all</button>`;
    $('fixall').className = `note after ${n > 1 ? 'n-bad' : 'n-ok'}`;
  }

  function drawList() {
    const list = results.filter(visible);
    $('save').hidden = !list.length;
    $('save-title').textContent = search ? `Save ${list.length === 1 ? 'the one' : `these ${number(list.length)}`} found` : filter === 'all' ? `Save ${list.length === 1 ? 'this result' : `all ${number(list.length)} results`}` : `Save these ${number(list.length)} (${WORDS[filter].toLowerCase()})`;
    $('list').innerHTML = list.slice(0, shown).map(r => Rows.html(r, open.has(r.i))).join('') || `<p class="nothing">Nothing found for “${safe(short(search))}”${filter === 'all' ? '' : ` in ${WORDS[filter].toLowerCase()} numbers`}.</p>`;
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
    old.outerHTML = Rows.html(r, open.has(r.i));
    if (hadFocus) focusRow(r.i, '.head');
    return document.querySelector(`[data-row="${r.i}"]`);
  }

  // ---------- Fixing ----------

  const fixNote = r => { const f = fixed.get(r.i); return f && f.to === r.raw ? f : null; };

  // Changes one number in the box, then checks everything again.
  function replace(r, text) {
    const before = results.length;
    input.setRangeText(text, r.start, r.end, 'preserve');
    kept.add(r.i);
    open.add(r.i);
    run();
    if (results.length !== before) { [kept, open, fixed].forEach(x => x.clear()); run(); return; } // Rows moved.
    Motion.countUp(counts, number, 400);
    Motion.pop(document.querySelector(`[data-row="${r.i}"] .head > svg`));
  }

  // Writes many numbers into the box, from the last to the first, so the places stay right.
  function replaceMany(rows, textOf) {
    if (rows.some(r => input.value.slice(r.start, r.end) !== r.raw)) { run(); return; }
    let text = input.value;
    [...rows].reverse().forEach(r => { text = text.slice(0, r.start) + textOf(r) + text.slice(r.end); kept.add(r.i); });
    input.value = text;
    run();
    Motion.countUp(counts, number, 600);
    rows.slice(0, PAGE_SIZE).forEach(r => { const el = document.querySelector(`[data-row="${r.i}"] .head > svg`); if (el) Motion.pop(el); });
  }

  $('fixall').addEventListener('click', e => {
    const button = e.target.closest('[data-all]');
    if (!button) return;
    if (button.dataset.all === 'fix') {
      const rows = canFix();
      rows.forEach(r => fixed.set(r.i, { from: r.raw, to: r.fixes[0].number, change: r.fixes[0].change }));
      batch = [...batch, ...rows.map(r => r.i)];
      replaceMany(rows, r => fixed.get(r.i).to);
      $('status').textContent = `${rows.length} numbers corrected.`;
    } else {
      const rows = batch.map(i => results[i]).sort((a, b) => a.i - b.i);
      const old = new Map(rows.map(r => [r.i, r.fix.from]));
      rows.forEach(r => fixed.delete(r.i));
      batch = [];
      replaceMany(rows, r => old.get(r.i));
      $('status').textContent = 'Undone.';
    }
    const next = $('fixall').querySelector('button');
    if (next) next.focus({ preventScroll: true });
  });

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
    } else if (button.dataset.lookup) {
      const copied = copyNow(button.dataset.lookup); // Before the new tab takes the focus
      window.open('https://www.mca.gov.in/', '_blank', 'noopener');
      button.textContent = copied ? `${button.dataset.lookup} is copied` : 'Opened';
    } else if (button.dataset.copy) {
      const ok = await copy(button.dataset.copy);
      button.textContent = ok ? 'Copied' : 'Could not copy';
      setTimeout(() => { button.textContent = 'Copy'; }, 1600);
    }
  });

  // Some browsers refuse the modern way of copying, so there is an older one behind it.
  function copyNow(text) {
    const area = document.createElement('textarea');
    const had = document.activeElement;
    area.value = text;
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* ok stays false */ }
    area.remove();
    if (had) had.focus({ preventScroll: true });
    return ok;
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch { return copyNow(text); }
  }

  // A number typed again inside its row.
  $('list').addEventListener('submit', e => {
    e.preventDefault();
    const r = results[e.target.closest('.row').dataset.row];
    const to = e.target.querySelector('input').value.trim();
    if (!to || to === r.raw) { e.target.querySelector('input').focus(); return; }
    if (input.value.slice(r.start, r.end) !== r.raw) { run(); return; }
    const old = fixed.get(r.i);
    fixed.set(r.i, { from: old && old.to === r.raw ? old.from : r.raw, to, change: 'You typed it again.' });
    replace(r, to);
    focusRow(r.i, '.head');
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

  let searchTimer;
  $('search').addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      search = $('search').value.trim();
      shown = PAGE_SIZE;
      kept.clear();
      drawList();
      const n = results.filter(visible).length;
      $('status').textContent = search ? `${number(n)} found.` : '';
    }, 120);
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
    $('list').insertAdjacentHTML('beforeend', next.map(r => Rows.html(r, open.has(r.i))).join(''));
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
    // If lines moved, row numbers no longer fit.
    if ((places || labels) && input.value.split('\n').length !== (places || labels.places).length) places = labels = null;
    if (!input.value) closeFile();
    note('');
    kept.clear();
    cleared = '';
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
    note('');
    input.value = text;
    edited = false;
    results = [];
    fixed.clear();
    kept.clear();
    batch = [];
    cleared = '';
    if (show === 'file') run(show); // The file card already says that work is going on.
    else start(show);
  }
  $('example').addEventListener('click', () => { closeFile(); setText(EXAMPLE); });
  $('clear').addEventListener('click', () => {
    const [text, back] = [input.value, cleared];
    if (text) closeFile();
    setText(text ? '' : back);
    cleared = text;
    showClear();
    input.focus();
  });

  // ---------- Saving and printing ----------

  // What you see is what you save: a filter also applies to the file.
  function table() {
    const rows = results.filter(visible).map(Exports.row);
    const only = [filter === 'all' ? '' : WORDS[filter].toLowerCase(), search && `“${search}”`].filter(Boolean).join(', ');
    return [rows, Exports.summary(rows, (book && book.name) || (labels && labels.file), only, skipped)];
  }

  // The visitor's own sheets, with our results beside each row. Only while the file is open.
  const OWN_MAX = 400000; // Cells. A bigger table would make the download very slow.
  function ownSheets(rows) {
    if (!places) return [];
    const list = results.filter(visible);
    const used = sheetsUsed();
    if (used.reduce((n, s) => n + s.rows.length * (s.rows[s.start] || []).length, 0) > OWN_MAX) return [];
    return used.map(s => {
      const found = new Map();
      list.forEach((r, i) => {
        const p = places[r.line - 1];
        if (book.sheets[p.sheet] !== s) return;
        if (!found.has(p.row - 1)) found.set(p.row - 1, []);
        found.get(p.row - 1).push(rows[i]);
      });
      return { name: s.name, rows: Exports.original(s.rows, s.start, found, list.length < results.length) };
    });
  }

  function note(text) {
    $('save-note').textContent = text;
    $('save-note').hidden = !text;
  }

  // Apps such as Instagram and Facebook show pages in a small browser that often blocks downloads.
  const IN_APP = /FBAN|FBAV|Instagram|WhatsApp|LinkedInApp|Snapchat|Line\/|; wv\)/i.test(navigator.userAgent);

  // The list sits after the #. Browsers never send that part to a server.
  const LINK_MAX = 2000; // Longer links break in some chat apps.
  function makeLink() {
    const list = results.filter(visible).map(r => encodeURIComponent(r.parts.length ? r.number : r.raw.slice(0, 60)));
    const link = `${location.href.split('#')[0]}#list=${list.join(',')}`;
    return link.length <= LINK_MAX ? link : '';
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
    note('');
    if (kind === 'print') { print(); return; }
    button.disabled = true;
    button.textContent = 'Wait…';
    await nextFrame();
    try {
      const [rows, head] = table();
      if (kind === 'copy' && !await copy(Exports.text(rows))) {
        finish('Not copied');
        note('Your browser does not allow copying here. Save as Excel or CSV instead.');
        return;
      }
      if (kind === 'link') {
        const link = makeLink();
        const here = location.protocol === 'file:';
        const ok = !here && link && await copy(link);
        finish(ok ? 'Copied' : 'No link');
        note(here ? 'A link works only when this page is opened from the internet.'
          : !link ? 'This list is too long for a link. A link holds about 80 numbers. Send the Excel file instead.'
            : !ok ? 'Your browser does not allow copying here.' : 'Link copied. Anyone who has it can see these numbers. Company names are not in it.');
        return;
      }
      if (kind === 'excel') {
        const own = ownSheets(rows);
        Exports.download(await Exports.excel(rows, head, own), Exports.fileName('.xlsx'));
        if (own.length) note(`The file also holds your own ${own.length === 1 ? 'sheet' : 'sheets'} with the results added at the end of each row.`);
      }
      if (kind === 'csv') Exports.download(Exports.csv(rows), Exports.fileName('.csv'));
      if (kind === 'pdf') {
        // Very long lists become several files, so the browser never has to hold one huge PDF.
        const parts = Math.ceil(rows.length / Exports.PDF_MAX);
        if (parts > 1 && !confirm(`${number(rows.length)} results make ${parts} PDF files. Excel holds all of them in one file. Make the PDFs anyway?`)) { finish(label); return; }
        for (let p = 0; p < parts; p++) {
          const name = parts > 1 ? `Part ${p + 1} of ${parts}` : '';
          if (name) { button.textContent = `${p + 1} of ${parts}…`; await nextFrame(); }
          Exports.download(await Exports.pdf(rows.slice(p * Exports.PDF_MAX, (p + 1) * Exports.PDF_MAX), head, name), Exports.fileName(name ? `-part-${p + 1}.pdf` : '.pdf'));
        }
      }
      finish(kind === 'copy' ? 'Copied' : 'Saved');
      if (IN_APP && kind !== 'copy') note('No file? Downloads are often blocked inside other apps. Open this page in Chrome or Safari, or use Copy.');
    } catch (error) {
      console.error(error);
      finish('Failed');
      note(error instanceof Files.FileProblem ? error.message : 'The file could not be made. Try CSV or Copy instead.');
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
    book = places = labels = null;
    $('file').hidden = true;
    $('picker').value = '';
  }

  function fileCard(kind, title, body) {
    $('file').className = `file f-${kind}`;
    $('file').innerHTML = `<div class="f-top"><b>${safe(short(title))}</b><button class="link" data-close>${kind === 'busy' ? 'Cancel' : 'Remove'}</button></div>${body}`;
    $('file').hidden = false;
  }

  async function openFile(file, count = 1) {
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
        book = { name: file.name };
        if (got.places) labels = { places: got.places, names: [], file: file.name };
        setText(got.text.replace(/\r\n?/g, '\n').trim(), 'file');
        fileCard('done', file.name, got.places
          ? ticks([`Found ${amount(results.length)}`]) + (got.others ? `<p>${plural(got.others, 'paragraph', 'paragraphs')} without a number ${got.others === 1 ? 'was' : 'were'} left out.</p>` : '')
          : ticks([`Read ${lineCount(input.value)}`, `Checked ${amount(results.length)}`]));
      } else {
        const sheets = got.sheets.filter(s => s.rows.some(r => r.some(Boolean)));
        if (!sheets.length) throw new Files.FileProblem('This file has no text in it.');
        await say('Looking for the CIN column…');
        if (mine !== turn) return;
        sheets.forEach(s => {
          Object.assign(s, Files.findColumns(s.rows));
          s.names = Files.nameColumn(s.columns, s.use);
        });
        book = { name: file.name, sheets, sheet: Files.pickSheets(sheets), skipHidden: false };
        await say('Checking the numbers…');
        if (mine !== turn) return;
        useColumns();
      }
      if (count > 1) $('file').insertAdjacentHTML('beforeend', `<p>You dropped ${count} files. Only this one was read. Please add them one at a time.</p>`);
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

  // The sheets being checked: one, or all that have a clear CIN or LLPIN column.
  const sheetsUsed = () => (book.sheet < 0 ? Files.clearSheets(book.sheets) : [book.sheets[book.sheet]]);
  const plural = (n, one, many) => `${number(n)} ${n === 1 ? one : many}`;
  const columnName = c => (c.index < 0 ? 'A onwards, joined' : c.letter + (c.heading ? ` (${short(c.heading).slice(0, 30)})` : ''));
  const chosenIn = s => s.columns.filter(c => s.use.includes(c.index));

  // Puts the chosen columns into the box and checks them.
  function useColumns(keepOpen) {
    const used = sheetsUsed();
    const one = used.length === 1 ? used[0] : null;
    const lines = [];
    const from = [];
    const count = { empty: 0, left: 0, hidden: 0 };
    const crossed = [];
    let noAnswer = 0;
    for (const s of used) {
      const chosen = chosenIn(s);
      s.start = 0;
      if (!chosen.length) continue;
      const got = Files.take(s.rows, chosen, book.skipHidden ? s.hiddenRows : undefined, Files.MAX_NUMBERS - lines.length);
      const at = book.sheets.indexOf(s);
      s.start = got.headings;
      if (got.text) got.text.split('\n').forEach(l => lines.push(l));
      got.places.forEach(p => {
        from.push({ ...p, sheet: at });
        if (s.crossed && s.crossed.has(`${p.row - 1},${p.index}`)) crossed.push(`${p.column}${p.row}`);
      });
      count.empty += got.empty;
      count.left += got.left;
      if (s.hiddenRows) for (const r of s.hiddenRows) if (r >= s.start && r < s.rows.length && chosen.some(c => c.index < 0 || s.rows[r][c.index])) count.hidden++;
      if (s.noAnswer) for (const key of s.noAnswer) if (chosen.some(c => key.endsWith(`,${c.index}`))) noAnswer++;
    }
    const found = lines.length > 0;
    let body;
    if (found) {
      places = from;
      setText(lines.join('\n'), 'file');
      const named = one && one.columns.find(c => c.index >= 0 && c.index === one.names);
      body = ticks([
        ...(one ? [`Read ${plural(one.rows.length, 'row', 'rows')}`] : [`Read ${used.length} sheets: ${used.slice(0, 6).map(s => short(s.name)).join(', ')}${used.length > 6 ? ' and more' : ''}`]),
        ...(one ? [`Using column${chosenIn(one).length > 1 ? 's' : ''} ${chosenIn(one).map(columnName).join(' and ')}`] : []),
        ...(named ? [`Names from column ${columnName(named)}`] : []),
        `Checked ${amount(results.length)}`,
      ]);
      const tell = [];
      if (one && one.start === 1) tell.push('Row 1 was read as the heading.');
      if (one && one.start > 1) tell.push(`Rows 1 to ${number(one.start)} were read as headings.`);
      if (count.empty) tell.push(`${plural(count.empty, 'row without a number was', 'rows without a number were')} skipped.`);
      if (count.left) tell.push(`Only the first ${number(places.length)} numbers were read. ${number(count.left)} were left out.`);
      const away = book.sheets.filter(s => s.hidden && !used.includes(s));
      if (away.length) tell.push(`${plural(away.length, 'hidden sheet was', 'hidden sheets were')} not used: ${away.slice(0, 3).map(s => short(s.name)).join(', ')}.`);
      if (crossed.length) tell.push(`${plural(crossed.length, 'crossed-out number was', 'crossed-out numbers were')} read too: ${crossed.slice(0, 5).join(', ')}${crossed.length > 5 ? ' and more' : ''}.`);
      if (noAnswer) tell.push(`${plural(noAnswer, 'cell has a formula', 'cells have formulas')} without a saved answer. Open the file in Excel, save it, and upload it again.`);
      if (tell.length) body += `<p>${tell.map(safe).join(' ')}</p>`;
      if (count.hidden) {
        body += `<p>${book.skipHidden ? `${plural(count.hidden, 'hidden row was', 'hidden rows were')} left out.` : `${plural(count.hidden, 'hidden row was', 'hidden rows were')} read too.`} <button class="link" data-hidden>${book.skipHidden ? 'Read them too' : 'Leave them out'}</button></p>`;
      }
    } else {
      const s = used[0];
      const pictures = book.sheets.some(x => x.pictures);
      const formulas = book.sheets.some(x => x.noAnswer && x.noAnswer.size);
      body = `<p>We found no CINs or LLPINs in this file. ${pictures ? 'It has pictures, and we cannot read numbers inside a picture. ' : ''}${formulas ? 'It has formulas without a saved answer. Open it in Excel, save it, and upload it again. ' : ''}${s.columns.length ? 'Choose the column to check.' : ''}</p>`;
    }

    let choose = '';
    if (book.sheets.length > 1) {
      const clear = Files.clearSheets(book.sheets).length;
      choose += `<label>Sheet <select data-sheet>${clear > 1 ? `<option value="-1"${book.sheet < 0 ? ' selected' : ''}>All ${clear} with numbers</option>` : ''}${book.sheets.map((s, i) => `<option value="${i}"${i === book.sheet ? ' selected' : ''}>${safe(short(s.name))}${s.hidden ? ' (hidden)' : ''}</option>`).join('')}</select></label>`;
    }
    if (one) {
      // Columns that hold numbers get a button. The rest are in a list.
      const option = c => safe(c.index < 0 ? 'All columns, joined' : `Column ${c.letter}${c.heading ? `, “${short(c.heading).slice(0, 30)}”` : ''}`);
      const likely = one.columns.filter(c => c.cin + c.llpin || one.use.includes(c.index));
      const others = one.columns.filter(c => !likely.includes(c));
      if (likely.length > 1) choose += likely.map(c => `<button class="pick" data-column="${c.index}" aria-pressed="${one.use.includes(c.index)}">${option(c)}</button>`).join('');
      if (others.length) choose += `<select data-other aria-label="Use another column"><option value="">${found ? 'Another column' : 'Choose a column'}</option>${others.map(c => `<option value="${c.index}">${option(c)}</option>`).join('')}</select>`;
      if (found) choose += `<label>Names from <select data-names><option value="-1">No column</option>${one.columns.filter(c => c.index >= 0 && !one.use.includes(c.index)).map(c => `<option value="${c.index}"${c.index === one.names ? ' selected' : ''}>${option(c)}</option>`).join('')}</select></label>`;
    }
    fileCard(found ? 'done' : 'odd', book.name, body + (choose && `<details class="how"${keepOpen || !found ? ' open' : ''}><summary>Change ${book.sheets.length > 1 ? 'sheet or ' : ''}column</summary><div class="choose">${choose}</div></details>`));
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
    if (e.target.closest('[data-hidden]')) {
      if (!mayReload()) return;
      book.skipHidden = !book.skipHidden;
      useColumns();
      const again = $('file').querySelector('[data-hidden]');
      if (again) again.focus({ preventScroll: true });
      return;
    }
    const pick = e.target.closest('[data-column]');
    if (!pick || !mayReload()) return;
    const c = +pick.dataset.column;
    const s = book.sheets[book.sheet < 0 ? 0 : book.sheet];
    const use = s.use.includes(c) ? s.use.filter(x => x !== c) : [...s.use, c];
    if (!use.length) return; // At least one column stays on.
    s.use = use;
    if (use.includes(s.names)) s.names = -1;
    useColumns(true);
    $('file').querySelector(`[data-column="${c}"]`).focus({ preventScroll: true });
  });
  $('file').addEventListener('change', e => {
    const { sheet, other, names } = e.target.dataset;
    if (names !== undefined) { // Only the names change, so fixes are safe.
      sheetsUsed()[0].names = +e.target.value;
      run();
      return;
    }
    if (sheet === undefined && other === undefined) return;
    if (!mayReload()) { useCard(e.target, sheet !== undefined); return; }
    if (sheet !== undefined) book.sheet = +e.target.value;
    else if (e.target.value) {
      const s = sheetsUsed()[0];
      s.use = [+e.target.value];
      if (s.names === s.use[0]) s.names = -1;
    }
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
    const first = e.dataTransfer.items && e.dataTransfer.items[0];
    const entry = first && first.webkitGetAsEntry && first.webkitGetAsEntry();
    if (entry && entry.isDirectory) {
      closeFile();
      fileCard('bad', entry.name, '<p>This is a folder. Open it, and drop the file that is inside.</p>');
      return;
    }
    if (e.dataTransfer.files[0]) openFile(e.dataTransfer.files[0], e.dataTransfer.files.length);
  });

  const phone = matchMedia('(max-width:640px)');
  phone.addEventListener('change', () => results.length && draw());

  // ---------- After a refresh ----------

  // The list is kept by the browser for this tab only, and goes when the tab is closed.
  const KEY = 'cin-checker-list';
  let saveTimer;
  function remember() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 400);
  }
  function saveNow() {
    clearTimeout(saveTimer);
    try {
      if (!input.value) { sessionStorage.removeItem(KEY); return; }
      const all = [...results, ...skipped];
      const list = { text: input.value, file: (book && book.name) || (labels && labels.file) || '', fixed: [...fixed] };
      if (places || labels) {
        const n = (places || labels.places).length;
        list.places = Array(n).fill('');
        list.names = Array(n).fill('');
        all.forEach(r => { list.places[r.line - 1] = r.place; list.names[r.line - 1] = r.name; });
      }
      sessionStorage.setItem(KEY, JSON.stringify(list));
    } catch { // Too long for the browser, or not allowed. The page works without it.
      try { sessionStorage.removeItem(KEY); } catch { /* not allowed */ }
    }
  }
  addEventListener('pagehide', saveNow);

  function readLink() {
    const m = location.hash.match(/^#list=(.+)/);
    if (!m) return false;
    history.replaceState(null, '', location.pathname + location.search); // The address bar stays clean
    let list;
    try { list = m[1].split(',').map(decodeURIComponent); } catch { return false; }
    closeFile();
    setText(list.join('\n'));
    return true;
  }
  addEventListener('hashchange', readLink);

  function bringBack() {
    let old = null;
    try { old = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* nothing kept */ }
    if (!old || !old.text) { if (input.value) run(); return; } // Some browsers keep the text themselves.
    input.value = old.text;
    if (old.places) labels = { places: old.places, names: old.names, file: old.file };
    old.fixed.forEach(([i, f]) => fixed.set(i, f));
    run();
    if (old.file) fileCard('done', old.file, '<p>Your list is back after the refresh. To change the column, or to get your own sheet back in Excel, upload the file again.</p>');
  }

  if (!readLink()) bringBack();
  window.pageReady = true; // index.html shows a message if an old browser never gets here
})();
