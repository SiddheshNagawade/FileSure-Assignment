// Run with:  node tests/run-tests.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const Checker = require('../js/checker.js');
const YEAR = 2026;
let passed = 0;
const failed = [];
const same = (name, got, want) => {
  if (JSON.stringify(got) === JSON.stringify(want)) passed++;
  else failed.push(`${name}\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`);
};

// 1. The researched test numbers, most of them real companies.
const STATUS = { valid: 'ok', warning: 'odd', invalid: 'bad', 'other-id': 'bad' };
for (const c of JSON.parse(fs.readFileSync(path.join(root, 'research/data/test-cases.json'), 'utf8')).cases) {
  const found = Checker.findNumbers(c.input);
  if (c.expect === 'ignore') { same(`"${c.input}" is skipped`, found.length, 0); continue; }
  same(`"${c.input}" is one number`, found.length, 1);
  const r = Checker.check(found[0].raw, YEAR);
  same(`"${c.input}" result`, r.status, STATUS[c.expect]);
  const first = (r.problems[0] || r.warnings[0] || {}).part;
  if (c.problem) same(`"${c.input}" reason`, first, c.problem);
  if (c.expect === 'other-id') same(`"${c.input}" is named`, r.kind, 'other-id');
}

// 2. Finding numbers in messy text.
const numbers = text => Checker.findNumbers(text).map(f => Checker.check(f.raw, YEAR).number);
const A = 'L17110MH1973PLC019786', B = 'U72900KA2008PTC046374';
same('comma', numbers(`${A}, ${B}`), [A, B]);
same('space', numbers(`${A} ${B}`), [A, B]);
same('two LLPINs', numbers('AAA-1234 AAB-1234'), ['AAA-1234', 'AAB-1234']);
same('LLPIN with a space', numbers('AAA 1234'), ['AAA-1234']);
same('tabs inside', numbers('L17110\tMH1973\tPLC019786'), [A]);
same('spaced numbers with a comma', numbers('L17110 MH1973 PLC019786; U72900 KA2008 PTC046374'), [A, B]);
same('Windows line ends', numbers(`${A}\r\n\r\n${B}\r\n`), [A, B]);
same('list numbers', numbers(`1. ${A}\n2) ${B}\n(3) AAA-1234`), [A, B, 'AAA-1234']);
same('labels', numbers(`CIN No: ${A}\nLLPIN - AAA-1234\nCIN${B}`), [A, 'AAA-1234', B]);
same('an LLPIN that starts like a label', numbers('CIN-1234\nPAN-1234\nDIN1234'), ['CIN-1234', 'PAN-1234', 'DIN-1234']);
same('hidden characters', numbers('\uFEFFL17110\u200BMH1973PLC019786\u00A0'), [A]);
same('quotes', numbers(`"${A}",`), [A]);
same('wide letters', numbers('Ｌ17110MH1973PLC019786'), [A]);
same('row with a name', numbers(`Bharat Example Ltd\t${A}\tMumbai`), [A]);
same('skipped text is reported', Checker.findNumbers(`Bharat Example Ltd\t${A}\tMumbai`)[0].extra, 'Bharat Example Ltd, Mumbai');
same('name with a comma stays one line', Checker.findNumbers('Bharat Example, Mumbai').length, 1);
same('a broken number beside a good one is kept', numbers(`${A}, AAA-123`), [A, 'AAA123']);
const text = `x\n  ${A} , aaa-12b4\n`;
same('positions point at the original text', Checker.findNumbers(text).map(f => text.slice(f.start, f.end)), ['x', A, 'aaa-12b4']);

// 3. Suggested corrections.
const fixes = raw => Checker.check(raw, YEAR).fixes.map(f => f.number);
same('letter O in the year', fixes('U72200TG2O14PTC093412'), ['U72200TG2014PTC093412']);
same('zero in the type', fixes('U68100OD20250PC048472'), ['U68100OD2025OPC048472']);
same('several swaps', fixes('LI711OMH1973P1CO19786'), [A]);
same('state CG', fixes('U58200CG2024PTC015774'), ['U58200CT2024PTC015774']);
same('state UK has two answers', fixes('U72200UK2014PTC093412'), ['U72200UR2014PTC093412', 'U72200UT2014PTC093412']);
same('LLPIN', fixes('AAA-12B4'), ['AAA-1284']);
same('LLPIN with zero', fixes('0AA-1234').length <= 1, true);
same('foreign letter', fixes('L17110МH1973PLC019786'), [A]);
same('slashes are removed', Checker.check('L/17110/MH/1973/PLC/019786', YEAR).number, A);
same('no guess for a missing digit', fixes('L17110MH1973PLC01978'), []);
same('no guess if the result is still wrong', fixes('L17110MH1O73PLC019786'), []);
same('no fix for a good number', fixes(A), []);

// 4. The reason names the right part.
const why = raw => Checker.check(raw, YEAR).problems.map(p => p.part);
same('short industry code', why('L1711MH1973PLC019786'), ['length', 'industry']);
same('first letter missing', why('17110MH1973PLC019786'), ['length', 'listing']);
same('one short, one long', why('L1711MH1973PLC0197866'), ['industry', 'registration']);
same('every problem is listed', why('X17110XX2099ABC01978A'), ['listing', 'state', 'year', 'type', 'registration']);
same('cut off', why('L17110MH')[0], 'length');

// 5. The year limit follows the visitor's date.
same('2027 is wrong in 2026', Checker.check('U62090WR2027PTC292761', 2026).status, 'bad');
same('2027 is right in 2027', Checker.check('U62090WR2027PTC292761', 2027).status, 'ok');

// 6. The page uses the same lists as the research.
same('lists are up to date', fs.readFileSync(path.join(root, 'js/lists.js'), 'utf8') === require('../tools/make-lists.js')(), true);

// 7. Nothing makes it crash.
const odd = 'AL0O1 -,;\t\n"<>&/\\😀éМ١\u200B.9Z8U';
for (let i = 0; i < 20000; i++) {
  let s = i % 2 ? A.slice(0, (Math.random() * 22) | 0) : '';
  for (let j = (Math.random() * 12) | 0; j > 0; j--) s += [...odd][(Math.random() * [...odd].length) | 0];
  try { Checker.findNumbers(s).forEach(f => Checker.check(f.raw, YEAR)); } catch (e) { failed.push(`crash on ${JSON.stringify(s)}: ${e.message}`); break; }
}
passed++;

// 8. Finding the right column in an uploaded table.
globalThis.Checker = Checker;
const Files = require('../js/files.js');
const pick = rows => {
  const { columns, use } = Files.findColumns(rows);
  const got = use.length ? Files.take(rows, columns.filter(c => use.includes(c.index))) : { text: '', places: [] };
  return [use.map(Files.letter).join(), got.text, got.places.map(p => p.column + p.row).join()];
};
same('CIN column by name', pick([['Name', 'CIN'], ['X', A], ['Y', B]]), ['B', `${A}\n${B}`, 'B2,B3']);
same('client codes shaped like LLPINs are left out', pick([['Code', 'CIN', 'LLPIN'], ['CUS1001', A, ''], ['CUS1002', '', 'AAA-1234']]), ['B,C', `${A}\nAAA-1234`, 'B2,C3']);
same('no heading', pick([[A], [B]]), ['A', `${A}\n${B}`, 'A1,A2']);
same('a wrong first number is kept', pick([['CIN'], ['not available'], [A]]), ['A', `not available\n${A}`, 'A2,A3']);
same('title above the heading', pick([['Report'], [], ['Corporate Identity Number'], [A]]), ['A', A, 'A4']);
same('nothing found', pick([['Name'], ['Example Foods']]), ['', '', '']);
same('column letters', [0, 25, 26, 701, 702].map(Files.letter), ['A', 'Z', 'AA', 'ZZ', 'AAA']);

// 9. The table behind every saved file.
const Exports = require('../js/exports.js');
const saved = (raw, fix, name = '') => Exports.row({ ...Checker.check(raw, 2026), raw, fix, name, place: 'line 1' });
const cells = raw => saved(raw).cells;
same('saved row, company', cells('U72200TG2014PTC093412').slice(0, 10), ['Line 1', '', 'U72200TG2014PTC093412', 'Valid', '', 'Company', 'Unlisted', 'Telangana', '2014', 'Private limited company']);
same('saved row, LLP', cells('AAA-1234').slice(5, 10), ['LLP', 'Not in an LLPIN', 'Not in an LLPIN', 'Not in an LLPIN', 'Limited liability partnership']);
same('saved row, suggestion', cells('U72200TG2O14PTC093412')[10], 'U72200TG2014PTC093412');
same('a corrected number keeps what was entered', saved('U72200TG2014PTC093412', { from: 'U72200TG2O14PTC093412' }).cells[11], 'U72200TG2O14PTC093412');
same('copied text cannot run as a formula', Exports.text([saved('=1+1'), saved('+91')]).split('\n').slice(1).map(l => l.split('\t')[11]), ["'=1+1", "'+91"]);
same('printed page shows code as plain text', /<img/.test(Exports.paper([saved('<img src=x>')], Exports.summary([saved('<img src=x>')], '<img src=y>', ''))), false);

// 10. Every problem on the long list still gives the result we want.
const problems = require('./problems.js');
for (const [group, cases] of problems.pasted) {
  for (const [what, input, want, more = {}] of cases) {
    const rs = Checker.checkAll(input, YEAR).results;
    same(`${group}: ${what}`, rs.map(r => r.status).join(' ') || 'none', want.replace('?', ''));
    if (more.fix) same(`${group}: ${what}, correction`, rs.some(r => r.fixes.some(f => f.number === more.fix)), true);
  }
}
for (const [what, rows, want] of problems.tables) same(`Table: ${what}`, numbers(pick(rows)[1]), want);

// 11. Fix all may only use corrections we are sure of.
const sure = raw => Checker.check(raw, YEAR).fixes.map(f => f.sure);
same('a look-alike is sure', sure('U72200TG2O14PTC093412'), [true]);
same('two answers are never sure', sure('U72200UK2014PTC093412'), [false, false]);
same('a dropped zero is not sure', sure('L17110MH1973PLC19786'), [false]);
same('a removed letter is not sure', sure('L17110MH1973PLCC019786'), [false]);

// 12. Whole lists.
const list = Checker.checkAll(`CIN\n${A}\nNA\n${A}\nU17110MH1973PLC019786`, YEAR);
same('repeats are found', list.results.map(r => r.sameAs), [undefined, 0, undefined]);
same('the same company twice is found', list.results.map(r => r.twinOf), [undefined, undefined, 0]);
same('skipped lines are kept apart', list.skipped.map(s => [s.line, s.why]), [[1, 'a heading'], [3, 'no number given']]);
const broken = 'x\nL17110MH1973\nPLC019786\ny';
same('a broken number points at both lines', Checker.findNumbers(broken).map(f => broken.slice(f.start, f.end)), ['x', 'L17110MH1973\nPLC019786', 'y']);
const nameIn = rows => { const { columns, use } = Files.findColumns(rows); return Files.nameColumn(columns, use); };
same('name column', [nameIn([['Company Type', 'Company Name', 'CIN'], ['x', 'y', A]]), nameIn([['Client', 'CIN'], ['x', A]]), nameIn([['City', 'CIN'], ['x', A]])], [1, 0, -1]);
same('the name is saved', saved(A, null, 'Example Ltd').cells[1], 'Example Ltd');

// 13. Codes and series that did not exist when the lists were made.
const later = (raw, year) => Checker.check(raw, year).status;
same('unknown state, later year', [later('U72900KB2027PTC046374', 2027), later('U72900KB2026PTC046374', 2027), later('U72900KB2027PTC046374', 2026)], ['odd', 'bad', 'bad']);
same('unknown type, later year', later('U72900KA2027XYZ046374', 2027), 'odd');
same('a known wrong code stays wrong', later('U72900MU2027PTC046374', 2027), 'bad');
same('LLPIN letters move with the years', [later('ADZ-1234', 2026), later('AEB-1234', 2027), later('AEB-1234', 2028)], ['ok', 'odd', 'ok']);
same('a foreign LLP label is accepted', later('FLLPIN: AAB-1234', 2026), 'ok');
same('a link to an online sheet is named', /Download the file as Excel/.test(JSON.stringify(Checker.check('https://docs.google.com/spreadsheets/d/x', 2026))), true);

// 14. Huge input does not freeze the page.
const start = Date.now();
for (const junk of ['A1'.repeat(500000), ' '.repeat(200000) + 'x', '..."'.repeat(50000) + 'x', `${A}\n`.repeat(10000)]) {
  Checker.findNumbers(junk).forEach(f => Checker.check(f.raw, YEAR));
}
same('huge input takes under 3 seconds', Date.now() - start < 3000, true);
same('a long line still gives up its number', numbers('word '.repeat(100) + A), [A]);

console.log(`${passed} passed, ${failed.length} failed`);
if (failed.length) { console.log('- ' + failed.join('\n- ')); process.exitCode = 1; }
