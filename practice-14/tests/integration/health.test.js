import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../src/app.js';
import { request, startServer } from '../support/http.js';
async function check(t, path, ping, status, body) {
  const api = await startServer(createApp({ store: { ping }, releaseVersion: '1.0.0' }));
  t.after(api.close);
  const r = await request(api.origin, '/health/' + path);
  assert.equal(r.response.status, status);
  assert.deepEqual(r.body, body);
}
test('live не вызывает БД', async (t) => {
  const ping = t.mock.fn(() => {
    throw Error('offline');
  });
  await check(t, 'live', ping, 200, { status: 'ok' });
  assert.equal(ping.mock.callCount(), 0);
});
test('ready сообщает версию', (t) =>
  check(t, 'ready', async () => true, 200, { status: 'ready', version: '1.0.0' }));
test('ready скрывает причину отказа', (t) =>
  check(
    t,
    'ready',
    async () => {
      throw Error('private');
    },
    503,
    { status: 'not_ready', version: '1.0.0' },
  ));
