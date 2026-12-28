import { readFile } from 'node:fs/promises';
const readJson = async name => JSON.parse(await readFile(new URL('../'+name,import.meta.url),'utf8'));
const pkg = await readJson('package.json');
const manifest = await readJson('hacs.json');
if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) throw new Error('Expected a numeric semantic version');
if (process.env.RELEASE_TAG && process.env.RELEASE_TAG !== 'v'+pkg.version)
  throw new Error('Release tag must match package.json version');
if (manifest.name !== 'Dreamlight Studio' || manifest.filename !== 'dreamlight-studio-card.js' ||
    manifest.homeassistant !== '2026.11.0' || manifest.content_in_root || manifest.zip_release)
  throw new Error('Unexpected Marketplace manifest settings');
console.log('Marketplace metadata validated for v'+pkg.version);
