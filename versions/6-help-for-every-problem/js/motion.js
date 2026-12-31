// Movement on the page. It only shows real results arriving, it never adds waiting time:
// every result is already worked out before the first row unfolds.
var Motion = (function () {
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  const ROWS = 12;      // Rows that unfold one by one. The rest are below the screen.
  const ROW_GAP = 90;   // Time between two rows, in thousandths of a second.
  const ROW_TIME = 380;

  // Some people switch movement off on their device. Hidden tabs do not need it either.
  const off = () => document.hidden || !Element.prototype.animate || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const play = (el, frames, duration, delay = 0) => el && el.animate(frames, { duration, delay, easing: EASE, fill: 'backwards' });

  // Opens an element from nothing to its full height.
  function unfold(el, duration, delay, easing = EASE) {
    const { height } = el.getBoundingClientRect();
    const { marginTop } = getComputedStyle(el);
    return el.animate([
      { height: 0, marginTop: 0, opacity: 0, overflow: 'hidden' },
      { opacity: 1, offset: 0.6 },
      { height: `${height}px`, marginTop, opacity: 1, overflow: 'hidden' },
    ], { duration, delay, easing, fill: 'backwards' });
  }

  // The coloured parts of a number appear from left to right, as if being read.
  function readParts(row, delay) {
    row.querySelectorAll('.part').forEach((part, i) => {
      const at = delay + i * 65;
      play(part.querySelector('.chip'), [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], 260, at);
      play(part.querySelector('.chip + div'), [{ opacity: 0 }, { opacity: 1 }], 260, at + 110);
    });
    row.querySelectorAll('.note, .how').forEach(el => play(el, [{ opacity: 0 }, { opacity: 1 }], 300, delay + 420));
  }

  // Rows unfold one after another. The icon lands last, like a stamp.
  function rows(list, wait = 0) {
    if (off()) return;
    const some = [...list].slice(0, ROWS);
    // Measure every row first, then move them, so the browser does the layout once.
    some.forEach(el => { el.style.contentVisibility = 'visible'; });
    some.forEach(el => el.getBoundingClientRect());
    some.forEach((el, i) => {
      const delay = wait + i * ROW_GAP;
      // An open row grows at a steady speed, together with the parts inside it.
      if (el.classList.contains('open')) unfold(el, 620, delay, 'ease-in-out');
      else unfold(el, ROW_TIME, delay);
      play(el.querySelector('.head > svg'), [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1.25)', offset: 0.7 }, { transform: 'none' }], 300, delay + 190);
      if (el.classList.contains('open')) readParts(el, delay + 160);
    });
    // Rows further down wait for their turn too, then fade in together.
    [...list].slice(ROWS).forEach(el => appear(el, wait + ROWS * ROW_GAP));
  }

  const appear = (el, delay) => { if (!off()) play(el, [{ opacity: 0 }, { opacity: 1 }], 280, delay); };

  function openRow(row) {
    const box = row.querySelector('.in');
    if (off() || !box) return;
    unfold(box, 280, 0);
    readParts(row, 60);
  }

  function closeRow(row, then) {
    const box = row.querySelector('.in');
    if (off() || !box) { then(); return; }
    const move = box.animate([{ height: `${box.offsetHeight}px`, opacity: 1, overflow: 'hidden' }, { height: 0, paddingTop: 0, paddingBottom: 0, opacity: 0, overflow: 'hidden' }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
    move.onfinish = then;
  }

  // Counts numbers up from an old value to a new one.
  let counting = 0;
  function countUp(items, show, duration, wait = 0) {
    const run = ++counting; // A newer count replaces an older one.
    if (off()) return;
    const from = performance.now() + wait;
    items.forEach(it => { it.el.textContent = show(it.from); });
    (function step(now) {
      if (run !== counting) return;
      const t = Math.min(1, Math.max(0, (now - from) / duration));
      const eased = 1 - (1 - t) ** 3;
      items.forEach(it => { it.el.textContent = show(Math.round(it.from + (it.to - it.from) * eased)); });
      if (t < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  // The card for an uploaded file: it opens, then each finished step gets its tick.
  function fileCard(card) {
    if (off()) return;
    unfold(card, 260, 0);
    card.querySelectorAll('.ticks li').forEach((li, i) => play(li, [{ opacity: 0, transform: 'translateX(-6px)' }, { opacity: 1, transform: 'none' }], 240, 120 + i * 140));
  }

  // Fills at the same pace as the counts above it.
  const growBar = (bar, duration, wait) => { if (!off()) bar.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], { duration, delay: wait, easing: 'cubic-bezier(.33,1,.68,1)', fill: 'backwards' }); };
  const pop = el => { if (!off()) play(el, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.3)', opacity: 1, offset: 0.6 }, { transform: 'none' }], 380); };

  return { fileCard, rows, openRow, closeRow, countUp, growBar, pop, appear };
})();
