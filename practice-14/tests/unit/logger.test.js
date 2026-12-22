import test from 'node:test';
import assert from 'node:assert/strict';
import { createLogger, requestLogger } from '../../src/logger.js';
import express from 'express';
import { request, startServer } from '../support/http.js';
function fixture(level) {
  const lines = [];
  const logger = createLogger({ level, output: (line) => lines.push(line), clock: () => 'now' });
  return { lines, logger };
}
test('Одно событие на строку', () => {
  const { lines, logger } = fixture();
  logger.info('start');
  assert.equal(lines.length, 1);
  assert.match(lines[0], /^[^\n]+\n$/);
  assert.deepEqual(JSON.parse(lines[0]), { level: 'info', timestamp: 'now', event: 'start' });
});
test('Фильтр уровня warn', () => {
  const { lines, logger } = fixture('warn');
  logger.debug('a');
  logger.info('b');
  logger.warn('c');
  logger.error('d');
  assert.deepEqual(
    lines.map((l) => JSON.parse(l).event),
    ['c', 'd'],
  );
});
test('Секреты скрыты на любой глубине', () => {
  const { lines, logger } = fixture();
  logger.info('login', {
    Password: 'secret',
    nested: [{ Authorization: 'secret', cookie: 'secret', connectionString: 'secret' }],
  });
  assert.doesNotMatch(lines[0], /secret/);
  assert.equal(lines[0].split('[REDACTED]').length, 5);
});
async function run(t) {
  const { lines, logger } = fixture();
  const app = express();
  let time = 0;
  app.use(requestLogger({ logger, createRequestId: () => 'generated', clock: () => (time += 5) }));
  app.get('/test', (req, res) => res.status(201).json({}));
  const api = await startServer(app);
  t.after(api.close);
  return async (headers = {}) => {
    const { response } = await request(api.origin, '/test?q=private', { headers });
    const entry = JSON.parse(lines.at(-1));
    assert.equal(response.headers.get('x-request-id'), entry.requestId);
    return entry;
  };
}
test('Запрос записан после ответа без query', async (t) => {
  const get = await run(t);
  assert.deepEqual(await get(), {
    timestamp: 'now',
    level: 'info',
    event: 'http_request',
    method: 'GET',
    path: '/test',
    status: 201,
    requestId: 'generated',
    durationMs: 5,
  });
});
test('Вариант 1. Безопасный X-Request-Id до 64 символов', async (t) => {
  const get = await run(t);
  for (const id of ['user.1-ok_2', 'a'.repeat(64), 'a'.repeat(65), 'bad id']) {
    const entry = await get({ 'X-Request-Id': id });
    assert.equal(entry.requestId, id.length > 64 || id.includes(' ') ? 'generated' : id);
  }
});
