// Draws one result as a row. It only turns a checked number into HTML and remembers nothing,
// so the page and research/11-solutions.html can both use it.
//
//   html(r, isOpen)   r comes from Checker.checkAll. The page adds r.place ("row 7"), r.name
//                     (from the file), r.same and r.twin (places of related rows) and r.fix.
//
var Rows = (function () {
  const WORDS = { all: 'All', ok: 'Valid', odd: 'Unusual', bad: 'Not valid' };
  const COLOURS = { ok: '#15803D', odd: '#E07000', bad: '#B3261E' };
  const ICONS = {
    all: '',
    ok: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="#15803D"/><path d="M4.6 8.3l2.3 2.3 4.5-4.9" stroke="#fff" stroke-width="1.7" fill="none"/></svg>',
    odd: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .8l7.6 14H.4z" fill="#E07000"/><path d="M8 5.6v4.2M8 11.4v1.5" stroke="#fff" stroke-width="1.6"/></svg>',
    bad: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.7 0h6.6L16 4.7v6.6L11.3 16H4.7L0 11.3V4.7z" fill="#B3261E"/><path d="M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6" stroke="#fff" stroke-width="1.7"/></svg>',
  };

  // Pasted text goes into the page, so it must never be treated as code.
  const safe = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const short = s => (s.length > 80 ? s.slice(0, 80) + '…' : s);
  const number = n => n.toLocaleString('en-IN');
  const plural = (n, one, many) => `${number(n)} ${n === 1 ? one : many}`;
  const amount = n => plural(n, 'number', 'numbers');

  // ---------- Checking ----------

  function html(r, isOpen) {
    const quick = !isOpen && r.fixes.length === 1 && r.fixes[0].sure;
    return `<article class="row ${r.status}${isOpen ? ' open' : ''}${quick ? ' hasfix' : ''}" data-row="${r.i}">
      <button class="head" aria-expanded="${isOpen}">${ICONS[r.status]}<span class="no mono" translate="no"><span class="sr">${WORDS[r.status]}: </span>${marked(r)}</span>${sayHtml(r)}<span class="chev"></span></button>
      ${quick ? `<button class="btn alt quick" data-fix="0" aria-label="Fix ${safe(r.number)}">Fix it</button>` : ''}
      ${isOpen ? detailsHtml(r) : ''}</article>`;
  }

  // The number, with every wrong character marked.
  function marked(r) {
    const marks = new Set(r.problems.flatMap(p => p.marks));
    if (!marks.size) return safe(short(r.parts.length ? r.number : r.raw));
    return [...r.text].slice(0, 80).map((c, i) => (marks.has(i) ? `<mark>${safe(c)}</mark>` : safe(c))).join('').replace(/<\/mark><mark>/g, '');
  }

  function sayHtml(r) {
    const c = r.company || {};
    let title = 'Not recognised';
    if (r.kind === 'llpin') title = 'Limited liability partnership (LLP)';
    if (r.kind === 'other-id') title = 'A different kind of number';
    if (r.kind === 'cin') title = (c.type || 'Company') + (c.state ? ` in ${c.state}` : '');

    // A row shows one short reason. "The year has 3 digits" says more than "20 characters".
    let concerns = [...r.problems, ...r.warnings];
    if (concerns.length > 1) concerns = concerns.filter(p => p.part !== 'length');
    let line = concerns.length ? concerns[0].text : '';
    if (concerns.length > 1) line += ` And ${concerns.length - 1} more.`;
    let slim = line;
    if (!line) {
      line = r.kind === 'llpin' ? 'State, year and listing are not part of an LLPIN' : `${c.listing}, started in ${c.year}`;
      slim = r.kind === 'llpin' ? 'Limited liability partnership' : `${c.listing} ${c.type.toLowerCase().replace(/(limited|government) company$/, '$1')}, ${c.state}, ${c.year}`;
    }
    if (r.name) { // The visitor knows companies by name, so the name comes first.
      line = concerns.length ? line : `${title}. ${line}`;
      title = short(r.name);
      slim = concerns.length ? `${title}. ${slim}` : title; // Short on a phone
    }
    const tag = r.fix ? '<span class="tag">Fixed</span>' : r.same ? `<span class="tag">Same as ${safe(r.same)}</span>` : '';
    return `<span class="say"><span class="wide"><b>${safe(title)}${tag}</b><small>${safe(line)}</small></span><small class="slim">${safe(slim)} ${tag}</small></span>`;
  }

  function detailsHtml(r) {
    const parts = !r.parts.length ? '' : `<div class="parts${r.kind === 'llpin' ? ' two' : ''}">${r.parts.map((p, j) => {
      const marks = r.problems.flatMap(x => x.marks);
      const some = [...p.text].some((_, k) => !marks.includes(p.at + k));
      const text = !p.text ? '?' : [...p.text].map((c, k) => (p.bad && some && marks.includes(p.at + k) ? `<mark>${safe(c)}</mark>` : safe(c))).join('');
      return `<div class="part k${r.kind === 'llpin' ? [2, 1][j] : j}${p.bad ? ' x' : ''}"><span class="chip mono" translate="no">${text}</span><div><small>${p.label}</small><b>${safe(p.meaning.replace(/ limited company$/, ' limited'))}</b></div></div>`;
    }).join('')}</div>`;
    const lookup = r.status === 'bad' || !r.parts.length ? '' : `<button class="link lookup" data-lookup="${safe(r.number)}">Copy number and open the ministry's site</button>`;
    return `<div class="in">${parts}${notesHtml(r)}${lookup}${howHtml(r)}</div>`;
  }

  const note = (kind, lines, buttons = '') =>
    `<div class="note n-${kind}"><div>${lines.map(l => `<p>${l}</p>`).join('')}</div>${buttons && `<div class="do">${buttons}</div>`}</div>`;

  function notesHtml(r) {
    let html = '';
    const done = r.fix;
    if (done) {
      html += note('ok', [`<b>Fixed.</b> ${safe(done.change)} Check it against the original document.`], '<button class="btn alt" data-undo>Undo</button>');
    }
    // With one problem, the row already says it. With more, list them all here.
    if (r.problems.length > 1) html += note('bad', r.problems.map(p => safe(p.text)));
    r.fixes.forEach((f, k) => {
      html += note('bad', [`${r.fixes.length > 1 ? 'It could be' : 'Did you mean'} <b class="mono" translate="no">${safe(f.number)}</b>${r.fixes.length > 1 ? '.' : '?'}`, `${r.problems[0].part === 'length' ? safe(f.change) + ' ' : ''}Check the original document first.`],
        `<button class="btn" data-fix="${k}">Yes, fix it</button><button class="btn alt" data-copy="${safe(f.number)}">Copy</button>`);
    });
    if (r.status === 'bad' && r.raw.length <= 60) {
      html += `<form class="again"><label>${r.fixes.length ? 'Or type it yourself' : 'Look at the document and correct it here'}<input class="mono" value="${safe(r.raw)}" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="characters" translate="no"></label><button class="btn alt">Check again</button></form>`;
    }
    if (r.warnings.length) html += note('odd', ['The format is correct, but something is unusual.', ...r.warnings.map(w => safe(`${w.text} ${w.more}`))]);
    const info = [...r.info];
    if (r.kind === 'llpin' && r.status !== 'bad') info.push('An LLPIN only identifies the LLP. State, year and listing are not part of it.');
    if (r.twin) info.push(`This has the same state, year and registration number as ${r.twin}. It is probably the same company, with an older and a newer CIN.`);
    if (r.extra && r.extra !== r.name) info.push(`Also on this line, not checked: ${short(r.extra)}`);
    if (info.length) html += note('info', info.map(safe));
    return html;
  }

  function howHtml(r) {
    const steps = [[true, `Read from ${r.place}: ${short(r.raw)}`]];
    if (r.cleaned.length) steps.push([true, `Cleaned: ${r.cleaned.join(', ')}`]);
    if (r.kind === 'cin') steps.push([r.text.length === 21, `Length: ${r.text.length} of 21 characters`]);
    r.parts.forEach(p => steps.push([!p.bad, `${p.label}: ${p.text || 'missing'}${p.bad ? `, ${p.meaning.toLowerCase().replace('l or u', 'L or U')}` : p.meaning !== p.text && p.label !== 'Industry code' ? `, ${p.meaning}` : ''}`]));
    if (!r.parts.length) steps.push([false, 'Compared with the shape of a CIN and an LLPIN: no match']);
    return `<details class="how"><summary>How we checked this</summary><ul>${steps.map(([ok, t]) => `<li>${ICONS[ok ? 'ok' : 'bad']}<span>${safe(t)}</span></li>`).join('')}</ul></details>`;
  }

  // The lines that hold no number, in one small list that can be opened.
  function skipped(list) {
    if (!list.length) return '';
    return `<details class="how"><summary>${list.length === 1 ? '1 line has' : `${list.length.toLocaleString('en-IN')} lines have`} no number</summary><ul>${list.slice(0, 200).map(s =>
      `<li><span>${safe(s.place[0].toUpperCase() + s.place.slice(1))}: ${safe(short(s.name || s.text))}${s.name ? ` (${safe(short(s.text))})` : ''}, ${s.why}</span></li>`).join('')}</ul></details>`;
  }

  return { WORDS, COLOURS, ICONS, safe, short, number, plural, amount, html, skipped };
})();
