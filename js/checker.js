// The rules. This file knows nothing about the page, so it can be tested alone.
//
//   findNumbers(text)  finds every number in the pasted text
//   check(raw, year)   says what one number means and what is wrong with it
//   checkAll(text, year)  does both for a whole list, and compares the numbers
//
var Checker = (function (lists) {
  const { states, stateMistakes, types, typeMistakes, year: listYear } = lists;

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

  // LLPIN letters go up in order: AAA, AAB and so on. They had reached ADE in November 2026
  // and moved about 13 steps a year. So the limit is ADZ for 2026 and 2027, then 14 more each year.
  const letterNumber = s => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 65, 0);
  const lastLetters = thisYear => letterNumber('ADZ') + 14 * Math.max(0, thisYear - 2027);

  // Characters that scans and typing often swap.
  const TO_DIGIT = { O: '0', Q: '0', I: '1', L: '1', Z: '2', S: '5', G: '6', B: '8', T: '7', '|': '1', '!': '1', $: '5' };
  const TO_LISTING = { I: 'L', 1: 'L', '|': 'L', '!': 'L', V: 'U', 0: 'U' };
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
  const LABEL = /^(CIN|F?LLPIN|PAN|GSTIN|DIN|FCRN)(\s+(NO|NUMBER)\b\.?)?\s*[:#=.\-\s]\s*(?=.{5,})|^CIN(?=[LU]\d{3})/;

  // Digits of Indian and Arabic scripts. Each script keeps its ten digits in a row.
  const SCRIPT_ZEROS = [0x660, 0x6F0, 0x966, 0x9E6, 0xA66, 0xAE6, 0xB66, 0xBE6, 0xC66, 0xCE6, 0xD66];
  const plainDigits = text => text.replace(/[\u0660-\u0D6F]/g, c => {
    const zero = SCRIPT_ZEROS.find(z => c.charCodeAt(0) >= z && c.charCodeAt(0) < z + 10);
    return zero ? String(c.charCodeAt(0) - zero) : c;
  });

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
    if (plainDigits(text) !== text) { text = plainDigits(text); did.push('Indian digits changed to 0 to 9'); }
    text = step(text, HIDDEN, 'hidden characters removed');
    if (text !== text.toUpperCase()) did.push('small letters made capital');
    text = text.toUpperCase();
    text = step(text, /^["'“”‘’(\[<*•]+\s*(?!\d{1,4}\))|["'“”‘’)\]>.,:;]+$/g, 'punctuation removed');
    text = step(text, /^\(?\d{1,4}[.)\]]\s*(?=[A-Z])/, 'list number removed');
    text = step(text, LABEL, 'label removed');
    text = step(text, /\s+/g, 'spaces removed');
    const hyphens = /[-\u2010-\u2015\u2212]/g;
    text = step(text, hyphens, /^[A-Z]{3}[-\u2010-\u2015\u2212]\d{4}$/.test(text) ? '' : 'hyphens removed');
    const joined = text.replace(/[._/\\]/g, '');
    if (joined !== text && isExact(joined)) { text = joined; did.push('dots, slashes or underscores removed'); }
    return { text, did };
  }

  // ---------- Finding numbers in the pasted text ----------

  const count = (text, find) => (text.match(find) || []).length;
  const isExact = t => /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(t) || /^[A-Z]{3}\d{4}$/.test(t);
  const looksLikeCin = t =>
    (t.length >= 16 && t.length <= 27 && count(t, /\d/g) >= 8 && count(t, /[A-Z]/g) >= 2) ||
    (t.length >= 8 && t.length <= 40 && /^[LU]\d{4}/.test(t));
  const looksLikeLlpin = t => t.length >= 5 && t.length <= 9 && /\d/.test(t) && /[A-Z]/.test(t) && /^[^\s:;=<>()@&%]+$/.test(t) &&
    (t.length !== 7 || misfits(cutBySize(t, LLPIN_PARTS), LLPIN_PARTS) <= 2 || SWAPPED_LLPIN.test(t));
  const SWAPPED_LLPIN = /^\d{4}[A-Z]{3}$/;

  const OTHER_IDS = [
    [/^F\d{5}$/, 'an FCRN', 'the number of a foreign company with an office in India'],
    [/^\d{8}$/, 'a DIN', 'the number of a company director'],
    [/^[A-Z]{5}\d{4}[A-Z]$/, 'a PAN', 'a tax number'],
    [/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]{3}$/, 'a GSTIN', 'a GST registration number'],
    [/^[A-Z]{4}\d{5}[A-Z]$/, 'a TAN', 'a number for tax deducted at source'],
    [/^UDYAM[A-Z]{2}\d{9}$/, 'a Udyam number', 'the registration of a small business'],
    [/^\d{8}(?=(?:\d*[A-Z]){3})[A-Z0-9]{10}$/, 'a UDIN', 'the number of a certificate signed by a CA'],
    [/^(?=.{9}$)[A-Z]{1,2}\d{7,8}$/, 'an SRN', 'the receipt number of a form filed with the ministry'],
    [/^DIPP\d{4,7}$/, 'a Startup India number', 'given to recognised startups'],
    [/^IN[A-Z0-9]{9}\d$/, 'an ISIN', 'the number of a share or bond'],
    [/^[A-Z]{4}0[A-Z0-9]{6}$/, 'an IFSC', 'the code of a bank branch'],
    [/^335800[A-Z0-9]{12}\d\d$/, 'an LEI', 'a number that banks use for large borrowers'],
    [/^\d{12}$/, 'an Aadhaar or bank account number', 'which is private. Please remove it from the list'],
  ];
  const otherId = t => OTHER_IDS.find(([shape]) => shape.test(t));

  // Lines that hold no number, only a heading, a total or "NA". They are not mistakes,
  // so they are listed apart and not counted as "Not valid".
  const HEADING_WORDS = /^(SR|SL|S|NO|NOS|NUMBER|NUMBERS|NAME|NAMES|OF|THE|AND|OR|COMPANY|COMPANIES|CLIENT|CLIENTS|CIN|CINS|LLP|LLPS|LLPIN|LLPINS|CODE|ID|IDS|CORPORATE|IDENTITY|IDENTIFICATION|LIMITED|LIABILITY|PARTNERSHIP|LIST|STATUS|STATE|CITY|TYPE|YEAR|PAN|GSTIN|REMARKS|OLD|NEW)$/;
  const NOT_LINES = [
    [/^(#(N\/A|REF!|VALUE!|NAME\?|NULL!|DIV\/0!|NUM!)|#{3,})$/, 'an Excel error'],
    [/^((CIN|LLPIN)\s*[:-]?\s*)?(N\.?\s?A\.?|N\/A|NIL|NONE|NULL|NAN|UNDEFINED|UNKNOWN|TBD|TBC|0|\?+|X{2,3}|PENDING|AWAITED|(NOT\s+)?(AVAILABLE|APPLICABLE|KNOWN|GIVEN|PROVIDED|ALLOTTED)|APPLIED(\s+FOR)?)$/, 'no number given'],
    [/^((GRAND|SUB)[\s-]*)?TOTAL\b.{0,40}$/, 'a total'],
    [/^PAGE\s*\d+(\s*(OF|\/)\s*\d+)?$/, 'a page number'],
  ];
  function notANumber(line) {
    const t = line.trim().replace(/^["'(]+|["'),;]+$/g, '').toUpperCase();
    if (!t || t.length > 120) return '';
    const words = t.replace(/C\.I\.N\.?/g, 'CIN').split(/[^A-Z]+/).filter(Boolean);
    if (!/\d/.test(t) && words.length && words.every(w => HEADING_WORDS.test(w))) return 'a heading';
    const kind = NOT_LINES.find(([shape]) => shape.test(t));
    return kind ? kind[1] : '';
  }

  // Finds every number in the text. The lines that hold none are in `.skipped`.
  function findNumbers(text) {
    const found = [];
    found.skipped = [];
    const lines = text.split('\n');
    let at = 0;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const more = brokenOver(lines, i);
      const raw = more ? lines.slice(i, i + more + 1).join('\n') : line;
      const why = more ? '' : notANumber(line);
      if (why) found.skipped.push({ line: i + 1, text: line.trim(), why });
      else if (tidy(line).text) {
        for (const n of more ? [piece(raw, 0)] : readLine(line)) {
          found.push({ raw: n.raw, extra: n.extra, line: i + 1, start: at + n.start, end: at + n.start + n.raw.length });
        }
      }
      at += raw.length + 1;
      i += more;
    }
    return found;
  }

  // PDFs often break one CIN over two or more lines. Returns how many extra lines belong to it.
  function brokenOver(lines, i) {
    let text = lines[i].trim();
    if (!/^[A-Za-z0-9 -]{1,20}$/.test(text)) return 0;
    for (let k = 1; k <= 5 && i + k < lines.length; k++) {
      const next = lines[i + k].trim();
      if (!/^[A-Za-z0-9 -]{1,20}$/.test(next)) return 0;
      text += next;
      if (text.length > 40) return 0;
      const t = tidy(text).text;
      if (t.length === CIN_LENGTH && isExact(t)) return k;
    }
    return 0;
  }

  const piece = (raw, at) => ({ raw: raw.trim(), start: at + raw.search(/\S/), extra: '' });

  // A complete CIN inside other text, such as a web address or a file name. Its parts may
  // be spaced out. Nothing may touch it that could make it longer, except another CIN.
  const GAP = '[\\s._/\\-\\u2010-\\u2015]*';
  const INSIDE = new RegExp(['[LU]', '\\d{5}', '[A-Z]{2}', '\\d{4}', '[A-Z]{3}', '\\d{6}'].join(GAP) + '(?![A-Z0-9])|[LU]\\d{5}[A-Z]{2}\\d{4}[A-Z]{3}\\d{6}(?=[LU]\\d{5}[A-Z]{2}\\d{4})', 'g');
  const EDGE = /[\s,;|]/;

  // One line usually holds one number, but it can hold several, or a name as well.
  function readLine(line) {
    if (isExact(tidy(line).text)) return [piece(line, 0)];
    // A bar or a dollar sign can be a misread 1 or 5.
    if (/[|!$]/.test(line) && isExact(tidy(line.replace(/[|!]/g, '1').replace(/\$/g, '5')).text)) return [piece(line, 0)];

    const found = [];
    const rest = []; // [where, text]
    let left = line;
    let last = 0;
    for (const m of line.replace(/[a-z]/g, c => c.toUpperCase()).matchAll(INSIDE)) {
      let from = m.index;
      let to = from + m[0].length;
      if (from !== last && /[A-Za-z0-9]/.test(line[from - 1] || '')) continue;
      found.push(piece(line.slice(from, to), from));
      // Text that touches the number, such as "https://…/", goes with it.
      const inner = [from, to];
      while (from > last && !EDGE.test(line[from - 1])) from--;
      while (to < line.length && !EDGE.test(line[to]) && !/^[LU]\d{5}[A-Z]{2}\d{4}/i.test(line.slice(to))) to++;
      rest.push([from, line.slice(from, inner[0])], [inner[1], line.slice(inner[1], to)]);
      left = left.slice(0, from) + ';'.repeat(to - from) + left.slice(to);
      last = to;
    }

    for (const m of left.matchAll(/[^,;|\t]+/g)) {
      const t = tidy(m[0]).text;
      if (!t) continue;
      if (isExact(t) || (t.length === CIN_LENGTH && looksLikeCin(t))) { found.push(piece(m[0], m.index)); continue; }
      const words = [...m[0].matchAll(/\S+/g)];
      const good = words.filter(w => { const x = tidy(w[0]).text; return isExact(x) || (x.length >= 16 && looksLikeCin(x)); });
      if (good.length) {
        good.forEach(w => found.push(piece(w[0], m.index + w.index)));
        rest.push([m.index, words.filter(w => !good.includes(w)).map(w => w[0]).join(' ')]);
      } else if (looksLikeCin(t) || looksLikeLlpin(t) || otherId(t)) found.push(piece(m[0], m.index));
      else rest.push([m.index, m[0].trim()]);
    }
    if (!found.length) {
      const llpin = line.match(/(?:^|[^A-Za-z0-9-])([A-Za-z]{3}-?\d{4})(?![A-Za-z0-9-])/); // An LLPIN inside a web address
      if (!llpin || /\s/.test(line.trim())) return [piece(line, 0)];
      found.push(piece(llpin[1], llpin.index + llpin[0].length - llpin[1].length));
    }
    found.sort((a, b) => a.start - b.start);
    // Never drop text without saying so. List numbers, labels and web page code are not worth a note.
    found[0].extra = rest.sort((a, b) => a[0] - b[0])
      .map(r => r[1].replace(/<[^>]*>?/g, '').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.)]+$/gu, ''))
      .filter(r => r && !/^(\(?\d{1,4}[.)]?|\.?0|[A-Z][.)]|CIN|LLPIN|CIN\W*|LLPIN\W*|(CIN|LLPIN)\s*(NO|NUMBER)\W*|FORMERLY|AND|\W+)$/i.test(r)).join(', ');
    return found;
  }

  // ---------- Splitting a number into its parts ----------

  const cutBySize = (text, parts) => { let at = 0; return parts.map(p => text.slice(at, (at += p.size))); };
  const misfits = (pieces, parts) => pieces.reduce((n, piece, i) => n + [...piece].filter(c => !fits(c, parts[i].kind)).length, 0);

  // A missing or extra character shifts everything after it. Then it is better to
  // cut where letters and digits change, which shows the part with the wrong size.
  function cutCin(text) {
    if (isLetter(text[CIN_LENGTH] || '') && isExact(text.slice(0, CIN_LENGTH))) return cutBySize(text, CIN_PARTS); // Extra text at the end
    // Exactly one part left out: the rest still fits.
    for (let k = 1; k < CIN_PARTS.length; k++) {
      const others = CIN_PARTS.map((p, i) => (i === k ? '()' : `([${p.kind === 'letter' ? 'A-Z' : '0-9'}]{${p.size}})`)).join('');
      const gap = text.match(new RegExp(`^${others}$`));
      if (gap) return gap.slice(1);
    }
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

  // Our lists are complete up to lists.year. A company from a later year can carry a code that
  // did not exist then, so an unknown code is a question, not a mistake.
  const maybeNew = (c, thisYear, year, mistakes, codes) => c !== 'LLP' && +year > listYear && +year <= thisYear && !mistakes[c] && !turned(c).some(x => codes[x]);

  // Checks what each well-formed part of a CIN says.
  const MEANING = {
    listing: c => ({ L: 'Listed', U: 'Unlisted' }[c]) || { bad: `The first letter is ${c}. It must be L (listed) or U (unlisted).` },
    industry: c => (c === '00000' ? 'All zeros' : 'Business activity'),
    state: (c, thisYear, year) => {
      if (states[c]) return states[c].name;
      if (maybeNew(c, thisYear, year, stateMistakes, states)) return 'New state code?';
      const right = stateMistakes[c];
      return { bad: right ? `${c} is not used in CINs. ${states[right[0]].name} is ${right.join(' or ')}.` : `${c} is not a state code.` };
    },
    year: (c, thisYear) => {
      if (+c > thisYear) return { bad: `The year ${c} is in the future.` };
      if (+c < FIRST_YEAR) return { bad: `The year ${c} is too early. Company registration in India began in ${FIRST_YEAR}.` };
      return c;
    },
    type: (c, thisYear, year) => (types[c] ? types[c].name : maybeNew(c, thisYear, year, typeMistakes, types) ? 'New company type?' : { bad: `${c} is not a company type code.${c === 'LLP' ? ' An LLP has an LLPIN, not a CIN.' : typeMistakes[c] ? ` ${typeMistakes[c].map(x => `${types[x].short} is ${x}`).join('. ')}.` : ''}` }),
    registration: c => c,
  };

  const SWAPPED_CIN = /^([LU]\d{5})(\d{4})([A-Z]{2})([A-Z]{3}\d{6})$/;
  const MADE_UP = /^(\d)\1{5}$|^123456$|^654321$/;

  function judgeCin(text, thisYear) {
    const r = { kind: 'cin', number: text, parts: [], problems: [], warnings: [], info: [] };
    const only = problem => { r.problems = [{ part: 'length', text: problem, marks: [] }]; return finish(r); };
    if (SWAPPED_CIN.test(text)) return only('The state and the year are in the wrong order.');
    const tail = isExact(text.slice(0, CIN_LENGTH)) && isLetter(text[CIN_LENGTH] || '') ? text.slice(CIN_LENGTH) : '';
    if (tail) {
      r.problems.push({ part: 'length', text: `“${tail}” at the end does not belong. A CIN has ${CIN_LENGTH} characters.`, marks: range(CIN_LENGTH, tail.length) });
    } else if (text.length !== CIN_LENGTH) {
      const gap = Math.abs(CIN_LENGTH - text.length);
      const word = text.length < CIN_LENGTH ? 'missing' : 'too many';
      r.problems.push({ part: 'length', text: `${plural(gap, 'character')} ${word}. It has ${text.length}, and a CIN needs ${CIN_LENGTH}.`, marks: [] });
    }
    const pieces = cutCin(text);
    if (!pieces) return finish(r);
    if (pieces.filter((p, i) => misfits([p], [CIN_PARTS[i]])).length > 3) return only('Most characters are in the wrong place. Copy the number again.');

    let at = 0;
    const known = {};
    pieces.forEach((piece, i) => {
      const part = CIN_PARTS[i];
      let problem = shapeProblem(piece, part, at);
      let meaning = '';
      if (!problem) {
        meaning = MEANING[part.key](piece, thisYear, pieces[3]);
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
    if (listing === 'L' && (type === 'NPL' || type === 'GAP' || (types[type] && types[type].form === 'private'))) {
      warn('listing', 'It says listed, but this type of company is normally unlisted.');
    }
    if (type === 'OPC' && +year < 2014) warn('type', `It says ${year}, but this type began in 2014.`, 'That is possible only if the company changed its type later.');
    if (types[type] && types[type].form === 'private' && type !== 'OPC' && +year < 1913) warn('type', `It says ${year}, but private companies began in 1913.`, 'That is possible only if the company changed its type later.');
    if (known.industry === '00000') warn('industry', 'The industry code is all zeros.', 'We found no real company with this code. Check the document.');
    if (registration === '000000') warn('registration', 'The registration number is all zeros.');
    else if (MADE_UP.test(registration)) warn('registration', `${registration} looks like a made-up number.`, 'It can still be real. Check the document.');
    if (state && !states[state]) warn('state', `${state} is not on our list of state codes.`, `Our list is from ${listYear}, and this company is from ${year}, so the code may be new.`);
    if (type && !types[type]) warn('type', `${type} is not on our list of company types.`, `Our list is from ${listYear}, and this company is from ${year}, so the type may be new.`);
    if (state && states[state] && states[state].status === 'new-2026') {
      if (+year < 2026) warn('state', `It says ${year}, but the code ${state} began in 2026.`, `${states[state].name} started using ${state} in February 2026.`);
      else r.info.push(`${state} is a newer ${states[state].name} code, used since February 2026.`);
    }
    if (type === 'PLC' && listing === 'U') r.info.push('Public limited does not mean listed. This one is not on a stock exchange.');
    if (type === 'FLC') r.info.push('FLC is very rare, and sources disagree on its meaning.');

    r.company = {
      listing: listing ? MEANING.listing(listing) : '', state: states[state] ? states[state].name : '',
      year: year || '', type: types[type] ? types[type].short : '',
    };
    return finish(r);
  }

  function judgeLlpin(text, thisYear) {
    const r = { kind: 'llpin', number: text, parts: [], problems: [], warnings: [], info: [] };
    const only = problem => { r.problems = [{ part: 'llpin', text: problem, marks: [] }]; return finish(r); };
    if (SWAPPED_LLPIN.test(text)) return only('The letters and the digits are in the wrong order.');
    if (/^[A-Z]{3}\d{4}[A-Z]{2}$/.test(text)) return only(`“${text.slice(7)}” at the end does not belong. An LLPIN has no state code.`);
    if (types[text.slice(0, 3)] && /^\d{6}$/.test(text.slice(3))) return only('This is only the end of a CIN. The first 12 characters are missing.');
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
      if (pieces[1] === '0000') r.warnings.push({ part: 'llpin', text: 'The digits are all zeros.', more: 'It looks like a made-up number.' });
      if (letterNumber(pieces[0]) > lastLetters(thisYear)) {
        r.warnings.push({ part: 'llpin', text: `${pieces[0]} looks too new.`, more: 'LLPINs are given out in order, and had reached ADE in November 2026.' });
      }
    }
    return finish(r);
  }

  function finish(r) {
    r.status = r.problems.length ? 'bad' : r.warnings.length ? 'odd' : 'ok';
    return r;
  }

  // Says so if the pasted text is a link to an online sheet, because we cannot open it.
  const SHEET_LINK = /DOCS\.GOOGLE\.COM\/SPREADSHEETS|DRIVE\.GOOGLE\.COM|1DRV\.MS|SHAREPOINT\.COM|ONEDRIVE\.LIVE\.COM/;

  function judge(text, thisYear) {
    const single = (kind, problem) => finish({ kind, number: text, parts: [], problems: [{ part: kind, text: problem, marks: [] }], warnings: [], info: [] });
    if (/^[A-Z]{3}\d{4}$/.test(text)) return judgeLlpin(text, thisYear);
    if (SHEET_LINK.test(text)) return single('unrecognised', 'This is a link to an online file. We cannot open links. Download the file as Excel, then upload it here.');
    const other = otherId(text);
    if (other) return single('other-id', `This looks like ${other[1]}, ${other[2]}. Not a CIN or LLPIN.`);
    if (looksLikeCin(text)) return judgeCin(text, thisYear);
    if (looksLikeLlpin(text)) return judgeLlpin(text, thisYear);
    const plain = text.replace(/[^\p{L}\p{N}]/gu, '');
    if (/^\d+$/.test(plain)) return single('unrecognised', 'Only digits. A CIN starts with L or U, and an LLPIN with 3 letters.');
    if (plain.length > 2 && plain.length < 100 && !/\d/.test(plain)) return single('unrecognised', 'This is text, not a number. A CIN has 21 characters, and an LLPIN has 7.');
    return single('unrecognised', 'Not a CIN (21 characters) or an LLPIN (7).');
  }

  // ---------- Suggesting a correction ----------

  // A suggestion is given only if the corrected number passes every check. The visitor
  // decides, never us. `sure` means that only characters or codes that are known to be
  // mixed up were changed. Only those may be fixed many at a time.
  function suggest(text, thisYear) {
    const swapped = swaps(text);
    const tries = swapped.length ? swapped.map(to => ({ to, change: describeChange(text, to), sure: true })) : otherTries(text);
    const passed = tries.map(t => ({ ...t, r: judge(t.to, thisYear) })).filter(t => t.r.status !== 'bad');
    const best = passed.some(t => t.r.status === 'ok') ? passed.filter(t => t.r.status === 'ok') : passed;
    if (best.length > 3) return [];
    return best.map(t => ({ number: t.r.number, change: t.change, sure: t.sure && best.length === 1 }));
  }

  // Swaps look-alike characters and known wrong codes. The length stays the same.
  function swaps(text) {
    const base = [...text].map(c => FOREIGN[c] || c).join('').replace(/[^A-Z0-9|!$]/g, '');
    const parts = base.length === CIN_LENGTH ? CIN_PARTS : base.length === 7 ? LLPIN_PARTS : null;
    if (!parts) return [];
    const kinds = parts.flatMap(p => Array(p.size).fill(p.kind));
    let options = [''];
    for (let i = 0; i < base.length; i++) {
      const c = base[i];
      let next = fits(c, kinds[i]) ? [c] : kinds[i] === 'digit' ? [TO_DIGIT[c]].filter(Boolean) : TO_LETTERS[c] || [];
      if (i === 0 && parts === CIN_PARTS && !/[LU]/.test(c)) next = [TO_LISTING[c]].filter(Boolean);
      options = options.flatMap(o => next.map(n => o + n));
      if (!options.length || options.length > 64) return [];
    }
    if (parts === CIN_PARTS) {
      const put = (at, size, right) => { options = options.flatMap(o => right(o.slice(at, at + size)).map(x => o.slice(0, at) + x + o.slice(at + size))); };
      put(6, 2, c => (states[c] ? [c] : stateMistakes[c] || turned(c).filter(x => states[x])));
      put(12, 3, c => (types[c] ? [c] : typeMistakes[c] || turned(c).filter(x => types[x])));
    }
    return options.filter(o => o !== text);
  }
  // The same letters with two neighbours changed over: PCT gives CPT and PTC.
  const turned = c => [...c].slice(1).map((_, i) => c.slice(0, i) + c[i + 1] + c[i] + c.slice(i + 2));

  // Mistakes that change the length or the order. Never sure, so always one at a time.
  function otherTries(text) {
    const out = [];
    const add = (to, change) => { if (!out.some(o => o.to === to)) out.push({ to, change, sure: false }); };
    let m;
    if ((m = text.match(SWAPPED_CIN))) add(m[1] + m[3] + m[2] + m[4], 'Put the state before the year.');
    if (SWAPPED_LLPIN.test(text)) add(text.slice(4) + text.slice(0, 4), 'Put the letters first.');
    if ((m = text.match(/^([A-Z]{3}\d{4})[A-Z]{2}$/))) add(m[1], 'Removed the extra letters at the end.');
    // Excel drops zeros in front. If a zero is still there, something else is missing.
    if ((m = text.match(/^([LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3})([1-9]\d{0,4})$/))) add(m[1] + m[2].padStart(6, '0'), 'Put back the zeros that Excel often removes.');
    if ((m = text.match(/^([A-Z]{3})([1-9]\d{0,2})$/)) && m[2].length > 1) add(m[1] + m[2].padStart(4, '0'), 'Put back the zeros that Excel often removes.');
    if (text.length > CIN_LENGTH && isExact(text.slice(0, CIN_LENGTH)) && isLetter(text[CIN_LENGTH])) add(text.slice(0, CIN_LENGTH), 'Removed the extra text at the end.');
    else if (text.length === CIN_LENGTH + 1) {
      // One character too many. A doubled one is the most likely.
      const at = range(0, text.length);
      const without = i => text.slice(0, i) + text.slice(i + 1);
      const doubled = at.filter(i => i && text[i] === text[i - 1] && isExact(without(i)));
      (doubled.length ? doubled : at.filter(i => isExact(without(i)))).forEach(i => add(without(i), `Removed one extra ${text[i]}.`));
    }
    return out;
  }

  // Says in words what changed between two texts of the same length.
  function describeChange(from, to) {
    if (from.length !== to.length) return 'Removed characters that do not belong.';
    const changes = [];
    const whole = (at, size, name) => {
      const [a, b] = [from.slice(at, at + size), to.slice(at, at + size)];
      if (a === b || !/^[A-Z]+$/.test(a)) return false;
      changes.push(`changed the ${name} from ${a} to ${b}`);
      return true;
    };
    for (let i = 0; i < from.length; i++) {
      if (from.length === CIN_LENGTH) {
        if (i === 6 && whole(6, 2, 'state code')) { i = 7; continue; }
        if (i === 12 && whole(12, 3, 'company type')) { i = 14; continue; }
      }
      if (from[i] === to[i]) continue;
      if (FOREIGN[from[i]] === to[i]) changes.push(`replaced a foreign letter that only looks like ${to[i]} at character ${i + 1}`);
      else changes.push(`changed ${nameOf(from[i])} to ${isDigit(to[i]) ? DIGIT_WORDS[to[i]] : nameOf(to[i])} at character ${i + 1}`);
    }
    const text = changes.join(', and ') + '.';
    return text[0].toUpperCase() + text.slice(1);
  }

  // ---------- The one function the page calls for each number ----------

  // A computer clock can be wrong, but it is never earlier than the year of our lists.
  function check(raw, thisYear = Math.max(new Date().getFullYear(), listYear)) {
    const { text, did } = tidy(raw);
    const result = judge(text, thisYear);
    result.raw = raw;
    result.text = text;
    result.cleaned = did;
    result.fixes = result.status === 'bad' ? suggest(text, thisYear) : [];
    return result;
  }

  // Checks a whole list. `sameAs` points at an earlier row with the same number, and `twinOf`
  // at one that is probably the same company under an older or newer CIN.
  function checkAll(text, thisYear) {
    const found = findNumbers(text);
    const numbers = new Map();
    const companies = new Map();
    const results = found.map((place, i) => {
      const r = { ...check(place.raw, thisYear), ...place, i };
      if (r.status === 'bad') return r;
      if (numbers.has(r.number)) r.sameAs = numbers.get(r.number);
      else numbers.set(r.number, i);
      if (r.kind === 'cin' && r.sameAs === undefined) {
        const company = r.number.slice(6, 12) + r.number.slice(15); // State, year and registration number
        if (companies.has(company)) r.twinOf = companies.get(company);
        else companies.set(company, i);
      }
      return r;
    });
    return { results, skipped: found.skipped };
  }

  return { findNumbers, check, checkAll, tidy };
})(typeof CIN_LISTS === 'object' ? CIN_LISTS : require('./lists.js'));

if (typeof module === 'object') module.exports = Checker;
