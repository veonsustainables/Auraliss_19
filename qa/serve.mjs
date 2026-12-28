/** Serves a built site on a free port, for the tests in this folder. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.json': 'application/json' };
export async function serve(folder) {
  const root = resolve(folder), server = createServer((req, res) => {
    let file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)), code = 200;
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) { file = join(root, '404.html'); code = 404; }
    res.writeHead(code, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
  });
  await new Promise((done) => server.listen(0, done));
  return { url: `http://localhost:${server.address().port}`, close: () => server.close() };
}
/** The address of every page of a built site, without redirects and the page for a wrong address. */
export function pagesOf(folder) {
  return readdirSync(folder, { recursive: true }).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('index.html') && readFileSync(join(folder, f), 'utf8').includes('data-page=')).map((f) => '/' + f.replace(/\/?index\.html$/, '')).sort();
}
