// Tries every problem in problems.js on the checker and writes research/10-problem-list.md.
// Run with:  node tests/try-problems.js
const fs = require('fs');
const path = require('path');
globalThis.Checker = require('../js/checker.js');
const Files = require('../js/files.js');
const { pasted, tables, around, intro } = require('./problems.js');

const MARK = { ok: '✅ Handled', weak: '🟡 Could be better', gap: '❌ Missed', no: '🚫 Cannot be known', new: '⬜ Needs a real phone' };
const WORD = { ok: 'Valid', odd: 'Unusual', bad: 'Not valid', none: 'Skipped' };
const total = { ok: 0, weak: 0, gap: 0, no: 0, new: 0 };
const words = s => { const all = s.split(' ').map(w => WORD[w]); return all.length > 3 ? `${all.length} times ${all[0]}` : all.join(', '); };
const cut = (s, n) => ([...s].length > n ? [...s].slice(0, n).join('') + '…' : s);
const cell = s => s.replace(/\|/g, '\\|').replace(/</g, '&lt;');
const example = s => (s.trim() ? '`' + cut(s.slice(0, 200).replace(/\r\n|[\r\n\v]/g, ' ⏎ ').replace(/\t/g, ' ⇥ ').replace(/[\u0000-\u001F\u200B-\u200F\u202A-\u202E\uFEFF]/g, '·').replace(/`/g, "'"), 48).replace(/\|/g, '\\|') + '`' : '(empty)');

let n = 0;
const out = [];
const section = (name, heads) => out.push('', `## ${name}`, `| # | ${heads.join(' | ')} | State |`, `|---|${heads.map(() => '---').join('|')}|---|`);
const line = (state, ...cells) => { total[state]++; out.push(`| ${++n} | ${cells.join(' | ')} | ${MARK[state]} |`); };

for (const [name, cases] of pasted) {
  section(name, ['What happens', 'Example', 'What the page says today']);
  for (const [what, input, expected, more = {}] of cases) {
    const { results, skipped } = Checker.checkAll(input, 2026);
    const got = results.map(r => r.status).join(' ') || 'none';
    const want = expected.replace('?', '');
    const fixes = results.flatMap(r => r.fixes.map(f => f.number));
    let state = expected[0] === '?' ? 'no' : 'ok';
    let note = '';
    if (got !== want) { state = 'gap'; note = `Better: ${words(want)}`; }
    else if (more.fix && !fixes.includes(more.fix)) { state = 'weak'; note = 'No correction is offered'; }
    const said = !results.length && skipped.length ? `Listed as “${skipped[0].why}”.` : results.length === 1 ? cut([...results[0].problems, ...results[0].warnings].map(p => p.text).join(' '), 110) : '';
    const says = [`${words(got)}.`, said, fixes.length && !note.startsWith('No') ? 'Offers a correction.' : '', note && `**${note}.**`].filter(Boolean).join(' ');
    line(state, cell(what), example(input), cell(says));
  }
}

section('Tables inside an uploaded file', ['What happens', 'What the page does today']);
for (const [what, rows, want] of tables) {
  const { columns, use } = Files.findColumns(rows);
  const text = use.length ? Files.take(rows, columns.filter(c => use.includes(c.index))).text : '';
  const got = Checker.findNumbers(text).map(f => Checker.check(f.raw, 2026).number);
  const same = got.join() === want.join();
  line(same ? 'ok' : 'gap', cell(what), same ? 'Finds the right numbers' : `Takes ${got.length ? cell(got.join(', ')) : 'nothing'}. **Better: ${want.join(', ') || 'nothing'}.**`);
}

for (const [name, items] of around) {
  section(name, ['What happens', 'What we know today']);
  for (const [what, state, , how] of items) line(state, cell(what), cell(how));
}

const file = path.join(__dirname, '../research/10-problem-list.md');
const top = intro
  .replace('{total}', n).replace('{counts}', Object.keys(MARK).filter(k => total[k]).map(k => `| ${MARK[k]} | ${total[k]} |`).join('\n'));
fs.writeFileSync(file, top.trimEnd() + '\n' + out.join('\n') + '\n');
console.log(n, 'problems', total);
