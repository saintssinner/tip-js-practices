import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

test('readConfig читает полную корректную конфигурацию', () => {
  const config = readConfig({
    API_PORT: '5513',
    DATABASE_URL: 'postgresql://user:password@127.0.0.1:5432/test',
    ENABLE_DEBUG_RESET: 'true',
  });
  assert.deepEqual(config, {
    port: 5513,
    connectionString: 'postgresql://user:password@127.0.0.1:5432/test',
    enableDebugReset: true,
  });
});

test('readConfig использует безопасные значения по умолчанию', () => {
  const config = readConfig({ DATABASE_URL: 'postgresql://example' });
  assert.equal(config.port, 5505);
  assert.equal(config.enableDebugReset, false);
});

test('readConfig отклоняет отсутствие DATABASE_URL и строку из пробелов', () => {
  const password = 'секрет-из-строки';
  for (const env of [{}, { DATABASE_URL: '' }, { DATABASE_URL: '   ' }]) {
    assert.throws(
      () => readConfig(env),
      (error) => {
        assert.match(error.message, /DATABASE_URL/);
        assert.equal(error.message.includes(password), false);
        return true;
      },
    );
  }
  assert.throws(
    () =>
      readConfig({
        DATABASE_URL: `postgresql://tip_app:${password}@127.0.0.1:5432/tip_tasks`,
        API_PORT: 'not-a-port',
      }),
    (error) => error.message.includes(password) === false,
  );
});

test('readConfig отклоняет порт вне диапазона и нечисловой порт', () => {
  const base = { DATABASE_URL: 'postgresql://example' };
  for (const port of ['1023', '65536', '0', '-1', 'abc', '80.5', ' 5505', '01a']) {
    assert.throws(
      () => readConfig({ ...base, API_PORT: port }),
      /API_PORT/,
      `порт ${JSON.stringify(port)} должен быть отклонён`,
    );
  }
  for (const port of ['1024', '65535']) {
    assert.equal(readConfig({ ...base, API_PORT: port }).port, Number(port), `граница ${port}`);
  }
});

test('readConfig принимает только true или false для ENABLE_DEBUG_RESET', () => {
  const base = { DATABASE_URL: 'postgresql://example' };
  assert.equal(readConfig({ ...base, ENABLE_DEBUG_RESET: 'true' }).enableDebugReset, true);
  assert.equal(readConfig({ ...base, ENABLE_DEBUG_RESET: 'false' }).enableDebugReset, false);
  for (const value of ['1', 'yes', 'TRUE', '']) {
    assert.throws(
      () => readConfig({ ...base, ENABLE_DEBUG_RESET: value }),
      /ENABLE_DEBUG_RESET/,
      `значение ${JSON.stringify(value)} должно быть отклонено`,
    );
  }
});
