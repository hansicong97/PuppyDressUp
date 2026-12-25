// Pack the same production JS, CSS and artwork into a document that also works on file://.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const read = (path) => readFile(join(dist, path), 'utf8');
let html = await read('index.html');
const entry = html.match(/<script type="module"[^>]* src="([^"]+)"[^>]*><\/script>/);
const style = html.match(/<link rel="stylesheet"[^>]* href="([^"]+)"[^>]*>/);
if (!entry || !style) throw new Error('Expected a Vite HTML entry with a script and a stylesheet.');
const assets = {};
for (const folder of ['town', 'stickers']) {
  for (const file of await readdir(join(dist, 'assets', folder))) {
    if (!file.endsWith('.webp')) continue;
    const key = folder + '/' + file.slice(0, -5);
    const bytes = await readFile(join(dist, 'assets', folder, file));
    assets[key] = 'data:image/webp;base64,' + bytes.toString('base64');
  }
}
const css = (await read(style[1])).replace(
  /url\([^)]*town\/home\.webp["']?\)/g,
  () => 'url(' + assets['town/home'] + ')',
);
delete assets['town/home'];
const js = (await read(entry[1])).replace(/<\/script/gi, '<\\/script');
html = html
  .replace(style[0], () => '<style>' + css + '</style>')
  .replace(
    entry[0],
    () => '<script type="module">window.puppyArt=' + JSON.stringify(assets) + ';\n' + js + '</script>',
  )
  .replace(
    /(src|href)="\.\/assets\/(stickers\/[\w-]+)\.webp"/g,
    (_, attr, key) => attr + '="' + assets[key] + '"',
  );
if (/(?:src|href)="\.\/|url\(\.\.\//.test(html))
  throw new Error('The standalone build has an unresolved external file.');
const file = '小狗穿搭日记.html';
await writeFile(join(dist, file), html);
console.log('dist/' + file, (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB');
