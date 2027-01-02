// A tiny local server for trying the pages: npm run serve
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const port = Number(process.env.PORT || 4187);
const server = createServer(async (req, res) => {
  try {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const file = join(process.cwd(), path.endsWith('/') ? `${path}index.html` : path);
    // Like GitHub Pages: /docs goes to /docs/, so that links on the page keep working.
    if ((await stat(file)).isDirectory()) { res.writeHead(301, { location: `.${path.slice(path.lastIndexOf('/'))}/` }); res.end(); return; }
    const body = await readFile(file);
    const type = types[extname(file)] || 'application/octet-stream';
    res.writeHead(200, { 'content-type': /^(text|application\/json)/.test(type) ? `${type}; charset=utf-8` : type, 'cache-control': 'no-store' });
    res.end(body);
  } catch { res.writeHead(404); res.end('Not found'); }
});
server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Choose another one, such as: PORT=${port + 13} npm run serve` : e.message);
  process.exit(1);
});
server.listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${server.address().port}/`));
