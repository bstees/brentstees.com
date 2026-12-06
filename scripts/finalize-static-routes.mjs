import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Cloudflare's automatic HTML handling redirects *.html assets to extensionless
// URLs. Keep Astro's generated Earth View pages as private, non-HTML assets;
// the Worker maps their exact public *.html URLs to these files and supplies
// the correct content type without changing global HTML handling for the portfolio.
const privateDirectory = fileURLToPath(new URL('../dist/_earthview', import.meta.url));
const pages = [
  ['earthview.html', 'index-page.data'],
  ['privacy.html', 'privacy-policy.data'],
  ['support.html', 'support-page.data'],
];

await mkdir(privateDirectory, { recursive: true });
for (const [generatedName, privateName] of pages) {
  const generatedPage = fileURLToPath(new URL(`../dist/${generatedName}`, import.meta.url));
  const html = await readFile(join(generatedPage, 'index.html'));
  await writeFile(join(privateDirectory, privateName), html);
  await rm(generatedPage, { recursive: true });
}

console.log('Finalized private Earth View landing, privacy, and support assets');
