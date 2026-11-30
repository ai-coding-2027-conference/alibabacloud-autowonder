import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { resolveConfig } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));

test('hosted previews serve their own routes without a matching proxy', async () => {
  const base = '/design-preview/fixture/';
  const config = await resolveConfig({ root, base, mode: 'autowonder' }, 'serve');

  assert.equal(config.base, base);
  assert.equal(config.server.origin, undefined);
  assert.equal(config.server.strictPort, false);
  assert.equal(config.server.proxy['/design-preview'], undefined);
  assert.equal(config.server.proxy[base + 'api'], undefined);
});

test('local development still proxies previews and uses the requested port', async () => {
  const config = await resolveConfig({ root, server: { port: 4321 } }, 'serve');

  assert.equal(config.base, '/');
  assert.equal(config.server.origin, 'http://127.0.0.1:4321');
  assert.equal(config.server.strictPort, true);
  assert.equal(config.server.proxy['/design-preview'].ws, true);
});
