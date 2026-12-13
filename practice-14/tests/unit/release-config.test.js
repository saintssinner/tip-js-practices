import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const base = { DATABASE_URL: 'postgresql://tip_app:secret@127.0.0.1:5432/tip_tasks' };

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  assert.equal(readConfig({ ...base }).host, '127.0.0.1');
  assert.equal(readConfig({ ...base, API_HOST: '0.0.0.0' }).host, '0.0.0.0');
  assert.equal(readConfig({ ...base, API_HOST: ' example.internal ' }).host, 'example.internal');
  for (const API_HOST of ['', '   ', 'host with space', 'a'.repeat(256)]) {
    assert.throws(
      () => readConfig({ ...base, API_HOST }),
      /API_HOST/,
      `хост ${JSON.stringify(API_HOST)} должен быть отклонён`,
    );
  }
});

test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const config = readConfig(base);
  assert.equal(config.environment, 'development');
  assert.equal(config.logLevel, 'info');
  assert.equal(config.releaseVersion, '0.0.0-local');
  assert.equal(config.corsOrigin, '*');

  const custom = readConfig({
    ...base,
    NODE_ENV: 'production',
    LOG_LEVEL: 'warn',
    RELEASE_VERSION: '1.0.0-rc.1_build',
    CORS_ORIGIN: 'http://127.0.0.1:5173',
  });
  assert.equal(custom.environment, 'production');
  assert.equal(custom.logLevel, 'warn');
  assert.equal(custom.releaseVersion, '1.0.0-rc.1_build');
  assert.equal(custom.corsOrigin, 'http://127.0.0.1:5173');
  assert.equal(readConfig({ ...base, NODE_ENV: 'test' }).environment, 'test');
});

test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  assert.throws(() => readConfig({ ...base, NODE_ENV: 'staging' }), /NODE_ENV/);
  for (const LOG_LEVEL of ['trace', 'INFO', '']) {
    assert.throws(() => readConfig({ ...base, LOG_LEVEL }), /LOG_LEVEL/, LOG_LEVEL);
  }
  for (const RELEASE_VERSION of ['', 'a'.repeat(65), 'версия 1', '1.0.0 beta']) {
    assert.throws(
      () => readConfig({ ...base, RELEASE_VERSION }),
      /RELEASE_VERSION/,
      JSON.stringify(RELEASE_VERSION),
    );
  }
  for (const CORS_ORIGIN of [
    'example.com',
    'http://example.com/path',
    'ftp://example.com',
    'http://',
  ]) {
    assert.throws(
      () => readConfig({ ...base, CORS_ORIGIN }),
      /CORS_ORIGIN/,
      `origin ${CORS_ORIGIN} должен быть отклонён`,
    );
  }
});

test('readConfig запрещает ENABLE_DEBUG_RESET=true в production', () => {
  assert.throws(
    () => readConfig({ ...base, NODE_ENV: 'production', ENABLE_DEBUG_RESET: 'true' }),
    /ENABLE_DEBUG_RESET/,
  );
  const development = readConfig({ ...base, ENABLE_DEBUG_RESET: 'true' });
  assert.equal(development.enableDebugReset, true);
  const production = readConfig({
    ...base,
    NODE_ENV: 'production',
    ENABLE_DEBUG_RESET: 'false',
    CORS_ORIGIN: 'https://tasks.example.com',
  });
  assert.equal(production.enableDebugReset, false);
});
