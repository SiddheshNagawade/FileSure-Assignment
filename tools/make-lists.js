// Turns the research lists into js/lists.js, which the page loads.
// Run after changing a list:  node tools/make-lists.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = name => JSON.parse(fs.readFileSync(path.join(root, 'research/data', name), 'utf8'));

function makeLists() {
  const s = read('state-codes.json');
  const t = read('company-types.json');
  const lists = {
    year: +s.checkedOn.slice(0, 4), // The lists are complete up to this year
    states: Object.fromEntries(s.codes.map(c => [c.code, { name: c.state, status: c.status, note: c.note || '' }])),
    stateMistakes: s.commonMistakes,
    types: Object.fromEntries(t.codes.map(c => [c.code, { name: c.label, short: c.short, form: c.legalForm, note: c.note || '' }])),
    typeMistakes: t.commonMistakes,
  };
  return '// Made by tools/make-lists.js from research/data. Do not edit by hand.\n' +
    'var CIN_LISTS = ' + JSON.stringify(lists, null, 1) + ';\n' +
    "if (typeof module === 'object') module.exports = CIN_LISTS;\n";
}

if (require.main === module) {
  fs.writeFileSync(path.join(root, 'js/lists.js'), makeLists());
  console.log('js/lists.js updated');
}
module.exports = makeLists;
