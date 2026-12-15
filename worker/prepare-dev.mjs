// Keep credentials and other repository files outside the static asset directory.
import { mkdirSync, copyFileSync } from 'node:fs';
const site = new URL('./.wrangler/site/', import.meta.url);
mkdirSync(site, { recursive: true });
copyFileSync(new URL('../index.html', import.meta.url), new URL('index.html', site));
