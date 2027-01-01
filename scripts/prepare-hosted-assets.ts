import { readdir, readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ASSET_PREFIX = '/__l5e/assets-v1/';
const DEFAULT_ORIGIN = 'https://mwanainchi-butchery-restaurant.lovable.app';
type Pointer = { url: string; content_type?: string; size?: number; original_filename?: string };

export function assetDownload(pointer: Pointer, origin = DEFAULT_ORIGIN) {
  if (typeof pointer.url !== 'string' || !pointer.url.startsWith(ASSET_PREFIX)) return null;
  const source = new URL(origin);
  if (source.protocol !== 'https:' || source.username || source.password || source.pathname !== '/') {
    throw new Error('LOVABLE_ASSET_ORIGIN must be a credential-free HTTPS origin.');
  }
  const target = new URL(pointer.url, source);
  if (target.origin !== source.origin || !target.pathname.startsWith(ASSET_PREFIX) || target.search || target.hash) {
    throw new Error('Invalid hosted asset path.');
  }
  return { url: target.href, publicPath: target.pathname.slice(1), contentType: pointer.content_type };
}

async function pointers(directory: string): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...await pointers(path));
    else if (entry.name.endsWith('.asset.json')) files.push(path);
  }
  return files;
}

// Builds and hosts serve the committed copies in public/, so packaging never depends on an external origin.
export async function verifyHostedAssets(root = process.cwd()) {
  const files = [...await pointers(resolve(root, 'src')), ...await pointers(resolve(root, 'public'))];
  const problems: string[] = [];
  for (const file of files) {
    const pointer: Pointer = JSON.parse(await readFile(file, 'utf8'));
    const asset = assetDownload(pointer);
    if (!asset) continue;
    const destination = resolve(root, 'public', asset.publicPath);
    try {
      const info = await stat(destination);
      if (!info.isFile() || info.size === 0 || (pointer.size && info.size !== pointer.size)) {
        problems.push(`${pointer.original_filename ?? asset.publicPath} (size mismatch)`);
      }
    } catch {
      problems.push(pointer.original_filename ?? asset.publicPath);
    }
  }
  if (problems.length) {
    throw new Error(`Self-hosted assets are missing or invalid in public/: ${problems.join(', ')}`);
  }
  console.log(`Verified ${files.length} self-hosted assets in public/.`);
  return files.length;
}

// Opt-in refresh for maintainers when new Lovable-hosted assets are added to src/assets.
export async function downloadHostedAssets(root = process.cwd()) {
  const files = [...await pointers(resolve(root, 'src')), ...await pointers(resolve(root, 'public'))];
  let count = 0;
  for (const file of files) {
    const pointer: Pointer = JSON.parse(await readFile(file, 'utf8'));
    const asset = assetDownload(pointer, process.env['LOVABLE_ASSET_ORIGIN'] || DEFAULT_ORIGIN);
    if (!asset) continue;
    const response = await fetch(asset.url, { signal: AbortSignal.timeout(60_000), redirect: 'error' });
    if (!response.ok) throw new Error(`Hosted asset download failed (${response.status}): ${pointer.original_filename}`);
    if (asset.contentType && response.headers.get('content-type')?.split(';')[0] !== asset.contentType) {
      throw new Error(`Hosted asset content type mismatch: ${pointer.original_filename}`);
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.length || (pointer.size && bytes.length !== pointer.size)) {
      throw new Error(`Hosted asset size mismatch: ${pointer.original_filename}`);
    }
    const destination = resolve(root, 'public', asset.publicPath);
    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, bytes);
    count++;
  }
  console.log(`Downloaded ${count} hosted assets into public/.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv.includes('--download')) await downloadHostedAssets();
  else await verifyHostedAssets();
}
