// Reads an uploaded file and finds the CINs and LLPINs in it.
// Nothing is sent anywhere. The file is opened inside the browser.
var Files = (function () {
  const LIB = '../../lib/';
  const MAX_SIZE = 30 * 1024 * 1024;
  const MAX_NUMBERS = 200000;
  const SAMPLE = 2000; // Rows looked at when searching for the right column.

  // An error whose message is written for the visitor.
  class FileProblem extends Error {}
  const PASTE = 'Or copy the numbers and paste them in the box.';

  // ---------- Opening ----------

  const loading = {};
  function loadTool(name) {
    loading[name] = loading[name] || new Promise((done, fail) => {
      const tag = document.createElement('script');
      tag.src = `${LIB}${name}.js`;
      tag.onload = done;
      tag.onerror = () => { delete loading[name]; fail(new FileProblem('The file reader did not load. Check your internet connection and try again.')); };
      document.head.append(tag);
    });
    return loading[name];
  }

  const startsWith = (bytes, ...codes) => codes.every((c, i) => bytes[i] === c);
  const roughText = bytes => new TextDecoder('latin1').decode(bytes);

  // Looks inside the file, because the name can be wrong. Many ".xls" exports are web pages.
  function kindOf(bytes, name) {
    if (startsWith(bytes, 0x50, 0x4B)) { // A zip: xlsx, docx and similar
      const inside = roughText(bytes);
      if (inside.includes('word/document.xml')) return 'word';
      if (inside.includes('ppt/presentation.xml')) return 'other';
      if (inside.includes('xl/workbook.bin') || inside.includes('opendocument.spreadsheet')) return 'old-excel';
      return inside.includes('xl/workbook.xml') || /\.xlsx$/i.test(name) ? 'excel' : 'other';
    }
    if (startsWith(bytes, 0xD0, 0xCF, 0x11, 0xE0)) return /\.docx?$/i.test(name) ? 'word' : 'old-excel';
    if (startsWith(bytes, 0x25, 0x50, 0x44, 0x46)) return 'pdf';
    const start = roughText(bytes.slice(0, 4000));
    const wide = startsWith(bytes, 0xFF, 0xFE) || startsWith(bytes, 0xFE, 0xFF);
    if (!wide && /[\x00-\x08\x0E-\x1A]/.test(start)) return 'other';
    if (/^\W*<(\?xml|!doctype|html|table|meta|head|style)/i.test(start)) return 'old-excel';
    return /\.(csv|tsv|tab)$/i.test(name) ? 'csv' : 'text';
  }

  function decode(bytes) {
    if (startsWith(bytes, 0xFF, 0xFE)) return new TextDecoder('utf-16le').decode(bytes);
    if (startsWith(bytes, 0xFE, 0xFF)) return new TextDecoder('utf-16be').decode(bytes);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch { return new TextDecoder('windows-1252').decode(bytes); }
  }

  const asText = v => (v == null ? '' : v instanceof Date ? v.toISOString().slice(0, 10) : String(v)).trim();
  const asRows = rows => {
    const out = rows.map(row => Array.from(row, asText));
    while (out.length && !out[out.length - 1].some(Boolean)) out.pop(); // Blank rows at the end
    return out;
  };

  // Gives { text } for plain text, or { sheets: [{ name, rows }] } for tables.
  async function read(file) {
    if (!file.size) throw new FileProblem('This file is empty.');
    if (file.size > MAX_SIZE) throw new FileProblem(`This file is ${Math.round(file.size / 1048576)} MB. The limit is 30 MB. Split it, or keep only the CIN column.`);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = kindOf(bytes, file.name);
    if (kind === 'pdf') throw new FileProblem(`This is a PDF. Please upload an Excel, CSV or text file. ${PASTE}`);
    if (kind === 'word') throw new FileProblem(`This is a Word file. Please upload an Excel, CSV or text file. ${PASTE}`);
    if (kind === 'other') throw new FileProblem('We cannot read this kind of file. Please upload an Excel, CSV or text file.');
    if (kind === 'text') return { text: decode(bytes) };
    try {
      if (kind === 'csv') {
        await loadTool('papaparse');
        return { sheets: [{ name: '', rows: asRows(Papa.parse(decode(bytes).trimEnd()).data) }] };
      }
      if (kind === 'excel') {
        await loadTool('read-excel-file');
        return { sheets: (await readXlsxFile(file)).map(s => ({ name: s.sheet, rows: asRows(s.data) })) };
      }
      await loadTool('sheetjs');
      const book = XLSX.read(bytes, { type: 'array', cellDates: true });
      return { sheets: book.SheetNames.map(name => ({ name, rows: sheetRows(book.Sheets[name]) })) };
    } catch (e) {
      if (e instanceof FileProblem) throw e;
      if (/password|encrypt/i.test(e.message)) throw new FileProblem('This file has a password. Save a copy without the password, then upload it.');
      throw new FileProblem(`This file could not be opened. It may be damaged. Open it in Excel and save it again. ${PASTE}`);
    }
  }

  function sheetRows(sheet) {
    if (!sheet['!ref']) return [];
    const range = XLSX.utils.decode_range(sheet['!ref']);
    range.s = { r: 0, c: 0 }; // Start at A1, so row numbers match what Excel shows.
    return asRows(XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '', blankrows: true, range }));
  }

  // ---------- Finding the right column ----------

  // A = 0, Z = 25, AA = 26, as Excel names them.
  const letter = i => (i > 25 ? letter(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
  const NAMED = /\b(CIN|LLPIN|LLP)\b|CORPORATE\s+IDENT/i;

  // 'cin', 'llpin' or '' for one cell.
  function cellKind(cell) {
    if (cell.length < 7) return '';
    for (const n of Checker.findNumbers(cell.replace(/\s*\n\s*/g, ', '))) {
      const r = Checker.check(n.raw);
      if (r.kind === 'cin') return 'cin';
      if (r.kind === 'llpin' && r.status !== 'bad') return 'llpin';
    }
    return '';
  }

  // Describes every column that has something in it.
  function findColumns(rows) {
    const width = rows.reduce((w, r) => Math.max(w, r.length), 0);
    const columns = [];
    for (let c = 0; c < width; c++) {
      const col = { index: c, letter: letter(c), heading: '', filled: 0, cin: 0, llpin: 0, first: -1, start: 0 };
      for (let r = 0; r < rows.length && col.filled < SAMPLE; r++) {
        const cell = rows[r][c];
        if (!cell) continue;
        col.filled++;
        const kind = cellKind(cell);
        if (kind) { col[kind]++; if (col.first < 0) col.first = r; }
      }
      if (!col.filled) continue;
      // The heading is the last named cell above the first number, or the last cell above it.
      for (let r = 0; r < (col.first < 0 ? Math.min(rows.length, 10) : col.first); r++) {
        const cell = rows[r][c];
        if (cell && (NAMED.test(cell) || !NAMED.test(col.heading))) { col.heading = cell; col.start = r + 1; }
        if (col.first < 0 && cell) break;
      }
      if (col.first >= 0 && !NAMED.test(col.heading)) col.start = col.first;
      columns.push(col);
    }

    // Many codes look like an LLPIN (CUS1001), so an LLPIN column must be named as one,
    // unless there is nothing better in the file.
    const share = (n, col) => n / col.filled;
    const cins = columns.filter(c => share(c.cin, c) >= 0.3 || (c.cin && NAMED.test(c.heading)));
    const llpins = columns.filter(c => c.llpin && !cins.includes(c) && NAMED.test(c.heading));
    let use = [...cins, ...llpins];
    if (!use.length) {
      const best = [...columns].sort((a, b) => (b.cin * 2 + b.llpin) - (a.cin * 2 + a.llpin))[0];
      if (best && best.cin + best.llpin) use = [best];
    }
    // The six parts of a CIN may sit in six columns. Then whole rows are read.
    if (!use.length) {
      const joined = { index: -1, letter: '', heading: '', filled: 0, cin: 0, llpin: 0, first: -1, start: 0 };
      rows.slice(0, SAMPLE).forEach((row, r) => {
        if (!row.some(Boolean)) return;
        joined.filled++;
        if (Checker.findNumbers(row.join(' ')).some(n => Checker.check(n.raw).kind === 'cin')) { joined.cin++; if (joined.first < 0) joined.start = joined.first = r; }
      });
      if (joined.cin) { columns.push(joined); use = [joined]; }
    }
    return { columns, use: use.map(c => c.index).sort((a, b) => a - b) };
  }

  // The column with company names: first one that says "name", then "Company", "Client" and so on.
  function nameColumn(columns, use) {
    const free = columns.filter(c => c.index >= 0 && !use.includes(c.index));
    const named = free.find(c => /\bname\b/i.test(c.heading)) ||
      free.find(c => /^(company|client|party|entity|firm|business|customer|vendor|supplier|llp)s?$/i.test(c.heading));
    return named ? named.index : -1;
  }

  // Takes the chosen columns out of the table, one number per line.
  function take(rows, columns) {
    const lines = [];
    const places = [];
    let empty = 0;
    let left = 0;
    const from = Math.min(...columns.map(c => c.start));
    const cellOf = (row, col) => (col.index < 0 ? row.join(' ').trim() : row[col.index]);
    for (let r = from; r < rows.length; r++) {
      if (!columns.some(col => cellOf(rows[r], col))) { empty++; continue; }
      for (const col of columns) {
        const cell = cellOf(rows[r], col);
        if (!cell || r < col.start) continue;
        if (lines.length >= MAX_NUMBERS) { left++; continue; }
        lines.push(cell.replace(/\s*\n\s*/g, ', '));
        places.push({ row: r + 1, column: col.letter });
      }
    }
    return { text: lines.join('\n'), places, empty, left, headings: from };
  }

  return { loadTool, read, findColumns, nameColumn, take, letter, FileProblem };
})();

if (typeof module === 'object') module.exports = Files;
