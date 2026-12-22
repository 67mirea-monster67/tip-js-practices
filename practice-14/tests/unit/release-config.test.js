import test from 'node:test';
import assert from 'node:assert/strict';
import { readConfig } from '../../src/config.js';
const read = (env) => readConfig({ DATABASE_URL: 'test', ...env });
test('API_HOST проверяет пробелы и длину', () => {
  assert.equal(read({ API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  for (const API_HOST of [' ', 'a b', 'a'.repeat(256)]) {
    assert.throws(() => read({ API_HOST }), /API_HOST/);
  }
});
test('Безопасные значения по умолчанию', () => {
  const c = read({});
  assert.deepEqual(
    [c.host, c.environment, c.logLevel, c.releaseVersion],
    ['127.0.0.1', 'development', 'info', '0.0.0-local'],
  );
});
test('Некорректные настройки релиза', () => {
  for (const [key, value] of Object.entries({
    RELEASE_VERSION: 'bad!',
    NODE_ENV: 'prod',
    LOG_LEVEL: 'verbose',
  })) {
    assert.throws(() => read({ [key]: value }), new RegExp(key));
  }
});
test('В production запрещён reset', () =>
  assert.throws(
    () => read({ NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'true' }),
    /ENABLE_DEBUG_RESET/,
  ));
