// The upload card: opens a file, says what was found, and lets people change the sheet or column.
// js/files.js does the reading. This file only shows it and puts the numbers in the box.
//
//   Upload(page)   `page` is the small set of functions that js/page.js hands over.
//
var Upload = function (page) {
  const { $, input, setText, run, say, results, hasEdits, nextFrame } = page;
  const { ICONS, safe, short, number, amount, plural } = Rows;

  let book = null;          // The uploaded file: { name, sheets, sheet }. sheet is -1 when all are used.
  let places = null;        // Where each line came from in the file: { sheet, row, column }.
  let labels = null;        // After a refresh, or from Word: the place and name of each line.

  // Where a number came from: "row 7" or "cell D7" of the file, or a line of the box.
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
    if (input.value && hasEdits() && !confirm('This file will replace the list in the box. Continue?')) { $('picker').value = ''; return; }
    closeFile();
    const mine = turn;
    // Small files are ready at once. For larger ones, say what is happening.
    const progress = async text => {
      if (file.size < 200000) return;
      fileCard('busy', file.name, `<p>${text}</p><i class="busy-bar"></i>`);
      say(text);
      await nextFrame();
    };
    try {
      await progress('Opening the file…');
      const got = await Files.read(file);
      if (mine !== turn) return;
      if (got.text != null) {
        book = { name: file.name };
        if (got.places) labels = { places: got.places, names: [], file: file.name };
        setText(got.text.replace(/\r\n?/g, '\n').trim(), 'file');
        fileCard('done', file.name, got.places
          ? ticks([`Found ${amount(results().length)}`]) + (got.others ? `<p>${plural(got.others, 'paragraph', 'paragraphs')} without a number ${got.others === 1 ? 'was' : 'were'} left out.</p>` : '')
          : ticks([`Read ${lineCount(input.value)}`, `Checked ${amount(results().length)}`]));
      } else {
        const sheets = got.sheets.filter(s => s.rows.some(r => r.some(Boolean)));
        if (!sheets.length) throw new Files.FileProblem('This file has no text in it.');
        await progress('Looking for the CIN column…');
        if (mine !== turn) return;
        sheets.forEach(s => {
          Object.assign(s, Files.findColumns(s.rows));
          s.names = Files.nameColumn(s.columns, s.use);
        });
        book = { name: file.name, sheets, sheet: Files.pickSheets(sheets), skipHidden: false };
        await progress('Checking the numbers…');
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
      say(text);
      $('file').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  const lineCount = text => plural(text.split('\n').length, 'line', 'lines');
  const ticks = list => `<ul class="ticks">${list.map(t => `<li>${ICONS.ok}${safe(t)}</li>`).join('')}</ul>`;

  // The sheets being checked: one, or all that have a clear CIN or LLPIN column.
  const sheetsUsed = () => (book.sheet < 0 ? Files.clearSheets(book.sheets) : [book.sheets[book.sheet]]);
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
        `Checked ${amount(results().length)}`,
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
  const mayReload = () => !hasEdits() || confirm('This reads the file again. Your fixes and edits in the box will be lost. Continue?');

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

  // The visitor's own sheets, with our results beside each row. Only while the file is open.
  const OWN_MAX = 400000; // Cells. A bigger table would make the download very slow.
  function ownSheets(rows) {
    if (!places) return [];
    const list = page.visible();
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
      return { name: s.name, rows: Exports.original(s.rows, s.start, found, list.length < results().length) };
    });
  }

  // ---------- For the rest of the page ----------

  // Typing can add or remove lines. Then the row numbers of the file no longer fit.
  function lineCountIs(n) {
    if ((places || labels) && n !== (places || labels.places).length) places = labels = null;
  }

  // After a refresh the file itself is gone, but its row numbers and names are still known.
  function restore(old) {
    if (old.places) labels = { places: old.places, names: old.names, file: old.file };
  }
  function showRestored(name) {
    fileCard('done', name, '<p>Your list is back after the refresh. To change the column, or to get your own sheet back in Excel, upload the file again.</p>');
  }

  return {
    placeOf, nameOf, ownSheets, lineCountIs, restore, showRestored,
    close: closeFile,
    fileName: () => (book && book.name) || (labels && labels.file) || '',
    hasPlaces: () => !!(places || labels),
  };
};
