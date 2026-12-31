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

  const SHEET_LINK = 'This is only a link to a Google Sheet. In Google Sheets, choose File, Download, Microsoft Excel. Then upload that file.';

  // Looks inside the file, because the name can be wrong. Many ".xls" exports are web pages.
  function kindOf(bytes, name) {
    if (startsWith(bytes, 0x50, 0x4B)) { // A zip: xlsx, docx and similar
      const inside = roughText(bytes);
      if (inside.includes('word/document.xml')) return 'word';
      if (inside.includes('ppt/presentation.xml')) return 'other';
      if (inside.includes('xl/workbook.bin') || inside.includes('opendocument.spreadsheet')) return 'old-excel';
      if (inside.includes('Index/Document.iwa') || inside.includes('Index.zip')) return 'numbers';
      if (inside.includes('xl/workbook.xml') || /\.xls[xm]$/i.test(name)) return 'excel';
      return 'zip';
    }
    if (startsWith(bytes, 0xD0, 0xCF, 0x11, 0xE0)) return /\.docx?$/i.test(name) ? 'word' : 'old-excel';
    if (startsWith(bytes, 0x25, 0x50, 0x44, 0x46)) return 'pdf';
    const start = roughText(bytes.slice(0, 4000));
    const wide = startsWith(bytes, 0xFF, 0xFE) || startsWith(bytes, 0xFE, 0xFF);
    if (!wide && /[\x00-\x08\x0E-\x1A]/.test(start)) return 'other';
    if (/^\W*<(\?xml|!doctype|html|table|meta|head|style)/i.test(start)) return 'old-excel';
    if (/\.gsheet$/i.test(name)) return 'link';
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

  // One stray " in a CSV can swallow all rows after it. Then the quotes are read as plain signs.
  function csvRows(text) {
    const got = Papa.parse(text);
    if (!got.errors.some(e => e.type === 'Quotes')) return got.data;
    return Papa.parse(text, { quoteChar: '\0' }).data.map(row => row.map(v => v.replace(/^\s*"|"\s*$/g, '')));
  }

  // ---------- Looking behind an .xlsx file ----------
  // An .xlsx is a zip of small text files. The reader gives only the values, so this looks
  // for what a person would want to know: hidden rows, crossed-out cells, pictures.

  async function openZip(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = bytes.length - 22;
    while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
    const parts = {};
    let at = view.getUint32(end + 16, true);
    for (let n = view.getUint16(end + 10, true); n > 0; n--) {
      const long = view.getUint16(at + 28, true);
      const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + long));
      parts[name] = { packed: view.getUint16(at + 10, true), size: view.getUint32(at + 20, true), full: view.getUint32(at + 24, true), start: view.getUint32(at + 42, true) };
      at += 46 + long + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
    const text = async name => {
      const p = parts[name];
      if (!p || p.full > 80000000) return ''; // A very large sheet is not worth the wait
      const from = p.start + 30 + view.getUint16(p.start + 26, true) + view.getUint16(p.start + 28, true);
      const data = new Blob([bytes.subarray(from, from + p.size)]);
      return p.packed ? new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : data.text();
    };
    return { names: Object.keys(parts), text };
  }

  const cellPlace = ref => { // "D5" becomes "4,3": row and column, counted from 0
    const [, letters, row] = ref.match(/^([A-Z]+)(\d+)$/);
    return `${row - 1},${[...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1}`;
  };
  const attribute = (tag, name) => (tag.match(new RegExp(`\\b${name}="([^"]*)"`)) || [])[1];

  async function lookBehind(bytes, sheets) {
    const zip = await openZip(bytes);
    const pictures = zip.names.filter(n => /^xl\/media\//.test(n)).length;
    const links = Object.fromEntries([...(await zip.text('xl/_rels/workbook.xml.rels')).matchAll(/<Relationship\b[^>]*>/g)].map(([t]) => [attribute(t, 'Id'), attribute(t, 'Target')]));
    const styles = await zip.text('xl/styles.xml');
    const crossedFonts = new Set([...((styles.match(/<fonts\b[\s\S]*?<\/fonts>/) || [''])[0]).matchAll(/<font\b[^>]*?(?:\/>|>[\s\S]*?<\/font>)/g)].map(([f], i) => (/<strike\s*(\/>|val="(1|true)")/.test(f) ? i : -1)));
    const crossedStyles = new Set([...((styles.match(/<cellXfs\b[\s\S]*?<\/cellXfs>/) || [''])[0]).matchAll(/<xf\b[^>]*>/g)].map(([x], i) => (crossedFonts.has(+attribute(x, 'fontId')) ? String(i) : '')).filter(Boolean));
    const tags = [...(await zip.text('xl/workbook.xml')).matchAll(/<sheet\b[^>]*>/g)].map(m => m[0]);
    for (const [i, sheet] of sheets.entries()) {
      sheet.pictures = pictures;
      if (!tags[i]) continue;
      sheet.hidden = /hidden/i.test(attribute(tags[i], 'state') || '');
      const target = links[attribute(tags[i], 'r:id')] || '';
      const xml = await zip.text(target.startsWith('/') ? target.slice(1) : `xl/${target}`);
      sheet.hiddenRows = new Set([...xml.matchAll(/<row\b[^>]*\bhidden="(?:1|true)"[^>]*>/g)].map(([t]) => attribute(t, 'r') - 1));
      sheet.noAnswer = new Set([...xml.matchAll(/<c\b([^>]*)><f\b(?:[^>]*\/>|[^>]*>[^<]*<\/f>)(?:<v\s*\/>|<v><\/v>)?<\/c>/g)].map(m => cellPlace(attribute(m[1], 'r'))));
      sheet.crossed = new Set(!crossedStyles.size ? [] : [...xml.matchAll(/<c\b[^>]*>/g)].filter(([t]) => crossedStyles.has(attribute(t, 's'))).map(([t]) => cellPlace(attribute(t, 'r'))));
    }
  }

  // A Word file is a zip too. Only paragraphs with a CIN or LLPIN are taken, because a contract
  // has hundreds of lines that are plain text.
  async function readWord(bytes) {
    let xml = '';
    try { xml = await (await openZip(bytes)).text('word/document.xml'); } catch { /* An old .doc, handled below */ }
    if (!xml) throw new FileProblem(`We cannot read this Word file. Save it as .docx and upload it again. ${PASTE}`);
    const signs = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
    const all = (xml.match(/<w:p\b[\s\S]*?<\/w:p>/g) || []).map(p => p
      .replace(/<w:(?:tab|br|cr)\b[^>]*\/>/g, ' ').replace(/<w:delText\b[\s\S]*?<\/w:delText>/g, '').replace(/<[^>]+>/g, '')
      .replace(/&(lt|gt|amp|quot|apos);/g, (_, n) => signs[n]).trim());
    const lines = [];
    const places = [];
    all.forEach((t, i) => { if (cellKind(t)) { lines.push(t.replace(/\s*\n\s*/g, ' ')); places.push(`paragraph ${i + 1}`); } });
    if (!lines.length) throw new FileProblem('We found no CINs or LLPINs in this Word file.');
    return { text: lines.join('\n'), places, others: all.filter(Boolean).length - lines.length };
  }

  // Gives { text } for plain text, or { sheets: [{ name, rows }] } for tables. A sheet from
  // Excel can also have hidden, hiddenRows, crossed, noAnswer and pictures.
  async function read(file) {
    if (!file.size) throw new FileProblem('This file is empty.');
    if (file.size > MAX_SIZE) throw new FileProblem(`This file is ${Math.round(file.size / 1048576)} MB. The limit is 30 MB. Split it, or keep only the CIN column.`);
    let bytes;
    try { bytes = new Uint8Array(await file.arrayBuffer()); }
    catch { throw new FileProblem('Your device could not open this file. If it is in iCloud or Google Drive, download it first. If it is open in another program, close it there.'); }
    const kind = kindOf(bytes, file.name);
    if (kind === 'pdf') throw new FileProblem(`This is a PDF. Please upload an Excel, CSV, Word or text file. ${PASTE}`);
    if (kind === 'word') return readWord(bytes);
    if (kind === 'zip') throw new FileProblem('This is a zip file. Open it first, then upload the Excel or CSV file inside it.');
    if (kind === 'numbers') throw new FileProblem('This is an Apple Numbers file. In Numbers, choose File, Export To, Excel. Then upload that file.');
    if (kind === 'link') throw new FileProblem(SHEET_LINK);
    if (kind === 'other') throw new FileProblem('We cannot read this kind of file. Please upload an Excel, CSV, Word or text file.');
    if (kind === 'text') return { text: decode(bytes) };
    try {
      if (kind === 'csv') {
        await loadTool('papaparse');
        return { sheets: [{ name: '', rows: asRows(csvRows(decode(bytes).trimEnd())) }] };
      }
      if (kind === 'excel') {
        await loadTool('read-excel-file');
        const sheets = (await readXlsxFile(file)).map(s => ({ name: s.sheet, rows: asRows(s.data) }));
        try { await lookBehind(bytes, sheets); } catch (e) { console.warn('Could not look for hidden rows', e); } // The values are still right
        return { sheets };
      }
      await loadTool('sheetjs');
      const book = XLSX.read(bytes, { type: 'array', cellDates: true, cellStyles: true });
      return { sheets: book.SheetNames.map((name, i) => ({
        name,
        rows: sheetRows(book.Sheets[name]),
        hidden: !!(book.Workbook && book.Workbook.Sheets && book.Workbook.Sheets[i] && book.Workbook.Sheets[i].Hidden),
        hiddenRows: new Set((book.Sheets[name]['!rows'] || []).map((r, k) => (r && r.hidden ? k : -1)).filter(k => k >= 0)),
      })) };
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

  // Takes the chosen columns out of the table, one number per line. `skip` holds rows to leave
  // out, and `room` is how many numbers still fit.
  function take(rows, columns, skip = new Set(), room = MAX_NUMBERS) {
    const lines = [];
    const places = [];
    let empty = 0;
    let left = 0;
    const from = Math.min(...columns.map(c => c.start));
    const cellOf = (row, col) => (col.index < 0 ? row.join(' ').trim() : row[col.index]);
    for (let r = from; r < rows.length; r++) {
      if (skip.has(r)) continue;
      if (!columns.some(col => cellOf(rows[r], col))) { empty++; continue; }
      for (const col of columns) {
        const cell = cellOf(rows[r], col);
        if (!cell || r < col.start) continue;
        if (lines.length >= room) { left++; continue; }
        lines.push(cell.replace(/\s*\n\s*/g, ', '));
        places.push({ row: r + 1, column: col.letter, index: col.index });
      }
    }
    return { text: lines.join('\n'), places, empty, left, headings: from };
  }

  // The sheets to check when a file has several: every visible one with a clear CIN or LLPIN
  // column. If there is none, the sheet with the most numbers.
  const used = s => s.columns.filter(c => s.use.includes(c.index));
  const clearSheets = sheets => sheets.filter(s => !s.hidden && used(s).some(c => c.cin || (c.llpin && NAMED.test(c.heading))));
  function pickSheets(sheets) {
    const all = clearSheets(sheets);
    if (all.length) return all.length === 1 ? sheets.indexOf(all[0]) : -1; // -1 means all of them
    const hits = s => used(s).reduce((n, c) => n + c.cin + c.llpin, 0);
    return sheets.indexOf(sheets.reduce((a, b) => (hits(b) > hits(a) ? b : a)));
  }

  return { loadTool, read, findColumns, nameColumn, take, pickSheets, clearSheets, letter, FileProblem, MAX_NUMBERS };
})();

if (typeof module === 'object') module.exports = Files;
