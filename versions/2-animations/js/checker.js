// The rules. This file knows nothing about the page, so it can be tested alone.
//
//   findNumbers(text)  finds every number in the pasted text
//   check(raw, year)   says what one number means and what is wrong with it
//
var Checker = (function (lists) {
  const { states, stateMistakes, types } = lists;

  // The six parts of a CIN, in order. `kind` says what each character must be.
  const CIN_PARTS = [
    { key: 'listing', label: 'Listing', name: 'first letter', wrong: 'Not L or U', size: 1, kind: 'letter' },
    { key: 'industry', label: 'Industry code', name: 'industry code', wrong: 'Not 5 digits', size: 5, kind: 'digit' },
    { key: 'state', label: 'State', name: 'state code', wrong: 'Not a state code', size: 2, kind: 'letter' },
    { key: 'year', label: 'Year started', name: 'year', wrong: 'Not a valid year', size: 4, kind: 'digit' },
    { key: 'type', label: 'Company type', name: 'company type', wrong: 'Not a type code', size: 3, kind: 'letter' },
    { key: 'registration', label: 'Registration no.', name: 'registration number', wrong: 'Not 6 digits', size: 6, kind: 'digit' },
  ];
  const LLPIN_PARTS = [
    { key: 'llpin', label: 'Letters', name: 'first part', size: 3, kind: 'letter' },
    { key: 'llpin', label: 'Digits', name: 'second part', size: 4, kind: 'digit' },
  ];
  const CIN_LENGTH = 21;
  const FIRST_YEAR = 1850;        // India's first companies law
  const LAST_LLPIN_LETTERS = 'ADZ'; // LLPINs had reached ADE in November 2026

  // Characters that scans and typing often swap.
  const TO_DIGIT = { O: '0', Q: '0', I: '1', L: '1', Z: '2', S: '5', G: '6', B: '8' };
  const TO_LETTERS = { 0: ['O'], 1: ['I', 'L'], 2: ['Z'], 4: ['A'], 5: ['S'], 6: ['G'], 8: ['B'] };
  const DIGIT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  // Greek and Russian letters that look exactly like English ones.
  const FOREIGN = Object.fromEntries([...'АВЕКМНОРСТХУІЅΑΒΕΖΗΙΚΜΝΟΡΤΥΧ'].map((c, i) => [c, 'ABEKMHOPCTXYISABEZHIKMNOPTYX'[i]]));

  const isLetter = c => c >= 'A' && c <= 'Z' && c.length === 1;
  const isDigit = c => c >= '0' && c <= '9' && c.length === 1;
  const fits = (c, kind) => (kind === 'letter' ? isLetter(c) : isDigit(c));
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const nameOf = c => (isLetter(c) ? `the letter ${c}` : isDigit(c) ? `the number ${c}` : FOREIGN[c] ? `a foreign letter that only looks like ${FOREIGN[c]}` : `“${c}”`);

  // ---------- Cleaning ----------

  const HIDDEN = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;
  const LABEL = /^(CIN|LLPIN|PAN|GSTIN|DIN|FCRN)(\s+(NO|NUMBER)\b\.?)?\s*[:#=.\-\s]\s*(?=.{5,})|^CIN(?=[LU]\d{3})/;

  // Removes harmless mess and remembers what it removed.
  function tidy(raw) {
    if (/^[A-Z0-9]+$/.test(raw) && raw.length < 200) return { text: raw.replace(/^CIN(?=[LU]\d{3})/, ''), did: [] }; // Already clean
    // No real number is this long. Stopping here keeps huge junk from freezing the page.
    if (raw.trim().length > 200) return { text: raw.trim().slice(0, 200).toUpperCase() + '…', did: [] };
    const did = [];
    const step = (text, find, note) => {
      const next = text.replace(find, '');
      if (next !== text && note) did.push(note);
      return next;
    };
    let text = raw.trim().normalize('NFKC');
    text = step(text, HIDDEN, 'hidden characters removed');
    if (text !== text.toUpperCase()) did.push('small letters made capital');
    text = text.toUpperCase();
    text = step(text, /^["'“”‘’(\[<*•]+\s*(?!\d{1,4}\))|["'“”‘’)\]>.,:;]+$/g, 'punctuation removed');
    text = step(text, /^\(?\d{1,4}[.)\]]\s*(?=[A-Z])/, 'list number removed');
    text = step(text, LABEL, 'label removed');
    text = step(text, /\s+/g, 'spaces removed');
    const hyphens = /[-\u2010-\u2015\u2212]/g;
    text = step(text, hyphens, /^[A-Z]{3}[-\u2010-\u2015\u2212]\d{4}$/.test(text) ? '' : 'hyphens removed');
    return { text, did };
  }

  // ---------- Finding numbers in the pasted text ----------

  const count = (text, find) => (text.match(find) || []).length;
  const isExact = t => /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(t) || /^[A-Z]{3}\d{4}$/.test(t);
  const looksLikeCin = t =>
    (t.length >= 16 && t.length <= 27 && count(t, /\d/g) >= 8 && count(t, /[A-Z]/g) >= 2) ||
    (t.length >= 8 && t.length <= 40 && /^[LU]\d{4}/.test(t));
  const looksLikeLlpin = t => t.length >= 5 && t.length <= 9 && /\d/.test(t) && /[A-Z]/.test(t);

  const OTHER_IDS = [
    [/^F\d{5}$/, 'an FCRN', 'the number of a foreign company with an office in India'],
    [/^\d{8}$/, 'a DIN', 'the number of a company director'],
    [/^[A-Z]{5}\d{4}[A-Z]$/, 'a PAN', 'a tax number'],
    [/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]{3}$/, 'a GSTIN', 'a GST registration number'],
  ];
  const otherId = t => OTHER_IDS.find(([shape]) => shape.test(t));

  function findNumbers(text) {
    const found = [];
    let lineStart = 0;
    text.split('\n').forEach((line, i) => {
      if (tidy(line).text) {
        for (const n of readLine(line)) {
          found.push({ raw: n.raw, extra: n.extra, line: i + 1, start: lineStart + n.start, end: lineStart + n.start + n.raw.length });
        }
      }
      lineStart += line.length + 1;
    });
    return found;
  }

  // One line usually holds one number, but it can hold several, or a name as well.
  function readLine(line) {
    const piece = (raw, at) => ({ raw: raw.trim(), start: at + raw.search(/\S/), extra: '' });
    if (isExact(tidy(line).text)) return [piece(line, 0)];

    const found = [];
    const rest = [];
    for (const m of line.matchAll(/[^,;|\t]+/g)) {
      const t = tidy(m[0]).text;
      if (!t) continue;
      if (isExact(t) || (t.length === CIN_LENGTH && looksLikeCin(t))) { found.push(piece(m[0], m.index)); continue; }
      const words = [...m[0].matchAll(/\S+/g)];
      const good = words.filter(w => { const x = tidy(w[0]).text; return isExact(x) || (x.length >= 16 && looksLikeCin(x)); });
      if (good.length) {
        good.forEach(w => found.push(piece(w[0], m.index + w.index)));
        rest.push(words.filter(w => !good.includes(w)).map(w => w[0]).join(' '));
      } else if (looksLikeCin(t) || looksLikeLlpin(t) || otherId(t)) found.push(piece(m[0], m.index));
      else rest.push(m[0].trim());
    }
    if (!found.length) return [piece(line, 0)];
    // Never drop text without saying so. List numbers and labels are not worth a note.
    found[0].extra = rest.filter(r => r && !/^(\(?\d{1,4}[.)]?|CIN|LLPIN|CIN:|LLPIN:|[-–:]+)$/i.test(r)).join(', ');
    return found;
  }

  // ---------- Splitting a number into its parts ----------

  const cutBySize = (text, parts) => { let at = 0; return parts.map(p => text.slice(at, (at += p.size))); };
  const misfits = (pieces, parts) => pieces.reduce((n, piece, i) => n + [...piece].filter(c => !fits(c, parts[i].kind)).length, 0);

  // A missing or extra character shifts everything after it. Then it is better to
  // cut where letters and digits change, which shows the part with the wrong size.
  function cutCin(text) {
    const m = text.match(/^([A-Z]*)(\d+)([A-Z]+)(\d+)([A-Z]+)(\d+)$/);
    const byChange = m && m.slice(1);
    if (text.length !== CIN_LENGTH) return byChange;
    const bySize = cutBySize(text, CIN_PARTS);
    const wrongSizes = byChange ? byChange.filter((p, i) => p.length !== CIN_PARTS[i].size).length : Infinity;
    return misfits(bySize, CIN_PARTS) <= wrongSizes ? bySize : byChange;
  }

  // ---------- Checking ----------

  // Checks size and kind of characters. Returns the problem, or null.
  function shapeProblem(piece, part, at) {
    const need = part.size === 1 ? 'L (listed) or U (unlisted)' : plural(part.size, part.kind);
    if (!piece) return { text: `The ${part.name} is missing. It must be ${need}.`, marks: [] };
    if (piece.length !== part.size) {
      return { text: `The ${part.name} has ${plural(piece.length, part.kind)}. It needs ${part.size}.`, marks: range(at, piece.length) };
    }
    const wrong = [...piece].map((c, i) => [c, at + i]).filter(([c]) => !fits(c, part.kind));
    if (!wrong.length) return null;
    const marks = wrong.map(w => w[1]);
    if (wrong.length > 2) return { text: `The ${part.name} is ${piece}. It must be ${need}.`, marks };
    const text = wrong.map(([c, i]) => {
      const guess = part.kind === 'digit' && TO_DIGIT[c];
      return `Character ${i + 1} is ${nameOf(c)}. ` + (guess ? `Did you mean ${DIGIT_WORDS[guess]}?` : FOREIGN[c] ? 'Use the English one.' : `It should be a ${part.kind}.`);
    }).join(' ');
    return { text, marks };
  }
  const range = (from, size) => Array.from({ length: size }, (_, i) => from + i);

  // Checks what each well-formed part of a CIN says.
  const MEANING = {
    listing: c => ({ L: 'Listed', U: 'Unlisted' }[c]) || { bad: `The first letter is ${c}. It must be L (listed) or U (unlisted).` },
    industry: () => 'Business activity',
    state: c => {
      if (states[c]) return states[c].name;
      const right = stateMistakes[c];
      return { bad: right ? `${c} is not used in CINs. ${states[right[0]].name} is ${right.join(' or ')}.` : `${c} is not a state code.` };
    },
    year: (c, thisYear) => {
      if (+c > thisYear) return { bad: `The year ${c} is in the future.` };
      if (+c < FIRST_YEAR) return { bad: `The year ${c} is too early. Company registration in India began in ${FIRST_YEAR}.` };
      return c;
    },
    type: c => (types[c] ? types[c].name : { bad: `${c} is not a company type code.` }),
    registration: c => c,
  };

  function judgeCin(text, thisYear) {
    const r = { kind: 'cin', number: text, parts: [], problems: [], warnings: [], info: [] };
    if (text.length !== CIN_LENGTH) {
      const gap = Math.abs(CIN_LENGTH - text.length);
      const word = text.length < CIN_LENGTH ? 'missing' : 'too many';
      r.problems.push({ part: 'length', text: `${plural(gap, 'character')} ${word}. It has ${text.length}, and a CIN needs ${CIN_LENGTH}.`, marks: [] });
    }
    const pieces = cutCin(text);
    if (!pieces) return finish(r);

    let at = 0;
    const known = {};
    pieces.forEach((piece, i) => {
      const part = CIN_PARTS[i];
      let problem = shapeProblem(piece, part, at);
      let meaning = '';
      if (!problem) {
        meaning = MEANING[part.key](piece, thisYear);
        if (meaning.bad) problem = { text: meaning.bad, marks: range(at, piece.length) };
        else known[part.key] = piece;
      }
      if (problem) r.problems.push({ part: part.key, ...problem });
      r.parts.push({ label: part.label, text: piece, at, meaning: problem ? part.wrong : meaning, bad: !!problem });
      at += piece.length;
    });

    const { listing, state, year, type, registration } = known;
    // `text` is the short line on the row, `more` is added when the row is open.
    const warn = (part, text, more = '') => r.warnings.push({ part, text, more });
    if (listing === 'L' && (type === 'NPL' || (type && types[type].form === 'private'))) {
      warn('listing', 'It says listed, but this type of company is normally unlisted.');
    }
    if (type === 'OPC' && +year < 2014) warn('type', `It says ${year}, but this type began in 2014.`, 'That is possible only if the company changed its type later.');
    if (registration === '000000') warn('registration', 'The registration number is all zeros.');
    if (state && states[state].status === 'new-2026') {
      if (+year < 2026) warn('state', `It says ${year}, but the code ${state} began in 2026.`, `${states[state].name} started using ${state} in February 2026.`);
      else r.info.push(`${state} is a newer ${states[state].name} code, used since February 2026.`);
    }
    if (type === 'PLC' && listing === 'U') r.info.push('Public limited does not mean listed. This one is not on a stock exchange.');
    if (type === 'FLC') r.info.push('FLC is very rare, and sources disagree on its meaning.');

    r.company = {
      listing: listing ? MEANING.listing(listing) : '', state: state ? states[state].name : '',
      year: year || '', type: type ? types[type].short : '',
    };
    return finish(r);
  }

  function judgeLlpin(text) {
    const r = { kind: 'llpin', number: text, parts: [], problems: [], warnings: [], info: [] };
    const m = text.match(/^([A-Z]*)(\d*)$/);
    const pieces = text.length === 7 ? cutBySize(text, LLPIN_PARTS) : m && m.slice(1);
    if (text.length !== 7) {
      const has = m ? `It has ${plural(m[1].length, 'letter')} and ${plural(m[2].length, 'digit')}` : `It has ${text.length} characters`;
      r.problems.push({ part: 'llpin', text: `${has}. An LLPIN has 3 letters and then 4 digits.`, marks: [] });
    }
    let at = 0;
    (pieces || []).forEach((piece, i) => {
      const problem = shapeProblem(piece, LLPIN_PARTS[i], at);
      if (problem && text.length === 7) r.problems.push({ part: 'llpin', ...problem });
      r.parts.push({ label: LLPIN_PARTS[i].label, text: piece, at, meaning: problem ? 'Not correct' : ['Batch', 'Position in the batch'][i], bad: !!problem });
      at += piece.length;
    });
    if (!r.problems.length) {
      r.number = `${pieces[0]}-${pieces[1]}`;
      if (pieces[0] > LAST_LLPIN_LETTERS) {
        r.warnings.push({ part: 'llpin', text: `${pieces[0]} looks too new.`, more: 'LLPINs are given out in order, and had reached ADE in November 2026.' });
      }
    }
    return finish(r);
  }

  function finish(r) {
    r.status = r.problems.length ? 'bad' : r.warnings.length ? 'odd' : 'ok';
    return r;
  }

  function judge(text, thisYear) {
    const single = (kind, problem) => finish({ kind, number: text, parts: [], problems: [{ part: kind, text: problem, marks: [] }], warnings: [], info: [] });
    if (/^[A-Z]{3}\d{4}$/.test(text)) return judgeLlpin(text);
    const other = otherId(text);
    if (other) return single('other-id', `This looks like ${other[1]}, ${other[2]}. Not a CIN or LLPIN.`);
    if (looksLikeCin(text)) return judgeCin(text, thisYear);
    if (looksLikeLlpin(text)) return judgeLlpin(text);
    return single('unrecognised', 'Not a CIN (21 characters) or an LLPIN (7).');
  }

  // ---------- Suggesting a correction ----------

  // Swaps look-alike characters and known wrong state codes. A suggestion is given
  // only if the corrected number passes every check. The visitor decides, never us.
  function suggest(text, thisYear) {
    const base = [...text].map(c => FOREIGN[c] || c).join('').replace(/[^A-Z0-9]/g, '');
    const parts = base.length === CIN_LENGTH ? CIN_PARTS : base.length === 7 ? LLPIN_PARTS : null;
    if (!parts) return [];
    const kinds = parts.flatMap(p => Array(p.size).fill(p.kind));
    let options = [''];
    for (let i = 0; i < base.length; i++) {
      const c = base[i];
      const next = fits(c, kinds[i]) ? [c] : kinds[i] === 'digit' ? [TO_DIGIT[c]].filter(Boolean) : TO_LETTERS[c] || [];
      options = options.flatMap(o => next.map(n => o + n));
      if (!options.length || options.length > 64) return [];
    }
    if (parts === CIN_PARTS) {
      options = options.flatMap(o => (stateMistakes[o.slice(6, 8)] || [o.slice(6, 8)]).map(s => o.slice(0, 6) + s + o.slice(8)));
    }
    const passed = options.filter(o => o !== text).map(o => judge(o, thisYear)).filter(r => r.status !== 'bad');
    const best = passed.some(r => r.status === 'ok') ? passed.filter(r => r.status === 'ok') : passed;
    return best.length > 3 ? [] : best.map(r => ({ number: r.number, change: describeChange(text, r.number.replace('-', '')) }));
  }

  function describeChange(from, to) {
    if (from.length !== to.length) return 'Removed characters that do not belong.';
    const changes = [];
    for (let i = 0; i < from.length; i++) {
      if (from[i] === to[i]) continue;
      if (FOREIGN[from[i]] === to[i]) changes.push(`replaced a foreign letter that only looks like ${to[i]} at character ${i + 1}`);
      else if (isLetter(from[i]) && isLetter(to[i])) { changes.push(`changed the state code from ${from.slice(6, 8)} to ${to.slice(6, 8)}`); i = 7; }
      else changes.push(`changed ${nameOf(from[i])} to ${isDigit(to[i]) ? DIGIT_WORDS[to[i]] : nameOf(to[i])} at character ${i + 1}`);
    }
    const text = changes.join(', and ') + '.';
    return text[0].toUpperCase() + text.slice(1);
  }

  // ---------- The one function the page calls for each number ----------

  function check(raw, thisYear = new Date().getFullYear()) {
    const { text, did } = tidy(raw);
    const result = judge(text, thisYear);
    result.raw = raw;
    result.text = text;
    result.cleaned = did;
    result.fixes = result.status === 'bad' ? suggest(text, thisYear) : [];
    return result;
  }

  return { findNumbers, check, tidy };
})(typeof CIN_LISTS === 'object' ? CIN_LISTS : require('./lists.js'));

if (typeof module === 'object') module.exports = Checker;
