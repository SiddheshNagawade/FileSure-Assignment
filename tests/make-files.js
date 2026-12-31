// Makes the sample files in tests/files.  Run with:  node tests/make-files.js
const fs = require('fs');
const path = require('path');
const XLSX = require('../lib/sheetjs.js');
const out = path.join(__dirname, 'files');
fs.mkdirSync(out, { recursive: true });
const save = (name, data) => fs.writeFileSync(path.join(out, name), data);
const book = sheets => {
  const b = XLSX.utils.book_new();
  for (const [name, rows, origin] of sheets) XLSX.utils.book_append_sheet(b, XLSX.utils.aoa_to_sheet(rows, { origin: origin || 'A1' }), name);
  return b;
};
const bytes = (b, bookType) => XLSX.write(b, { type: 'buffer', bookType });

const clients = [
  ['Client list, December 2026'],
  [],
  ['Sr', 'Client code', 'Company', 'CIN', 'LLPIN', 'State'],
  [1, 'CUS1001', 'Example Textiles', 'L17110MH1973PLC019786', '', 'Maharashtra'],
  [2, 'CUS1002', 'Example Software', 'U72200TG2O14PTC093412', '', 'Telangana'],
  [3, 'CUS1003', 'Example Partners', '', 'ADE-0199', 'Delhi'],
  [4, 'CUS1004', 'Example Foods', 'U58200CG2024PTC015774', '', 'Chhattisgarh'],
  [5, 'CUS1005', 'Example Oil', 'l74899dl1993goi054155 ', '', 'Delhi'],
  [6, 'CUS1006', 'Example Solo', 'U72900KA1995OPC018250', '', 'Karnataka'],
];
save('clients.xlsx', bytes(book([['Notes', [['Prepared by the accounts team']]], ['Clients', clients]]), 'xlsx'));
save('clients-old.xls', bytes(book([['Clients', clients]]), 'biff8'));
save('clients.ods', bytes(book([['Clients', clients]]), 'ods'));
save('starts-at-c5.xlsx', bytes(book([['Sheet1', [['CIN'], ['L17110MH1973PLC019786'], ['L17110MH1973PLC01978']], 'C5']]), 'xlsx'));
save('starts-at-c5.xls', bytes(book([['Sheet1', [['CIN'], ['L17110MH1973PLC019786'], ['L17110MH1973PLC01978']], 'C5']]), 'biff8'));
save('no-numbers.xlsx', bytes(book([['Sheet1', [['Name', 'City'], ['Example Foods', 'Raipur']]]]), 'xlsx'));
save('two-sheets.xlsx', bytes(book([['Old', [['CIN'], ['L17110MH1973PLC019786']]], ['New', [['CIN'], ['U62090WR2026PTC292761'], ['L74899DL1993GOI054155']]]]), 'xlsx'));
save('commas.csv', 'Name,CIN,City\r\n"Example, Mills Ltd",L17110MH1973PLC019786,Mumbai\r\n"Example ""Best"" Foods",U58200CT2024PTC015774,Raipur\r\n');
save('semicolons.csv', 'Name;CIN\nExample Mills;L17110MH1973PLC019786\n');
save('only-numbers.csv', 'L17110MH1973PLC019786\nADE-0199\n');
save('unicode.csv', Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from('CIN\tName\r\nL17110MH1973PLC019786\tउदाहरण\r\n', 'utf16le')]));
save('list.txt', '1. L17110MH1973PLC019786\r\n2. ADE-0199\r\n');
save('web-page.xls', '<html><body><table><tr><th>CIN</th></tr><tr><td>L17110MH1973PLC019786</td></tr></table></body></html>');
save('empty.csv', '');
save('blank.xlsx', bytes(book([['Sheet1', [['']]]]), 'xlsx'));
save('not-really.xlsx', bytes(book([['S', [['CIN']]]]), 'xlsx').subarray(0, 900));
save('letter.pdf', '%PDF-1.4\n%fake');
save('photo.xlsx', Buffer.from([0x89, 0x50, 0x4E, 0x47, 0, 1, 2, 3, 4, 5]));
const locked = XLSX.CFB.utils.cfb_new();
XLSX.CFB.utils.cfb_add(locked, '/EncryptedPackage', Buffer.alloc(64));
XLSX.CFB.utils.cfb_add(locked, '/EncryptionInfo', Buffer.alloc(64));
save('locked.xlsx', XLSX.CFB.write(locked, { type: 'buffer' }));
const word = XLSX.CFB.utils.cfb_new();
const para = (...runs) => `<w:p><w:r>${runs.map(t => `<w:t xml:space="preserve">${t}</w:t>`).join('</w:r><w:r>')}</w:r></w:p>`;
XLSX.CFB.utils.cfb_add(word, '/word/document.xml', Buffer.from(`<w:document><w:body>${para('This agreement is made on 1 December 2026 between')}${para('Example Mills Ltd (CIN: L17110MH', '1973PLC019786), and')}${para('')}${para('Example Partners LLP &amp; Co, LLPIN ADE-0199.')}</w:body></w:document>`));
save('letter.docx', XLSX.CFB.write(word, { type: 'buffer', fileType: 'zip' }));
// Things a person cannot see at once.
const A = 'L17110MH1973PLC019786', B = 'U72900KA2008PTC046374', C = 'U72200TG2014PTC093412', D = 'L74899DL1993GOI054155';
const behind = book([
  ['April', [['Name', 'CIN'], ['Example One', A], ['Example Two', B], ['Example Three', C]]],
  ['May', [['CIN', 'Party', 'Amount', 'Code'], [D, 'Example Four', 1500, '007']]],
  ['Old', [['CIN'], ['U62090WR2026PTC292761']]],
]);
behind.Sheets.April['!rows'] = [{}, {}, { hidden: true }];
behind.Workbook = { Sheets: [{}, {}, { Hidden: 1 }] };
save('hidden.xlsx', bytes(behind, 'xlsx'));
save('hidden.xlsb', bytes(behind, 'xlsb'));
save('macros.xlsm', bytes(book([['S', [['CIN'], [A]]]]), 'xlsm'));
const joined = book([['S', [['Name', 'CIN'], ['Example Group', A], ['', B]]]]);
joined.Sheets.S['!merges'] = [XLSX.utils.decode_range('A2:A3')];
joined.Sheets.S.B2.c = [{ a: 'Someone', t: 'Please check this one' }];
joined.Sheets.S.B3.l = { Target: 'https://example.com/' };
save('merged-comment-link.xlsx', bytes(joined, 'xlsx'));
// Changes text files inside an .xlsx, for things the writer cannot make.
const change = (data, edits, add = {}) => {
  const zip = XLSX.CFB.read(data, { type: 'buffer' });
  for (const [name, edit] of Object.entries(edits)) {
    const part = XLSX.CFB.find(zip, name);
    const text = edit(Buffer.from(part.content).toString());
    part.content = Buffer.from(text);
    part.size = part.content.length;
  }
  for (const [name, content] of Object.entries(add)) XLSX.CFB.utils.cfb_add(zip, name, content);
  return XLSX.CFB.write(zip, { type: 'buffer', fileType: 'zip' });
};
const plain = bytes(book([['S', [['Name', 'CIN'], ['Example One', A], ['Example Two', B]]]]), 'xlsx');
save('crossed-out.xlsx', change(plain, {
  '/xl/styles.xml': t => t.replace(/<fonts count="\d+">([\s\S]*?)<\/fonts>/, '<fonts count="2">$1<font><strike/><sz val="12"/><name val="Calibri"/></font></fonts>').replace(/<cellXfs count="\d+">([\s\S]*?)<\/cellXfs>/, '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0"/></cellXfs>'),
  '/xl/worksheets/sheet1.xml': t => t.replace(/<c r="B3"/, '<c r="B3" s="1"'),
}));
save('no-answers.xlsx', change(plain, { '/xl/worksheets/sheet1.xml': t => t.replace(/<c r="B3"[^>]*>[\s\S]*?<\/c>/, '<c r="B3"><f>A3&amp;"x"</f></c>') }));
save('picture-inside.xlsx', change(bytes(book([['S', [['Certificate']]]]), 'xlsx'), {}, { '/xl/media/image1.png': Buffer.from([0x89, 0x50, 0x4E, 0x47]) }));
save('broken-quotes.csv', `Name,CIN\nExample "Best Foods,${A}\n"Example Mills,${B}\nExample Oil,${D}\n`);
const zipOf = (name, text) => { const z = XLSX.CFB.utils.cfb_new(); XLSX.CFB.utils.cfb_add(z, name, Buffer.from(text)); return XLSX.CFB.write(z, { type: 'buffer', fileType: 'zip' }); };
save('files.zip', zipOf('/list.csv', 'CIN'));
save('apple.numbers', zipOf('/Index/Document.iwa', 'x'));
save('sheet.gsheet', '{"doc_id":"example"}');
save('hindi.csv', `Name,CIN\nशर्मा फूड्स प्राइवेट लिमिटेड,${A}\nதமிழ் நிறுவனம்,${B}\nExample Oil,${D}\n`);
console.log(fs.readdirSync(out).length + ' files made');

if (process.argv[2]) { // A large file for a speed test, saved where you say.
  const rows = [['Name', 'CIN', 'City', 'Amount']];
  for (let i = 0; i < +process.argv[3]; i++) rows.push([`Example ${i}`, clients[3 + (i % 4 === 2 ? 1 : i % 2)][3].slice(0, 15) + String(i).padStart(6, '0').slice(-6), 'Pune', i]);
  fs.writeFileSync(process.argv[2], bytes(book([['S', rows]]), 'xlsx'));
}
