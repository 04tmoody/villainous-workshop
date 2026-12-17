import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { assembleHTML, assembleScript, projectPath } from './assemble.mjs';

const argIndex = process.argv.indexOf('--port');
const port = Number(argIndex !== -1 ? process.argv[argIndex + 1] : (process.env.PORT || 5173));
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port');
const mime = {
  '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8'
};

const server = http.createServer(async (req, res) => {
  const send = (status, type, body = '') => {
    res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      send(405, 'text/plain', 'Method not allowed'); return;
    }
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    if (pathname === '/' || pathname === '/index.html') {
      send(200, 'text/html; charset=utf-8', await assembleHTML({ standalone: false }));
    } else if (pathname === '/app.js') {
      send(200, 'text/javascript; charset=utf-8', await assembleScript({ inlineAssets: false }));
    } else if (pathname === '/favicon.ico') {
      send(204, 'image/x-icon');
    } else if (/^\/(?:assets\/|src\/styles\/)/.test(pathname) &&
               !pathname.includes('..') && !pathname.includes('\\')) {
      const filename = projectPath(pathname.slice(1));
      const type = mime[path.extname(filename).toLowerCase()];
      if (!type) { send(404, 'text/plain', 'Not found'); return; }
      send(200, type, await readFile(filename));
    } else send(404, 'text/plain', 'Not found');
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'EISDIR') send(404, 'text/plain', 'Not found');
    else {
      console.error(err.message);
      send(500, 'text/plain; charset=utf-8', 'Workshop development error: ' + err.message);
    }
  }
});
// Only expose the development server to the local machine.
server.listen(port, '127.0.0.1', () => {
  console.log('Villain Workshop: http://127.0.0.1:' + port);
  console.log('Edit source files, then refresh the browser. Ctrl+C to stop.');
});
