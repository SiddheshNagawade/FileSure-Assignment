// Turns the results into files: Excel, PDF, CSV, a printed page, or copied text.
// Every one of them is built from the same table, so they always agree.
var Exports = (function () {
  const RESULT = { ok: 'Valid', odd: 'Unusual', bad: 'Not valid' };
  const COLOUR = { ok: '#15803D', odd: '#A34F00', bad: '#B3261E' };
  const NOTE = 'We check the format only. This does not confirm that a company exists or is active.';
  const HEADINGS = ['Line or row', 'Name', 'Number', 'Result', 'Details', 'Company or LLP', 'Listing', 'State', 'Year started', 'Company type', 'Suggested correction', 'As entered'];
  const WIDTHS = [11, 34, 26, 11, 52, 15, 11, 24, 12, 34, 26, 30];
  const PDF_MAX = 5000;

  const cut = (s, n) => (s.length > n ? s.slice(0, n) + '…' : s);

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
    return `cin-check-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.${ending}`;
  }

  function download(blob, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  // ---------- Excel ----------

  async function excel(rows, head) {
    await Files.loadTool('write-excel-file');
    // Every cell is stored as text, so zeros stay and nothing runs as a formula.
    const cell = (value, more) => ({ value, type: String, alignVertical: 'top', ...more });
    const data = [
      HEADINGS.map(h => cell(h, { fontWeight: 'bold', textColor: '#ffffff', backgroundColor: '#864D94' })),
      ...rows.map(r => r.cells.map((v, i) => (v === '' ? null : cell(v, i === 3 ? { fontWeight: 'bold', textColor: COLOUR[r.status] } : i === 4 ? { wrap: true } : {})))),
    ];
    const about = [head.title, head.about, head.counts, NOTE].map((t, i) => [cell(t, i ? {} : { fontWeight: 'bold' })]);
    return writeXlsxFile([
      { sheet: 'Results', data, columns: WIDTHS.map(width => ({ width })), stickyRowsCount: 1, autoFilter: { from: { row: 1, column: 1 }, to: { row: data.length, column: HEADINGS.length } }, orientation: 'landscape' },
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
  const western = s => s.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...').replace(/[^\n\x20-\x7E\xA0-\xFF]/g, '?');

  async function pdf(rows, head) {
    await Files.loadTool('jspdf');
    await Files.loadTool('jspdf-autotable');
    const doc = new jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
    const wide = doc.internal.pageSize.getWidth();
    const high = doc.internal.pageSize.getHeight();
    doc.setProperties({ title: head.title });
    doc.setFont('helvetica', 'bold').setFontSize(17).setTextColor('#864D94').text(head.title, 12, 16);
    doc.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor('#545454').text(western(head.about), 12, 22.5);
    const counts = doc.setFont('helvetica', 'bold').setTextColor('#192839').splitTextToSize(western(head.counts), wide - 24).slice(0, 4);
    doc.text(counts, 12, 28);
    doc.autoTable({
      startY: 29 + counts.length * 4,
      margin: { left: 12, right: 12, top: 13, bottom: 15 },
      head: [PAPER.map(i => HEADINGS[i])],
      body: rows.slice(0, PDF_MAX).map(r => paperCells(r).map(western)),
      theme: 'plain',
      rowPageBreak: 'avoid',
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: { top: 1.8, bottom: 1.8, left: 1.6, right: 1.6 }, textColor: '#192839', overflow: 'linebreak', lineColor: '#E5E7EB', lineWidth: { bottom: 0.2 } },
      headStyles: { fillColor: '#864D94', textColor: '#ffffff', fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: rows.some(r => r.cells[1]) ? 40 : 19 }, 1: { cellWidth: 47, font: 'courier', fontSize: 9 }, 2: { cellWidth: 19, fontStyle: 'bold' }, 4: { cellWidth: 21 }, 5: { cellWidth: 31 }, 6: { cellWidth: 21 }, 7: { cellWidth: 38 } },
      didParseCell: d => { if (d.section === 'body' && d.column.index === 2) d.cell.styles.textColor = COLOUR[rows[d.row.index].status]; },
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

  return { row, summary, fileName, download, excel, csv, text, pdf, paper, PDF_MAX };
})();

if (typeof module === 'object') module.exports = Exports;
