function parsePort(raw) {
  if (!/^\d+$/.test(raw)) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('API_PORT должен быть целым числом от 1024 до 65535.');
  }
  return port;
}

function parseBoolean(raw, name) {
  if (raw === undefined) {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  if (raw === 'false') {
    return false;
  }
  throw new Error(`${name} должен быть true или false.`);
}

const ENVIRONMENTS = new Set(['development', 'test', 'production']);
const LOG_LEVELS = new Set(['debug', 'info', 'warn', 'error']);

function parseHost(raw) {
  const host = (raw ?? '127.0.0.1').trim();
  if (!host || /\s/.test(host) || host.length > 255) {
    throw new Error('API_HOST должен быть непустой строкой без пробелов до 255 символов.');
  }
  return host;
}

function parseEnvironment(raw) {
  const environment = raw ?? 'development';
  if (!ENVIRONMENTS.has(environment)) {
    throw new Error('NODE_ENV должен быть development, test или production.');
  }
  return environment;
}

function parseLogLevel(raw) {
  const logLevel = raw ?? 'info';
  if (!LOG_LEVELS.has(logLevel)) {
    throw new Error('LOG_LEVEL должен быть debug, info, warn или error.');
  }
  return logLevel;
}

function parseReleaseVersion(raw) {
  const releaseVersion = raw ?? '0.0.0-local';
  if (!/^[\w.-]{1,64}$/.test(releaseVersion)) {
    throw new Error('RELEASE_VERSION должен содержать 1–64 символа: буквы, цифры, ".", "_" и "-".');
  }
  return releaseVersion;
}

// Вариант 7: origin разрешённого клиента задаётся явно. В production wildcard
// запрещён, иначе браузерный CORS перестаёт ограничивать источники запросов.
function parseCorsOrigin(raw, environment) {
  const corsOrigin = raw ?? '*';
  if (corsOrigin === '*') {
    if (environment === 'production') {
      throw new Error('CORS_ORIGIN не может быть "*" при NODE_ENV=production.');
    }
    return '*';
  }
  if (!/^https?:\/\/[^\s/]+$/.test(corsOrigin)) {
    throw new Error('CORS_ORIGIN должен быть "*" или origin вида http://127.0.0.1:5173.');
  }
  return corsOrigin;
}

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }
  const environment = parseEnvironment(env.NODE_ENV);
  const enableDebugReset = parseBoolean(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET');
  if (environment === 'production' && enableDebugReset) {
    throw new Error('ENABLE_DEBUG_RESET=true запрещён при NODE_ENV=production.');
  }
  return {
    host: parseHost(env.API_HOST),
    port: parsePort(env.API_PORT ?? '5505'),
    connectionString,
    enableDebugReset,
    environment,
    logLevel: parseLogLevel(env.LOG_LEVEL),
    releaseVersion: parseReleaseVersion(env.RELEASE_VERSION),
    corsOrigin: parseCorsOrigin(env.CORS_ORIGIN, environment),
  };
}
