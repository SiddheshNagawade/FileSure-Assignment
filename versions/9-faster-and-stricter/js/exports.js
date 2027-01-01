// Turns the results into files: Excel, PDF, CSV, a printed page, or copied text.
// Every one of them is built from the same table, so they always agree.
var Exports = (function () {
  const RESULT = { ok: 'Valid', odd: 'Unusual', bad: 'Not valid' };
  const COLOUR = { ok: '#15803D', odd: '#A34F00', bad: '#B3261E' };
  const NOTE = 'We check the format only. This does not confirm that a company exists or is active.';
  const HEADINGS = ['Line or row', 'Name', 'Number', 'Result', 'Details', 'Company or LLP', 'Listing', 'State', 'Year started', 'Company type', 'Suggested correction', 'As entered'];
  const WIDTHS = [18, 34, 26, 12, 52, 19, 16, 26, 16, 36, 26, 30];
  const PDF_MAX = 5000;

  const cut = (s, n) => (s.length > n ? s.slice(0, n) + '…' : s);

  // The visitor's own table with our columns added at the end.
  const ADDED = ['Checked number', 'Result', 'Details', 'Suggested correction'];

  // One row of the table for one result. The page has added r.place, r.name, r.same and r.fix.
  function row(r) {
    const { place, fix } = r;
    const c = r.company || {};
    const llp = r.kind === 'llpin';
    const known = r.kind === 'cin' || llp;
    const absent = llp ? 'Not in an LLPIN' : '';
    const details = [
      ...r.problems.map(p => p.text),
      ...r.warnings.map(w => `${w.text} ${w.more}`.trim()),
      fix ? `Corrected by the user. It was ${fix.from}.` : '',
      r.same ? `Same as ${r.same}.` : '',
      r.twin ? `Probably the same company as ${r.twin}.` : '',
    ].filter(Boolean).join(' ');
    return {
      status: r.status,
      cells: [
        place[0].toUpperCase() + place.slice(1), cut(r.name || '', 200), cut(r.parts.length ? r.number : r.raw, 200), RESULT[r.status], details,
        !known ? '' : llp ? 'LLP' : 'Company', c.listing || absent, c.state || absent, c.year || absent,
        llp ? 'Limited liability partnership' : c.type || '', r.fixes.map(f => f.number).join(' or '), cut(fix ? fix.from : r.raw, 200),
      ],
    };
  }

  // Adds our four columns to one sheet of the uploaded file. `found` maps a row to its results.
  // If only some results are being saved, only their rows are kept, with the headings.
  function original(rows, headings, found, onlyFound) {
    const wide = rows.reduce((w, r) => Math.max(w, r.length), 0);
    const worst = list => ['bad', 'odd', 'ok'].find(k => list.some(r => r.status === k));
    return rows.map((row, i) => {
      const list = found.get(i) || [];
      if (onlyFound && !list.length && i >= headings) return null;
      const cells = Array.from({ length: wide }, (_, c) => row[c] || '');
      const added = i === headings - 1 ? ADDED : [2, 3, 4, 10].map(k => list.map(r => r.cells[k]).filter(Boolean).join(' / '));
      return { status: worst(list), heading: i === headings - 1, cells: [...cells, ...added], own: wide };
    }).filter(Boolean);
  }

  // The words above the table: which list, when, and the counts.
  function summary(rows, source, only, skipped = []) {
    const n = k => rows.filter(r => r.status === k).length;
    const when = new Date().toLocaleString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });
    return {
      title: 'CIN and LLPIN check',
      about: `${when}${source ? `. File: ${cut(source, 80)}` : ''}${only ? `. Showing only: ${only}` : ''}`,
      counts: `${rows.length} checked: ${n('ok')} valid, ${n('odd')} unusual, ${n('bad')} not valid${skipped.length ? `. Lines without a number: ${skipped.slice(0, 20).map(s => s.name ? `${s.place} (${cut(s.name, 40)})` : s.place).join(', ')}${skipped.length > 20 ? ' and more' : ''}` : ''}`,
    };
  }

  function fileName(ending) {
    const d = new Date();
    const two = n => String(n).padStart(2, '0');
    // The time is in the name, so files from one day are easy to tell apart.
    return `cin-check-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${ending}`;
  }

  const used = {}; // How often each name was used, so nothing is replaced
  function download(blob, name) {
    used[name] = (used[name] || 0) + 1;
    if (used[name] > 1) name = name.replace(/(\.\w+)$/, `-${used[name]}$1`);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  // ---------- Excel ----------

  async function excel(rows, head, originals = []) {
    await Files.loadTool('write-excel-file');
    // Cells are stored as text, so zeros stay and nothing runs as a formula. Only the year is a number.
    const cell = (value, more) => ({ value, type: String, alignVertical: 'top', ...more });
    const data = [
      HEADINGS.map(h => cell(h, { fontWeight: 'bold', textColor: '#ffffff', backgroundColor: '#864D94' })),
      ...rows.map(r => r.cells.map((v, i) => (v === '' ? null : cell(v, i === 3 ? { fontWeight: 'bold', textColor: COLOUR[r.status] } : i === 4 ? { wrap: true } : i === 8 && /^\d{4}$/.test(v) ? { value: +v, type: Number, align: 'left' } : {})))),
    ];
    const taken = new Set(['results', 'about']);
    const sheetName = name => { // Excel allows 31 characters, no odd signs, and no name twice.
      const plain = name.replace(/[[\]:*?/\\]/g, ' ').replace(/^'+|'+$/g, '').trim() || 'Your file';
      let full = plain.slice(0, 31);
      for (let n = 2; taken.has(full.toLowerCase()); n++) full = `${plain.slice(0, 26)} (${n})`;
      taken.add(full.toLowerCase());
      return full;
    };
    // Plain amounts stay numbers, so sums still work. Codes with a zero in front stay text.
    const own = v => (/^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(v) ? { value: +v, type: Number, alignVertical: 'top' } : cell(v));
    const extra = originals.map(o => ({
      sheet: sheetName(o.name),
      data: o.rows.map(r => r.cells.map((v, i) => (v === '' ? null
        : r.heading ? cell(v, { fontWeight: 'bold', ...(i >= r.own ? { textColor: '#ffffff', backgroundColor: '#864D94' } : {}) })
          : i < r.own ? own(v) : cell(v, i === r.own + 1 ? { fontWeight: 'bold', textColor: COLOUR[r.status] } : i === r.own + 2 ? { wrap: true } : {})))),
      columns: o.rows.length ? o.rows[0].cells.map((_, i) => ({ width: i >= o.rows[0].own ? [26, 11, 52, 26][i - o.rows[0].own] : Math.min(40, Math.max(8, ...o.rows.slice(0, 200).map(r => r.cells[i].length + 2))) })) : [],
    }));
    const about = [head.title, head.about, head.counts, NOTE].map((t, i) => [cell(t, i ? {} : { fontWeight: 'bold' })]);
    return writeXlsxFile([
      { sheet: 'Results', data, columns: WIDTHS.map(width => ({ width })), stickyRowsCount: 1, autoFilter: { from: { row: 1, column: 1 }, to: { row: data.length, column: HEADINGS.length } }, orientation: 'landscape' },
      ...extra,
      { sheet: 'About', data: about, columns: [{ width: 90 }] },
    ], { worker: false }).toBlob();
  }

  // ---------- CSV and copy ----------

  // Excel runs text that starts with these signs as a formula. A leading ' stops that.
  const harmless = v => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

  function csv(rows) {
    const line = cells => cells.map(v => `"${harmless(v).replace(/"/g, '""')}"`).join(',');
    // The first character tells Excel that the text is Unicode.
    return new Blob(['\uFEFF' + [HEADINGS, ...rows.map(r => r.cells)].map(line).join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
  }

  function text(rows) {
    if (rows.length === 1) { // One number reads better as a short message.
      const [, name, number, result, ...rest] = rows[0].cells;
      const lines = HEADINGS.slice(4, 11).map((h, i) => (rest[i] ? `${h}: ${rest[i]}` : '')).filter(Boolean);
      return [...(name ? [name] : []), `${number}: ${result}`, ...lines, NOTE].join('\n');
    }
    return [HEADINGS, ...rows.map(r => r.cells)].map(cells => cells.map(v => harmless(v.replace(/[\t\r\n]+/g, ' '))).join('\t')).join('\n');
  }

  // ---------- PDF and print ----------

  // Paper is narrow, so it gets the eight most useful columns.
  const PAPER = [0, 2, 3, 4, 6, 7, 8, 9];
  // The name goes under the place, and the suggestion under the details.
  const paperCells = r => PAPER.map(i => (i === 0 && r.cells[1] ? `${r.cells[0]}\n${r.cells[1]}` : i === 4 && r.cells[10] ? `${r.cells[4]} Suggested: ${r.cells[10]}` : r.cells[i]));

  // The PDF's built-in fonts have only Western letters.
  const FOREIGN = /[^\n\x20-\x7E\xA0-\xFF“”‘’…]/;
  const western = s => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...').replace(/[^\n\x20-\x7E\xA0-\xFF]/g, '?');

  // Hindi and other scripts are drawn by the browser and placed as a small picture. A font for
  // each script would make the page many times heavier, and the PDF tool cannot join Hindi letters.
  const PX = 12; // Picture dots for each millimetre
  const drawn = new Map();
  function picture(text, wide, size, bold, colour) {
    const key = [text, wide, size, bold].join('|');
    if (drawn.has(key)) return drawn.get(key);
    const canvas = document.createElement('canvas');
    const pen = canvas.getContext('2d');
    const high = size * 0.3528 * PX; // From points to dots
    const font = `${bold ? 600 : 400} ${high}px Helvetica, Arial, "Noto Sans", "Noto Sans Devanagari", sans-serif`;
    pen.font = font;
    const lines = [];
    for (const part of text.split('\n')) {
      let line = '';
      for (const word of part.split(' ')) {
        let next = line ? `${line} ${word}` : word;
        if (line && pen.measureText(next).width > wide * PX) { lines.push(line); next = word; }
        line = next;
      }
      lines.push(line);
    }
    const step = high * 1.3;
    canvas.width = Math.ceil(wide * PX);
    canvas.height = Math.ceil(step * lines.length);
    pen.fillStyle = '#fff';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = colour;
    pen.font = font;
    pen.textBaseline = 'middle';
    lines.forEach((l, i) => pen.fillText(l, 0, step * (i + 0.5), canvas.width));
    const made = { data: canvas.toDataURL('image/jpeg', 0.92), wide, high: canvas.height / PX };
    drawn.set(key, made);
    return made;
  }

  // `part` says which piece this is, such as "Part 1 of 3".
  async function pdf(rows, head, part = '') {
    await Files.loadTool('jspdf');
    await Files.loadTool('jspdf-autotable');
    const doc = new jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
    const wide = doc.internal.pageSize.getWidth();
    const high = doc.internal.pageSize.getHeight();
    doc.setProperties({ title: head.title });
    doc.setFont('helvetica', 'bold').setFontSize(17).setTextColor('#864D94').text(head.title + (part ? `. ${part}` : ''), 12, 16);
    const place = (p, x, y) => doc.addImage(p.data, 'JPEG', x, y, p.wide, p.high);
    doc.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor('#545454');
    if (FOREIGN.test(head.about)) place(picture(head.about, wide - 24, 9.5, false, '#545454'), 12, 19);
    else doc.text(head.about, 12, 22.5);
    let below = 29;
    if (FOREIGN.test(head.counts)) {
      const p = picture(head.counts, wide - 24, 9.5, true, '#192839');
      place(p, 12, 24.7);
      below += p.high;
    } else {
      const counts = doc.setFont('helvetica', 'bold').setTextColor('#192839').splitTextToSize(western(head.counts), wide - 24).slice(0, 4);
      doc.text(counts, 12, 28);
      below += counts.length * 4;
    }
    const NAMES = rows.some(r => r.cells[1]);
    const COLS = [NAMES ? 40 : 19, 47, 19, 0, 21, 31, 21, 38];
    COLS[3] = wide - 24 - COLS.reduce((a, b) => a + b);
    doc.autoTable({
      startY: below,
      margin: { left: 12, right: 12, top: 13, bottom: 15 },
      head: [PAPER.map(i => HEADINGS[i])],
      body: rows.map(r => paperCells(r).map(v => (FOREIGN.test(v) ? '' : western(v)))),
      theme: 'plain',
      rowPageBreak: 'avoid',
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: { top: 1.8, bottom: 1.8, left: 1.6, right: 1.6 }, textColor: '#192839', overflow: 'linebreak', lineColor: '#E5E7EB', lineWidth: { bottom: 0.2 } },
      headStyles: { fillColor: '#864D94', textColor: '#ffffff', fontStyle: 'bold' },
      columnStyles: COLS.map((cellWidth, i) => ({ cellWidth, ...(i === 1 ? { font: 'courier', fontSize: 9 } : i === 2 ? { fontStyle: 'bold' } : {}) })),
      didParseCell: d => {
        if (d.section !== 'body') return;
        const text = paperCells(rows[d.row.index])[d.column.index];
        if (d.column.index === 2) d.cell.styles.textColor = COLOUR[rows[d.row.index].status];
        if (FOREIGN.test(text)) {
          d.cell.picture = picture(text, COLS[d.column.index] - 3.2, 8.5, false, '#192839');
          d.cell.styles.minCellHeight = d.cell.picture.high + 3.6;
        }
      },
      didDrawCell: d => { if (d.cell.picture) place(d.cell.picture, d.cell.x + 1.6, d.cell.y + 1.6); },
    });
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p).setFont('helvetica', 'normal').setFontSize(8).setTextColor('#6B6E78');
      doc.text(NOTE, 12, high - 7).text(`Page ${p} of ${pages}`, wide - 12, high - 7, { align: 'right' });
    }
    return doc.output('blob');
  }

  const safe = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  // The page that goes to the printer. It holds every row, not only the ones on screen.
  function paper(rows, head) {
    return `<h1>${safe(head.title)}</h1><p>${safe(head.about)}</p><p><b>${safe(head.counts)}</b></p>
      <table${rows.some(r => r.cells[1]) ? ' class="named"' : ''}><thead><tr>${PAPER.map(i => `<th>${HEADINGS[i]}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr class="${r.status}">${paperCells(r).map(v => `<td>${safe(v).replace('\n', '<br>')}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <p>${NOTE}</p>`;
  }

  return { row, original, summary, fileName, download, excel, csv, text, pdf, paper, PDF_MAX };
})();

if (typeof module === 'object') module.exports = Exports;
