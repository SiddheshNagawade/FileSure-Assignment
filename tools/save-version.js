// Saves a copy of the page as it is now, so it can be opened later.
// Run with:  node tools/save-version.js 2-animations
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const name = process.argv[2];
if (!/^\d+-[a-z0-9-]+$/.test(name || '')) throw new Error('Give a name such as 2-animations');
const to = path.join(root, 'versions', name);
if (fs.existsSync(to)) throw new Error(`versions/${name} already exists`);

fs.mkdirSync(to, { recursive: true });
for (const item of ['index.html', 'css', 'js']) fs.cpSync(path.join(root, item), path.join(to, item), { recursive: true });

// Large outside tools are shared, not copied into every version.
const files = path.join(to, 'js/files.js');
if (fs.existsSync(files)) fs.writeFileSync(files, fs.readFileSync(files, 'utf8').replace("'lib/'", "'../../lib/'"));
console.log(`Saved versions/${name}`);
