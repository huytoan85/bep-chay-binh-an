import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import authHandler from './api/auth.js';
import trackHandler from './api/track.js';
import statsHandler from './api/stats.js';
import catalogHandler from './api/catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const API_ROUTES = {
  '/api/auth': authHandler,
  '/api/track': trackHandler,
  '/api/stats': statsHandler,
  '/api/catalog': catalogHandler,
};

async function resolveStaticFile(pathname) {
  const decoded = decodeURIComponent(pathname);
  const safeRel = path.normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^[/\\]+/, '');
  let target = path.join(__dirname, safeRel || 'index.html');
  try {
    const stat = await fs.stat(target);
    if (stat.isDirectory()) {
      target = path.join(target, 'index.html');
      await fs.access(target);
    }
    return target;
  } catch {
    return null;
  }
}

export function createAppServer() {
  return http.createServer(async (req, res) => {
    try {
      const u = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = u.pathname;

      if (API_ROUTES[pathname]) {
        await API_ROUTES[pathname](req, res);
        return;
      }

      const filePath = await resolveStaticFile(pathname);
      if (!filePath) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const buf = await fs.readFile(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(buf);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message || 'Internal Server Error' }));
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const server = createAppServer();
  server.listen(PORT, () => {
    console.log(`Bếp Chay Bình An đang chạy tại:`);
    console.log(`  - Trang chủ: http://localhost:${PORT}/`);
    console.log(`  - Trang Admin: http://localhost:${PORT}/admin/`);
  });
}
