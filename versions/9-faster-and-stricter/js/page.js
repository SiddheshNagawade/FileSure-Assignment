// The page. It reads the box, asks Checker about each number, and draws the answers.
//
//   run()      check the box again and draw. Everything that changes the list ends here.
//   draw()     the counts, the bar and the rows
//   replace()  put a corrected number in the box
//
// Three helpers do the rest: js/upload.js, js/save.js and js/memory.js. They never touch the
// list themselves. They get the functions in `page` below, and nothing else.
(function () {
  const $ = id => document.getElementById(id);
  const input = $('input');
  const PAGE_SIZE = 50; // Rows drawn at a time, so long lists stay smooth.
  const { WORDS, COLOURS, ICONS, safe, short, number, amount } = Rows;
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
  let edited = false;       // The box was changed after the file was read.
  let kept = new Set();     // Rows just fixed. They stay in view even if the filter no longer fits.
  const fixed = new Map();  // Row to { from, to, change }, so a fix can be undone.

  // What the three helpers may use.
  const page = {
    $, input, run, setText,
    say: text => { $('status').textContent = text; }, // Read aloud by screen readers
    nextFrame: () => new Promise(done => setTimeout(done, 30)), // Lets the screen update
    results: () => results,
    visible: () => results.filter(visible),
    skipped: () => skipped,
    fixes: () => [...fixed],
    hasEdits: () => edited || fixed.size > 0,
    onlyShowing: () => [filter === 'all' ? '' : WORDS[filter].toLowerCase(), search && `“${search}”`].filter(Boolean).join(', '),
  };
  const upload = Upload(page);
  const save = Save(page, upload);
  const memory = Memory(page, upload);

  // `show` says how the results arrive: 'all' unfolds the whole list, 'new' only the
  // rows that were not there before, and nothing means no movement.
  function run(show) {
    const before = results.length;
    const all = Checker.checkAll(input.value);
    if (before && all.results.length !== before) batch = [];
    results = all.results;
    results.forEach(r => {
      r.place = upload.placeOf(r);
      r.name = upload.nameOf(r);
      r.fix = fixNote(r);
      if (r.sameAs !== undefined) r.same = results[r.sameAs].place;
      if (r.twinOf !== undefined) r.twin = results[r.twinOf].place;
    });
    skipped = all.skipped.map(s => ({ ...s, place: upload.placeOf(s), name: upload.nameOf(s) }));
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
    memory.remember();
    if (show === 'all' || show === 'file') arrive(rowEls(), show === 'file' ? 120 : 0);
    else if (show === 'new') arrive(rowEls().filter(el => +el.dataset.row >= before));
  }

  // Very long lists take a moment. Say so, let the screen update, then start.
  function start(show, then) {
    if (input.value.length < 400000) { run(show); if (then) then(); return; }
    $('found').textContent = 'Checking your list…';
    page.say('Checking your list');
    setTimeout(() => { run(show); if (then) then(); }, 30);
  }

  const rowEls = () => [...$('list').children];

  const COUNT_TIME = 300; // How long the counts take to climb. Longer leaves a blank space below them.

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
    const next = results.length > 1 ? wait + COUNT_TIME - 100 : wait;
    document.querySelectorAll('.after').forEach(el => Motion.appear(el, next));
    Motion.rows(rows, next);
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
    if (!any) { counts = []; $('list').innerHTML = ''; page.say(''); return; }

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
    page.say(`${total.all} checked. ${total.ok} valid, ${total.odd} unusual, ${total.bad} not valid.`);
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
      page.say(`${rows.length} numbers corrected.`);
    } else {
      const rows = batch.map(i => results[i]).sort((a, b) => a.i - b.i);
      const old = new Map(rows.map(r => [r.i, r.fix.from]));
      rows.forEach(r => fixed.delete(r.i));
      batch = [];
      replaceMany(rows, r => old.get(r.i));
      page.say('Undone.');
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
      page.say(`Fixed. The number is now ${f.number}.`);
      focusRow(r.i, '[data-undo]');
    } else if ('undo' in button.dataset) {
      if (input.value.slice(r.start, r.end) !== r.raw) { run(); return; }
      const { from } = fixed.get(r.i);
      fixed.delete(r.i);
      replace(r, from);
      page.say('Undone.');
      focusRow(r.i, '[data-fix]');
    } else if (button.dataset.lookup) {
      const copied = save.copyNow(button.dataset.lookup); // Before the new tab takes the focus
      window.open('https://www.mca.gov.in/', '_blank', 'noopener');
      button.textContent = copied ? `${button.dataset.lookup} is copied` : 'Opened';
    } else if (button.dataset.copy) {
      const ok = await save.copy(button.dataset.copy);
      button.textContent = ok ? 'Copied' : 'Could not copy';
      setTimeout(() => { button.textContent = 'Copy'; }, 1600);
    }
  });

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
      page.say(search ? `${number(n)} found.` : '');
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
    if (input.selectionEnd - input.selectionStart === input.value.length) upload.close(); // A new list replaces the file.
  });
  input.addEventListener('input', () => {
    clearTimeout(timer);
    edited = true;
    upload.lineCountIs(input.value.split('\n').length);
    if (!input.value) upload.close();
    save.note('');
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
      page.say('Paste at least one number first');
      input.focus();
    });
  });

  function setText(text, show = 'all') {
    clearTimeout(timer);
    save.note('');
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
  $('example').addEventListener('click', () => { upload.close(); setText(EXAMPLE); });
  $('clear').addEventListener('click', () => {
    const [text, back] = [input.value, cleared];
    if (text) upload.close();
    setText(text ? '' : back);
    cleared = text;
    showClear();
    input.focus();
  });

  const phone = matchMedia('(max-width:640px)');
  phone.addEventListener('change', () => results.length && draw());

  // ---------- Start ----------

  function bringBack() {
    const old = memory.read();
    if (!old || !old.text) { if (input.value) run(); return; } // Some browsers keep the text themselves.
    input.value = old.text;
    upload.restore(old);
    old.fixed.forEach(([i, f]) => fixed.set(i, f));
    run();
    if (old.file) upload.showRestored(old.file);
  }

  if (!save.readLink()) bringBack();
  window.pageReady = true; // index.html shows a message if an old browser never gets here
})();
