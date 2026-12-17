import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { assembleHTML, assembleScript, projectPath } from '../scripts/assemble.mjs';

test('development and release bundles parse; view IDs and bindings are intact', async () => {
  const [dev, release, script] = await Promise.all([
    assembleHTML({ standalone: false }), assembleHTML(), assembleScript()
  ]);
  assert.match(dev, /<script defer src="\.\/app\.js"><\/script>/);
  assert.match(dev, /href="\.\/src\/styles\/fonts\.css"/);
  new vm.Script(await assembleScript({ inlineAssets: false }));
  new vm.Script(script);
  assert.doesNotMatch(release, /<script\s[^>]*\bsrc=|<link\s[^>]*\brel="stylesheet"/i);
  assert.doesNotMatch(release, /<!-- @(?:views|script|styles|font-licenses) -->/);
  const markup = release.slice(0, release.indexOf('<script>'));
  const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size, 'Duplicate DOM IDs');
  for (const [, id] of script.matchAll(/\$\('([^']+)'\)/g)) {
    assert(ids.includes(id), 'Missing element: ' + id);
  }
  for (const id of ['overviewView','deckView','backView','realmView','editorView']) {
    assert(ids.includes(id));
  }
});

test('all embedded template rasters and font faces match extracted assets byte for byte', async () => {
  const manifest = JSON.parse(await readFile(projectPath('assets/layers.json'), 'utf8'));
  const script = await assembleScript();
  const embedded = JSON.parse(script.match(/const layerSources=(\{[^\n]+\});/)[1]);
  assert.equal(Object.keys(embedded).length, Object.keys(manifest).length);
  for (const [key, item] of Object.entries(manifest)) {
    const bytes = await readFile(projectPath(item.path));
    assert.equal(embedded[key], 'data:' + item.mime + ';base64,' + bytes.toString('base64'));
  }
  const css = await readFile(projectPath('src/styles/fonts.css'), 'utf8');
  const html = await assembleHTML();
  for (const [, name] of css.matchAll(/\.\.\/\.\.\/assets\/fonts\/([^")]+)/g)) {
    const font = await readFile(projectPath('assets/fonts/' + name));
    assert(html.includes('data:font/ttf;base64,' + font.toString('base64')), name);
  }
  assert(html.includes('SIL OPEN FONT LICENSE'));
});

test('standalone release build is deterministic', async () => {
  assert.equal(await assembleHTML(), await assembleHTML());
});
