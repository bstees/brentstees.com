// Minimal static server for the built site, used by the browser tests.
// Mirrors the Worker's asset behavior: directory indexes, and 404.html with a 404 status.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT ?? 4321);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.xml': 'application/xml', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.avif': 'image/avif', '.woff2': 'font/woff2', '.woff': 'font/woff',
};
const earthViewAssets = new Map([
  // Local-only preview alias. The Worker serves this backing page at the Earth View host root.
  ['/earthview/', '/_earthview/index-page.data'],
  ['/privacy.html', '/_earthview/privacy-policy.data'],
  ['/support.html', '/_earthview/support-page.data'],
  ['/assets/earth-background.jpg', '/_earthview/assets/earth-background.jpg'],
  ['/assets/shared-area.jpg', '/_earthview/assets/shared-area.jpg'],
  ['/assets/weather-conditions.jpg', '/_earthview/assets/weather-conditions.jpg'],
]);
const earthViewPages = new Set(['/earthview/', '/privacy.html', '/support.html']);

createServer(async (request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname)).replace(/^(\.\.[/\\])+/, '');
  const assetPath = earthViewAssets.get(path) ?? path;
  const privateAssetRequested = path.startsWith('/_earthview/');
  const file = join(dist, assetPath.endsWith('/') ? `${assetPath}index.html` : assetPath);
  try {
    if (privateAssetRequested) throw new Error('Private Earth View asset');
    const body = await readFile(file);
    const type = earthViewPages.has(path) ? 'text/html; charset=utf-8' : types[extname(path)] ?? types[extname(file)] ?? 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': type }).end(body);
  } catch {
    const body = await readFile(join(dist, '404.html')).catch(() => 'Not found');
    response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }).end(body);
  }
}).listen(port, '127.0.0.1', () => console.log(`Serving dist/ at http://127.0.0.1:${port}`));
