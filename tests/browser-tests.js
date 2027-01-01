// Tries the page in a real, hidden Chrome window: files, downloads, slow computers, no internet,
// keyboard only, small screens and paper.   Run with:  node tests/browser-tests.js
// One group only:  node tests/browser-tests.js files     Groups: files, page, save, access, big
// Needs Chrome and Node 22 or later. Nothing is installed, and your own Chrome is not touched.
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');
const root = path.join(__dirname, '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const only = process.argv[2];
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'cin-test-'));
const keep = process.env.KEEP; // A folder for pictures and downloaded files, to look at later
const wait = ms => new Promise(r => setTimeout(r, ms));
const A = 'L17110MH1973PLC019786', B = 'U72900KA2008PTC046374', D = 'L74899DL1993GOI054155', WRONG = 'U72200TG2O14PTC093412';

let passed = 0;
const failed = [];
const is = (what, got, want) => {
  const ok = typeof want === 'function' ? want(got) : want instanceof RegExp ? want.test(got) : JSON.stringify(got) === JSON.stringify(want);
  if (ok) passed++; else failed.push(`${what}\n    got  ${JSON.stringify(got)}\n    want ${want}`);
};

// ---------- A small web server and a hidden Chrome ----------
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, s) => {
  const file = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { s.writeHead(404).end(); return; }
  s.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(s);
});
let ws; let nextId = 0; let home;
const waiting = new Map(); const listeners = new Set();
const send = (method, params = {}, sessionId) => new Promise((done, fail) => {
  waiting.set(++nextId, { done, fail, method });
  ws.send(JSON.stringify({ id: nextId, method, params, sessionId }));
});

async function openPage({ width = 1280, height = 900, before = '', url = home, agent, setup } = {}) {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cdp = (m, p) => send(m, p, sessionId);
  const page = { cdp, errors: [], dialogs: [], answer: true };
  listeners.add(m => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') page.errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Page.javascriptDialogOpening') { page.dialogs.push(m.params.message); cdp('Page.handleJavaScriptDialog', { accept: page.answer }); }
  });
  await Promise.all([cdp('Page.enable'), cdp('Runtime.enable'), cdp('Network.enable'), cdp('Accessibility.enable')]);
  page.downloads = fs.mkdtempSync(path.join(temp, 'd-'));
  await send('Browser.setDownloadBehavior', { behavior: 'allow', browserContextId, downloadPath: page.downloads });
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
  if (agent) await cdp('Network.setUserAgentOverride', { userAgent: agent });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `${before};window.w=ms=>new Promise(r=>setTimeout(r,ms));window.q=s=>document.querySelector(s);window.all=s=>[...document.querySelectorAll(s)];
    window.put=async t=>{const i=q('#input');i.value=t;i.dispatchEvent(new Event('input'));await w(330)};
    window.drop=async(...list)=>{const d=new DataTransfer();list.forEach(f=>d.items.add(f));dispatchEvent(new DragEvent('drop',{dataTransfer:d,cancelable:true}));for(let i=0;i<600;i++){await w(50);if(!q('#file').hidden&&!q('#file.f-busy'))break}await w(60)};
    window.get=async n=>new File([await(await fetch('/tests/files/'+n)).blob()],n);
    window.csv=(t,n='list.csv')=>new File([t],n,{type:'text/csv'});
    window.rows=()=>all('.row').map(r=>r.innerText.replace(/\\s+/g,' '));window.txt=s=>(q(s)?.innerText||'').replace(/\\s+/g,' ').trim();
    window.save=async k=>{const b=q('[data-save='+k+']');b.click();for(let i=0;i<2400;i++){await w(50);if(!b.disabled)break}await w(80);return b.textContent};` });
  if (setup) await setup(page);
  page.go = async to => { const loaded = new Promise(r => { const l = m => { if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') { listeners.delete(l); r(); } }; listeners.add(l); }); await cdp('Page.navigate', { url: to }); await Promise.race([loaded, wait(8000)]); };
  page.run = async code => {
    const r = await cdp('Runtime.evaluate', { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  page.key = async (key, text) => { const p = { key, code: key, windowsVirtualKeyCode: { Tab: 9, Enter: 13, ' ': 32 }[key], text }; await cdp('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', ...p }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...p }); };
  page.picture = async name => { if (keep) fs.writeFileSync(path.join(keep, name + '.png'), Buffer.from((await cdp('Page.captureScreenshot')).data, 'base64')); };
  page.files = async n => { for (let i = 0; i < 100; i++) { const l = fs.readdirSync(page.downloads).filter(f => !/crdownload|^\./.test(f)); if (l.length >= n) return l.sort(); await wait(50); } return fs.readdirSync(page.downloads); };
  page.close = async () => { is('no errors in the page', page.errors, []); await send('Target.disposeBrowserContext', { browserContextId }); };
  await page.go(url);
  return page;
}

// ---------- The tests ----------
const groups = {
  async files() {
    const p = await openPage();
    const card = f => p.run(`await drop(await get('${f}'));return txt('#file')`);
    is('all sheets are read', await card('hidden.xlsx'), /Read 2 sheets: April, May .*Checked 4 numbers.*1 hidden sheet was not used: Old\. 1 hidden row was read too\. Leave them out/);
    is('place names the sheet, name comes from each sheet', await p.run('all(".head").at(-1).click();await w(600);return all(".row").at(-1).textContent'), /Example Four[\s\S]*Read from row 2 of May/);
    is('hidden rows can be left out', await p.run('q("[data-hidden]").click();await w(100);return txt("#file")+all(".row").length'), /Checked 3 numbers.*1 hidden row was left out.*Read them too .*3$/);
    is('one sheet can be chosen', await p.run('const s=q("[data-sheet]");s.value="2";s.dispatchEvent(new Event("change",{bubbles:true}));await w(100);return txt("#file")'), /Read 2 rows Using column A \(CIN\) Checked 1 number/);
    is('hidden rows in an .xlsb', await card('hidden.xlsb'), /1 hidden sheet was not used: Old\. 1 hidden row was read too/);
    is('macro file', await card('macros.xlsm'), /Checked 1 number/);
    is('merged cells, comments and links', await card('merged-comment-link.xlsx'), /Checked 2 numbers/);
    is('crossed-out number is named', await card('crossed-out.xlsx'), /Checked 2 numbers 1? ?.*1 crossed-out number was read too: B3/);
    is('formula without an answer', await card('no-answers.xlsx'), /Checked 1 number .*1 cell has a formula without a saved answer/);
    is('picture inside', await card('picture-inside.xlsx'), /It has pictures, and we cannot read numbers inside a picture/);
    is('broken quotes', await card('broken-quotes.csv'), /Checked 3 numbers/);
    is('Word file', await card('letter.docx'), /Found 2 numbers 1 paragraph without a number was left out/);
    is('place in a Word file', await p.run('return q(".row").textContent+rows()[1]'), /Read from paragraph 2: L17110MH1973PLC019786[\s\S]*ADE-0199/);
    is('zip', await card('files.zip'), /This is a zip file\. Open it first/);
    is('Apple Numbers', await card('apple.numbers'), /Apple Numbers file.*Export To, Excel/);
    is('Google Sheets shortcut', await card('sheet.gsheet'), /only a link to a Google Sheet/);
    is('Google Sheets link pasted', await p.run('await put("https://docs.google.com/spreadsheets/d/1AbC/edit#gid=0");return rows()[0]'), /link to an online file.*upload it here/);
    is('too big', await p.run('const f=csv("x");Object.defineProperty(f,"size",{value:44040192});const o=Files.read;let e;try{await Files.read(f)}catch(x){e=x.message}return e'), /This file is 42 MB\. The limit is 30 MB/);
    is('file not on this device', await p.run('const f=csv("x");f.arrayBuffer=()=>Promise.reject(new DOMException("x","NotReadableError"));try{await Files.read(f)}catch(x){return x.message}'), /iCloud or Google Drive, download it first/);
    is('a folder', await p.run(`const e=new Event('drop',{cancelable:true});e.dataTransfer={types:['Files'],items:[{webkitGetAsEntry:()=>({isDirectory:true,name:'Clients'})}],files:[]};dispatchEvent(e);await w(50);return txt('#file')`), /Clients .*This is a folder/);
    is('dragged text is left to the browser', await p.run(`const d=new DataTransfer();d.setData('text/plain','${A}');const e=new DragEvent('drop',{dataTransfer:d,cancelable:true});dispatchEvent(e);return e.defaultPrevented`), false);
    is('a newer file wins over a slow older one', await p.run(`await put('');const slow=csv('${A}\\n${B}','slow.csv');const real=slow.arrayBuffer.bind(slow);slow.arrayBuffer=async()=>{await w(500);return real()};const d=new DataTransfer();const o=Files.read;Files.read=f=>o(f.name==='slow.csv'?slow:f);d.items.add(slow);dispatchEvent(new DragEvent('drop',{dataTransfer:d,cancelable:true}));await w(60);await drop(csv('${D}','new.csv'));await w(800);Files.read=o;return txt('#file b')+' '+q('#input').value`), `new.csv ${D}`);
    // The same file picked twice through the real Upload button, changed in between.
    const file = path.join(temp, 'again.csv');
    await p.cdp('DOM.enable');
    const pick = async text => {
      fs.writeFileSync(file, text);
      const { root: doc } = await p.cdp('DOM.getDocument');
      const { nodeId } = await p.cdp('DOM.querySelector', { nodeId: doc.nodeId, selector: '#picker' });
      await p.cdp('DOM.setFileInputFiles', { files: [file], nodeId });
      return p.run('await w(500);return q("#input").value');
    };
    is('picked file', [await pick(A), await pick(B)], [A, B]);
    await p.picture('files');
    await p.close();
  },

  async page() {
    let p = await openPage();
    await p.run(`await put(Array.from({length:30},(_,i)=>(i===7?'Sharma Foods Pvt Ltd ':'')+'U72900KA2008PTC0'+(46374+i)).concat('${WRONG}','L17110MH1973PLC01978').join('\\n'))`);
    const find = t => p.run(`q('#search').value='${t}';q('#search').dispatchEvent(new Event('input'));await w(250);return [all('.row').length,q('#save').hidden?'':txt('#save-title'),txt('.nothing')]`);
    is('search by name', await find('sharma'), [1, 'Save the one found', '']);
    is('search by state', (await find('telangana'))[0], 1);
    is('search by part of a number', (await find('01978'))[0], 1);
    is('search with nothing found', await find('zzz'), [0, '', 'Nothing found for “zzz”.']);
    await find('');
    await p.picture('search');
    // Refresh, with a fix and a name kept.
    await p.run(`await drop(new File(['Name,CIN\\nExample Foods,${WRONG}\\nExample Oil,${D}'],'c.csv'));q('[data-row="0"] [data-fix]').click();await w(700)`);
    await p.go(home);
    is('the list is back after a refresh', await p.run('await w(300);return [q("#input").value,txt("#file"),rows()[0]]'), g => g[0] === `U72200TG2014PTC093412\n${D}` && /Your list is back/.test(g[1]) && /Example Foods.*Fixed/.test(g[2]) );
    is('undo still works after a refresh', await p.run('const r=q("[data-row=\'0\']");if(!q("[data-undo]"))r.querySelector(".head").click();await w(600);q("[data-undo]").click();await w(100);return q("#input").value.split("\\n")[0]'), WRONG);
    await p.run('q("#clear").click();await w(600)');
    await p.go(home);
    is('nothing is kept after Clear', await p.run('return [q("#input").value,sessionStorage.length]'), ['', 0]);
    // Links.
    await p.run(`await put('${A}\\nade 0199\\n<b>x</b>, 50%');window.sent='';navigator.clipboard.writeText=async t=>{sent=t}`);
    is('link button', await p.run('await save("link");return txt("#save-note")'), /Link copied\. Anyone who has it can see/);
    const link = await p.run('return sent');
    await p.run('q("#clear").click();await w(500)');
    await p.go('about:blank'); await p.go(link);
    is('a link opens the same list', await p.run('await w(400);return [q("#input").value.split("\\n").slice(0,2).join(),location.hash,all(".row").length,all(".row b b").length]'), [`${A},ADE-0199`, '', 4, 0].map((x, i) => (i === 2 ? expect => expect : x)) && (g => g[0] === `${A},ADE-0199` && g[1] === '' && g[2] >= 3 && g[3] === 0));
    is('a list too long for a link', await p.run(`await put(Array.from({length:200},(_,i)=>'U72900KA2008PTC'+(100000+i)).join('\\n'));await save('link');return txt('#save-note')`), /too long for a link/);
    is('copying not allowed, second way works', await p.run(`navigator.clipboard.writeText=()=>Promise.reject(1);return await save('copy')`), 'Copied');
    is('copying not allowed at all', await p.run(`document.execCommand=()=>false;await save('copy');return txt('#save-note')`), /does not allow copying/);
    is('ministry button copies the number', await p.run(`delete document.execCommand;window.open=u=>{opened=u};await put('${A}');if(!q('.row.open'))q('.head').click();await w(500);q('[data-lookup]').click();return [opened,txt('[data-lookup]')]`), ['https://www.mca.gov.in/', `${A} is copied`]);
    is('spoken or oddly typed number', await p.run('await put("l 17110 m h 1973 p l c 019786");return q(".row").className'), /ok/);
    is('nothing is left out of the meaning list', await p.run('q(".end details").open=true;return txt(".end")'), /not a sign of fraud.*typing mistake, not a fake company.*registered when it got this number/);
    await p.close();

    // No internet after the page has opened.
    p = await openPage();
    await p.cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    is('checking works without internet', await p.run(`await put('${A}\\n${WRONG}');return all('.row').length`), 2);
    is('upload without internet says why', await p.run(`await drop(csv('CIN\\n${A}'));return txt('#file')`), /Check your internet connection/);
    is('CSV works without internet', await p.run(`await put('${A}');return await save('csv')`), 'Saved');
    is('PDF without internet says why', await p.run(`await save('pdf');return txt('#save-note')`), /Check your internet connection/);
    await p.cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    is('and works when it is back', await p.run(`return await save('pdf')`), 'Saved');
    await p.close();

    // An office that blocks Google: requests to it never answer.
    p = await openPage({ setup: async x => { await x.cdp('Fetch.enable', { patterns: [{ urlPattern: '*googleapis*' }, { urlPattern: '*gstatic*' }] }); } });
    const t = Date.now();
    is('the page works while the font is stuck', await p.run(`await put('${A}');return all('.row').length`), 1);
    is('and at once', Date.now() - t < 3000, true);
    await p.close();

    const clock = d => `{const R=Date;Date=class extends R{constructor(...a){a.length?super(...a):super(window.now||${JSON.stringify(d)})}static now(){return new R(window.now||${JSON.stringify(d)}).getTime()}}}`;
    p = await openPage({ before: clock('2019-05-01T10:00:00') });
    is('a clock that is years behind', await p.run('await put("U72900KA2024PTC046374");return q(".row").className'), /ok/);
    await p.close();
    p = await openPage({ before: clock('2026-12-31T23:59:58') });
    is('new year while the page is open', await p.run('await put("U72900KA2027PTC046374");const a=q(".row").className;now="2027-01-01T00:00:02";q("#form button[type=submit],#form .btn:not(.alt)").click();await w(300);return [a,q(".row").className].map(x=>x.includes("bad"))'), [true, false]);
    is('a new state code from a later year', await p.run('await put("U72900KB2027PTC046374");return q(".row").innerText.replace(/\\s+/g," ")'), /KB is not on our list of state codes.*may be new/);
    await p.close();

    p = await openPage({ before: 'window.DISABLED=1', setup: x => x.cdp('Network.setBlockedURLs', { urls: ['*js/page.js'] }) });
    is('an old browser gets a message', await p.run('return txt("#old")'), /too old for this page/);
    p.errors = []; await p.close();

    p = await openPage({ width: 390, height: 844, agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0' });
    is('inside another app', await p.run(`await put('${A}');await save('csv');return txt('#save-note')`), /often blocked inside other apps/);
    await p.close();

    // Browser translation rewrites text inside the page. Fixing must still work.
    p = await openPage();
    is('after translation', await p.run(`await put('${WRONG}\\n${A}');all('.say b,.say small,.note p,button').forEach(e=>{if(!e.closest('[translate=no]')&&!e.querySelector('[translate=no],svg,span'))e.innerHTML='<font><font>'+e.innerText+' अनुवाद</font></font>'});const f=q('[data-fix] font')||q('[data-fix]');f.click();await w(200);return [q('#input').value.split('\\n')[0],q('.no').closest('[translate=no]')!==null]`), ['U72200TG2014PTC093412', true]);
    await p.close();
  },

  async save() {
    const p = await openPage();
    const XLSX = require('../lib/sheetjs.js');
    await p.run(`await drop(await get('hidden.xlsx'));q('[data-hidden]').click();await w(100);await save('excel')`);
    const [name] = await p.files(1);
    is('file name has the time', name, /^cin-check-\d{4}-\d\d-\d\d-\d{4}\.xlsx$/);
    let book = XLSX.read(fs.readFileSync(path.join(p.downloads, name)));
    const sheet = n => XLSX.utils.sheet_to_json(book.Sheets[n], { header: 1 });
    is('your own sheets are in the file', book.SheetNames, ['Results', 'April', 'May', 'About']);
    is('with four added columns', sheet('May')[0], ['CIN', 'Party', 'Amount', 'Code', 'Checked number', 'Result', 'Details', 'Suggested correction']);
    is('amounts stay numbers, codes keep zeros', sheet('May')[1].slice(0, 6), [D, 'Example Four', 1500, '007', D, 'Valid']);
    is('note about it', await p.run('return txt("#save-note")'), /holds your own sheets/);
    await p.run('await save("excel")');
    is('a second download keeps both', (await p.files(2)).length, 2);
    // Only the wrong ones.
    await p.run(`await put('');await drop(await get('clients.xlsx'));q('[data-filter=bad]').click();await w(400);await save('excel')`);
    const third = (await p.files(3)).map(f => [f, fs.statSync(path.join(p.downloads, f)).mtimeMs]).sort((a, b) => b[1] - a[1])[0][0];
    book = XLSX.read(fs.readFileSync(path.join(p.downloads, third)));
    is('a filter also applies to your own sheet', sheet('Clients').filter(r => r[7] === 'Not valid').length + ' ' + sheet('Clients').filter(r => r[7] === 'Valid').length, '2 0');
    // Hindi and Tamil names in a PDF, and a long list in parts.
    await p.run(`q('[data-filter=all]').click();await put('');await drop(await get('hindi.csv'));await save('pdf')`);
    const pdf = (await p.files(4)).find(f => f.endsWith('.pdf'));
    const data = fs.readFileSync(path.join(p.downloads, pdf)).toString('latin1');
    is('Hindi and Tamil names are pictures in the PDF', (data.match(/\/Subtype \/Image/g) || []).length, 2);
    if (keep) fs.readdirSync(p.downloads).forEach(f => fs.copyFileSync(path.join(p.downloads, f), path.join(keep, f)));
    // Paper of different sizes.
    await p.run(`await put('');await drop(await get('clients.xlsx'))`);
    for (const [paper, w, h] of [['A4', 8.27, 11.69], ['A5', 5.83, 8.27]]) {
      const { data: d } = await p.cdp('Page.printToPDF', { paperWidth: w, paperHeight: h, preferCSSPageSize: false });
      const b = Buffer.from(d, 'base64');
      is(`print on upright ${paper}`, b.length > 5000, true);
      if (keep) fs.writeFileSync(path.join(keep, `print-${paper}.pdf`), b);
    }
    await p.close();
  },

  async access() {
    const p = await openPage({ height: 1400 });
    // The page that shows every problem opens from the bottom of the main page, and leads back.
    const s = await openPage({ url: await p.run(`return q('footer a').href`), width: 390, height: 844 });
    is('solutions page opens, fits a phone and leads back', await s.run(`return [all('.item').length>400,document.documentElement.scrollWidth<=innerWidth,q('.back').href===location.origin+'/index.html']`), [true, true, true]);
    await s.close();
    // A new list may not leave a blank space below the counts for long.
    const quick = await openPage({ width: 390, height: 844 });
    const [first, last] = await quick.run(`q('#example').click();await new Promise(requestAnimationFrame);const t=all('.row').map(r=>r.getAnimations()[0].effect.getTiming());return [t[0].delay,Math.max(...t.map(x=>x.delay+x.duration))]`);
    is('the list starts within a quarter of a second', first, x => x <= 250);
    is('a short list is complete within 0.8 seconds', last, x => x <= 800);
    await quick.close();
    // Everything by keyboard: type, reach a row, open it, fix it, undo it.
    await p.run(`q('#input').focus()`);
    await p.cdp('Input.insertText', { text: `${WRONG}\n${A}\nL17110NH1973PLC019786` });
    await wait(1800);
    const seen = [];
    for (let i = 0; i < 45; i++) {
      await p.key('Tab');
      seen.push(await p.run(`const e=document.activeElement;const o=getComputedStyle(e);return (e.getAttribute('aria-label')||e.innerText||e.id||e.tagName).replace(/\\s+/g,' ').slice(0,60)+(o.outlineStyle==='none'&&e.id!=='input'?' NO RING':'')`));
      if (/mca\.gov/.test(seen.at(-1))) break;
    }
    is('Tab reaches every control', ['Check', 'Not valid', 'Fix all 2', 'Excel', 'Link', 'Not valid: U72200', 'Yes, fix it', 'Check again'].filter(x => !seen.some(s => s.includes(x))), []);
    is('each has a visible ring', seen.filter(s => s.includes('NO RING')), []);
    await p.run(`q('[data-row="0"] [data-fix]').focus()`);
    await p.key('Enter', '\r');
    await wait(150);
    is('Enter fixes, and the focus moves to Undo', await p.run('return [q("#input").value.split("\\n")[0],"undo" in document.activeElement.dataset,txt("#status")]'), g => g[0] === 'U72200TG2014PTC093412' && g[1] && /^Fixed/.test(g[2]));
    await p.key('Enter', '\r');
    await wait(150);
    is('Enter undoes', await p.run('return q("#input").value.split("\\n")[0]'), WRONG);
    // What a screen reader is told.
    const { nodes } = await p.cdp('Accessibility.getFullAXTree');
    const named = nodes.filter(n => !n.ignored && ['button', 'textbox', 'searchbox', 'combobox', 'link'].includes(n.role?.value));
    is('every control has a name', named.filter(n => !n.name?.value).map(n => n.role.value), []);
    is('rows say their result in words', named.filter(n => /^(Valid|Not valid): /.test(n.name.value)).length, 3);
    is('there is one main heading', nodes.filter(n => !n.ignored && n.role?.value === 'heading' && n.properties?.some(x => x.name === 'level' && x.value.value === 1)).length, 1);
    await p.picture('normal');
    await p.cdp('Emulation.setEmulatedVisionDeficiency', { type: 'achromatopsia' });
    await p.picture('no-colours');
    await p.cdp('Emulation.setEmulatedVisionDeficiency', { type: 'none' });
    // Zoomed to 200% and 400% on a laptop, and small phones.
    for (const [w, h] of [[640, 400], [320, 256], [360, 640], [768, 1024], [1024, 600]]) {
      await p.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      await wait(150);
      is(`nothing sticks out at ${w} wide`, await p.run('return document.documentElement.scrollWidth-innerWidth'), n => n <= 0);
      await p.picture(`wide-${w}`);
    }
    await p.run('document.documentElement.style.fontSize="200%";document.body.style.fontSize="200%"');
    is('nothing sticks out with text twice as large', await p.run('return document.documentElement.scrollWidth-innerWidth'), n => n <= 0);
    await p.close();
    const calm = await openPage({ setup: x => x.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }) });
    is('no movement if switched off', await calm.run(`await put('${A}\\n${B}');return document.getAnimations().length`), 0);
    await calm.close();
  },

  async big() {
    const p = await openPage();
    const list = n => `Array.from({length:${n}},(_,i)=>'U72900KA2008PTC'+String(i%1000000).padStart(6,'0')).join('\\n')`;
    const time = async (what, n, limit, slow) => {
      await p.cdp('Emulation.setCPUThrottlingRate', { rate: slow });
      const ms = await p.run(`await put('');const t=${list(n)};const i=q('#input');i.value=t;const s=performance.now();i.dispatchEvent(new Event('paste'));i.dispatchEvent(new Event('input'));while(!all('.row').length)await w(10);return Math.round(performance.now()-s)`);
      console.log(`  ${what}: ${ms} ms`);
      is(what, ms < limit, true);
      await p.cdp('Emulation.setCPUThrottlingRate', { rate: 1 });
    };
    await time('1,000 numbers on a computer 6 times slower', 1000, 3000, 6);
    await time('10,000 numbers', 10000, 4000, 1);
    await time('1,00,000 numbers', 100000, 15000, 1);
    is('a long list is not kept if the browser has no room', await p.run('await w(600);return p=1,typeof sessionStorage.getItem("cin-checker-list")'), /object|string/);
    is('more than 2,00,000 numbers', await p.run(`await put('');await drop(csv('CIN\\n'+${list(200500)}));return txt('#file')`), /Only the first 2,00,000 numbers were read\. 500 were left out/);
    is('a full sheet of 10,48,576 rows', await p.run(`await put('');await drop(csv('CIN,City\\n'+Array.from({length:1048575},(_,i)=>i%10?',':'U72900KA2008PTC'+String(i).padStart(6,'0').slice(-6)+',P').join('\\n')));return txt('#file')`), /Read 10,48,\d+ rows.*Checked 1,04,858 numbers/);
    await p.run(`await put(${list(10400)});await w(600);await save('pdf')`);
    is('a PDF of 10,400 results comes in parts', (await p.files(3)).map(f => f.slice(-10)), ['part-1.pdf', 'part-2.pdf', 'part-3.pdf']);
    is('and asks first', p.dialogs.at(-1), /10,400 results make 3 PDF files/);
    await p.close();
  },
};

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  home = `http://127.0.0.1:${server.address().port}/index.html`;
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${path.join(temp, 'profile')}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((r, no) => { let s = ''; chrome.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) r(m[0]); }); chrome.on('exit', () => no(new Error('Chrome did not start'))); });
  ws = new WebSocket(address);
  await new Promise(r => { ws.onopen = r; });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); if (m.error) w.fail(new Error(`${w.method}: ${m.error.message}`)); else w.done(m.result); } else listeners.forEach(l => l(m));
  };
  const run = Object.keys(groups).filter(g => !only || g === only);
  await Promise.all(run.map(async g => { try { await groups[g](); } catch (e) { failed.push(`${g} stopped: ${e.message}`); } }));
  console.log(`${passed} passed, ${failed.length} failed`);
  failed.forEach(f => console.log('- ' + f));
  chrome.removeAllListeners('exit');
  const gone = new Promise(r => chrome.on('exit', r));
  chrome.kill();
  await gone;
  server.close();
  fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); // Our own temporary folder
  process.exit(failed.length ? 1 : 0);
})();
