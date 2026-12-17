/**
 * Dependency-free development/release assembler. The legacy canvas runtime
 * deliberately retains its shared lexical scope in this first source split.
 * Source order is explicit in source-order.json.
 */
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export function projectPath(relative) {
  const full = path.resolve(root, relative);
  const base = path.resolve(root);
  if (full !== base && !full.startsWith(base + path.sep)) {
    throw new Error('Path outside workshop: ' + relative);
  }
  return full;
}

const text = relative => readFile(projectPath(relative), 'utf8');
const json = async relative => JSON.parse(await text(relative));
const dataURL = async (relative, mime) => 'data:' + mime + ';base64,' +
  (await readFile(projectPath(relative))).toString('base64');

export async function assembleScript({ inlineAssets = true } = {}) {
  const order = await json('scripts/source-order.json');
  const manifest = await json('assets/layers.json');
  const sources = {};
  for (const [key, asset] of Object.entries(manifest)) {
    if (inlineAssets) sources[key] = await dataURL(asset.path, asset.mime);
    else {
      await stat(projectPath(asset.path)); // fail early if a required asset is missing
      sources[key] = './' + asset.path;
    }
  }
  const chunks = [`// Generated template layer URLs. Do not edit the assembled file.\nconst layerSources=${JSON.stringify(sources)};\n`];
  for (const file of order.scripts) {
    chunks.push(`\n// ── ${file} ──\n` + await text(file) + '\n');
  }
  return chunks.join('\n');
}

const assetMimes = new Map([
  ['.ttf', 'font/ttf'], ['.woff', 'font/woff'], ['.woff2', 'font/woff2'],
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'],
  ['.webp', 'image/webp'], ['.svg', 'image/svg+xml']
]);

async function inlineCSS(file) {
  const css = await text(file);
  // Font and image URLs are relative to each source stylesheet. Preserve
  // other CSS syntax and the original cascade order.
  const urls = /url\(\s*(["']?)([^"')]+)\1\s*\)/g;
  let result = '', last = 0;
  for (const match of css.matchAll(urls)) {
    result += css.slice(last, match.index);
    const url = match[2].trim();
    if (/^(?:data:|https?:|#)/i.test(url)) {
      result += match[0];
    } else {
      const relative = path.join(path.dirname(file), url);
      const mime = assetMimes.get(path.extname(relative).toLowerCase());
      if (!mime) throw new Error('Unknown CSS asset type: ' + relative);
      result += 'url("' + await dataURL(relative, mime) + '")';
    }
    last = match.index + match[0].length;
  }
  return result + css.slice(last);
}

export async function assembleHTML({ standalone = true } = {}) {
  const order = await json('scripts/source-order.json');
  const template = await text('index.html');
  const licenses = [];
  for (const font of ['Esteban', 'Cabin']) {
    const license = await text('assets/fonts/OFL-' + font + '.txt');
    licenses.push('<!-- ' + font + ' font license (OFL as supplied):\n' +
      license.replaceAll('-->', '-- >') + '\n-->');
  }
  const views = (await Promise.all(order.views.map(text))).join('\n');
  let styles, script;
  if (standalone) {
    styles = '<style>\n' +
      (await Promise.all(order.styles.map(inlineCSS))).join('\n') + '\n</style>';
    // No module imports, network requests, or sibling-file dependencies in the release.
    script = '<script>\n' + (await assembleScript({ inlineAssets: true }))
      .replace(/<\/script/gi, '<\\/script') + '\n</script>';
  } else {
    styles = order.styles.map(file => '<link rel="stylesheet" href="./' + file + '">').join('\n');
    script = '<script defer src="./app.js"></script>';
  }
  const replacements = {
    '<!-- @font-licenses -->': licenses.join('\n'),
    '<!-- @styles -->': styles,
    '<!-- @views -->': views,
    '<!-- @script -->': script
  };
  let html = template;
  for (const [token, value] of Object.entries(replacements)) {
    if (!html.includes(token)) throw new Error('Missing index.html marker: ' + token);
    html = html.replace(token, () => value);
  }
  return html;
}
