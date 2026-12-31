// The row of save buttons: Excel, PDF, CSV, Print, Copy and Link.
// js/exports.js makes the files. This file only decides what goes in them and talks to the visitor.
//
//   Save(page, upload)   `page` is the small set of functions that js/page.js hands over.
//
var Save = function (page, upload) {
  const { $, setText, say, results, visible, nextFrame } = page;
  const { number } = Rows;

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

  // What you see is what you save: a filter also applies to the file.
  function table() {
    const rows = visible().map(Exports.row);
    return [rows, Exports.summary(rows, upload.fileName(), page.onlyShowing(), page.skipped())];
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
    const list = visible().map(r => encodeURIComponent(r.parts.length ? r.number : r.raw.slice(0, 60)));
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
      say(text);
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
        const own = upload.ownSheets(rows);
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
    document.body.classList.toggle('has-paper', results().length > 0);
    if (results().length) $('paper').innerHTML = Exports.paper(...table());
  });
  addEventListener('afterprint', () => { $('paper').innerHTML = ''; });

  // Someone opened the page through a link that holds a list.
  function readLink() {
    const m = location.hash.match(/^#list=(.+)/);
    if (!m) return false;
    history.replaceState(null, '', location.pathname + location.search); // The address bar stays clean
    let list;
    try { list = m[1].split(',').map(decodeURIComponent); } catch { return false; }
    upload.close();
    setText(list.join('\n'));
    return true;
  }
  addEventListener('hashchange', readLink);

  return { note, copy, copyNow, readLink };
};
