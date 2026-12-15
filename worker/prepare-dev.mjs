// Only the browser-restricted Maps key belongs in the local HTML.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const site = new URL('./.wrangler/site/', import.meta.url);
mkdirSync(site, { recursive: true });
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
let key = '';
for (const name of ['.dev.vars.dev', '../.env']) {
  try {
    const vars = parseEnv(readFileSync(new URL(name, import.meta.url), 'utf8'));
    if (vars.GOOGLE_MAPS_BROWSER_KEY) {
      key = vars.GOOGLE_MAPS_BROWSER_KEY.trim();
      break;
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
if (!/^AIza[\w-]+$/.test(key)) {
  key = '';
  console.warn('로컬 Google 지도 키가 없어 OpenStreetMap을 사용합니다.');
}

const localPage = html.replace(/(<meta name="google-maps-browser-key" content=")[^"]*(">)/, (_, before, after) => before + key + after);
if (localPage === html && !html.includes('name="google-maps-browser-key" content="'+key+'"')) throw Error('Google Maps meta tag missing');
writeFileSync(new URL('index.html', site), localPage);

// The optional screen flow belongs to the local checkout only.
const flowPage = new URL('../화면흐름.html', import.meta.url);
if (existsSync(flowPage)) copyFileSync(flowPage, new URL('화면흐름.html', site));

// Only this static readiness marker can be read across origins.
writeFileSync(new URL('myway-local.txt', site), 'myway-local-v1');
writeFileSync(new URL('_headers', site), '/myway-local.txt\n  Access-Control-Allow-Origin: *\n  Cache-Control: no-store\n');
