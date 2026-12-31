// Keeps the list through a refresh. It stays in this browser tab only, and goes when the tab is
// closed or Clear is pressed. Nothing is sent anywhere.
//
//   Memory(page, upload)   `page` is the small set of functions that js/page.js hands over.
//
var Memory = function (page, upload) {
  const { input } = page;
  const KEY = 'cin-checker-list';
  let saveTimer;
  function remember() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 400);
  }
  function saveNow() {
    clearTimeout(saveTimer);
    try {
      if (!input.value) { sessionStorage.removeItem(KEY); return; }
      const all = [...page.results(), ...page.skipped()];
      const list = { text: input.value, file: upload.fileName(), fixed: page.fixes() };
      if (upload.hasPlaces()) {
        const n = input.value.split('\n').length;
        list.places = Array(n).fill('');
        list.names = Array(n).fill('');
        all.forEach(r => { list.places[r.line - 1] = r.place; list.names[r.line - 1] = r.name; });
      }
      sessionStorage.setItem(KEY, JSON.stringify(list));
    } catch { // Too long for the browser, or not allowed. The page works without it.
      try { sessionStorage.removeItem(KEY); } catch { /* not allowed */ }
    }
  }
  addEventListener('pagehide', saveNow);

  function read() {
    try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; }
  }

  return { remember, read };
};
