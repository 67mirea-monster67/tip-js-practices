import test from 'node:test';
import assert from 'node:assert/strict';
import { createShutdown } from '../../src/lifecycle.js';
function fixture() {
  const calls = [];
  const shutdown = createShutdown({
    server: {
      close: (cb) => {
        calls.push('close');
        cb();
      },
    },
    pool: { end: async () => calls.push('end') },
    logger: { info: (event) => calls.push(event) },
  });
  return { calls, shutdown };
}
test('Сервер закрывается до пула', async () => {
  const { calls, shutdown } = fixture();
  await shutdown('SIGINT');
  assert.deepEqual(calls, ['close', 'end', 'shutdown_complete']);
});
test('Два сигнала используют один promise', async () => {
  const { calls, shutdown } = fixture();
  const first = shutdown('SIGTERM');
  assert.equal(first, shutdown('SIGINT'));
  await first;
  assert.equal(calls.length, 3);
});
test('Зависшее закрытие ограничено таймаутом', async () => {
  const shutdown = createShutdown({ server: { close() {} }, timeoutMs: 10 });
  await assert.rejects(shutdown('SIGTERM'), /timeout/);
});
