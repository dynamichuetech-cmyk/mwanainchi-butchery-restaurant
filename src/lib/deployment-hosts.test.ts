import { createServer as createHttpServer } from 'node:http';
import { request } from 'node:http';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, loadConfigFromFile } from 'vite';
import { expect, it } from 'vitest';

it('allows the named v0 preview host while blocking unknown hosts', async () => {
  const loaded = await loadConfigFromFile({ command: 'serve', mode: 'development' });
  const directory = await mkdtemp(join(tmpdir(), 'vite-host-check-'));
  const configFile = join(directory, 'vite.config.mjs');
  await writeFile(configFile, 'export default {};');
  const vite = await createServer({
    configFile,
    configLoader: 'native',
    server: { middlewareMode: true, allowedHosts: loaded?.config.server?.allowedHosts ?? [] },
  });
  const http = createHttpServer(vite.middlewares);
  try {
    await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
    const address = http.address();
    if (!address || typeof address === 'string') throw new Error('Missing test server port');
    const statusFor = (host: string) => new Promise<number | undefined>((resolve, reject) => {
      request({ hostname: '127.0.0.1', port: address.port, path: '/@vite/client', headers: { host } }, (response) => {
        response.resume();
        response.on('end', () => resolve(response.statusCode));
      }).on('error', reject).end();
    });
    expect(await statusFor('sb-6nhj5cj0khnf.vercel.run')).toBe(200);
    expect(await statusFor('untrusted.example')).toBe(403);
  } finally {
    await new Promise<void>((resolve, reject) => http.close((error) => error ? reject(error) : resolve()));
    await vite.close();
    await rm(directory, { recursive: true, force: true });
  }
});