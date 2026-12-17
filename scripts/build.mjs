import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { root, assembleHTML, assembleScript } from './assemble.mjs';

// Catch syntax errors before replacing the distributable.
new vm.Script(await assembleScript(), { filename: 'villain-workshop.js' });
const html = await assembleHTML();
const output = path.join(root, 'dist', 'villain-workshop.html');
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, html, 'utf8');
console.log('Built dist/villain-workshop.html (' +
  (Buffer.byteLength(html) / 1024 / 1024).toFixed(2) + ' MiB).');
