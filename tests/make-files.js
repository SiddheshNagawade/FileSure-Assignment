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
XLSX.CFB.utils.cfb_add(word, '/word/document.xml', Buffer.from('<w/>'));
save('letter.docx', XLSX.CFB.write(word, { type: 'buffer', fileType: 'zip' }));
console.log(fs.readdirSync(out).length + ' files made');

if (process.argv[2]) { // A large file for a speed test, saved where you say.
  const rows = [['Name', 'CIN', 'City', 'Amount']];
  for (let i = 0; i < +process.argv[3]; i++) rows.push([`Example ${i}`, clients[3 + (i % 4 === 2 ? 1 : i % 2)][3].slice(0, 15) + String(i).padStart(6, '0').slice(-6), 'Pune', i]);
  fs.writeFileSync(process.argv[2], bytes(book([['S', rows]]), 'xlsx'));
}
