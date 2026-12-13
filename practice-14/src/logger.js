import { randomUUID } from 'node:crypto';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const SECRET_KEYS = new Set(['password', 'authorization', 'cookie', 'connectionstring']);

function redact(value, seen = new WeakSet()) {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (seen.has(value)) {
    return '[Circular]';
  }
  seen.add(value);
  if (Array.isArray(value)) {
    return value.map((item) => redact(item, seen));
  }
  const result = {};
  for (const [key, item] of Object.entries(value)) {
    result[key] = SECRET_KEYS.has(key.toLowerCase()) ? '[REDACTED]' : redact(item, seen);
  }
  return result;
}

function defaultClock() {
  return {
    timestamp: () => new Date().toISOString(),
    now: () => performance.now(),
  };
}

export function createLogger({
  level = 'info',
  output = process.stdout,
  clock = defaultClock(),
} = {}) {
  const threshold = LEVELS[level];
  if (threshold === undefined) {
    throw new Error('Уровень логов должен быть debug, info, warn или error.');
  }

  const write = (eventLevel, event, fields = {}) => {
    if (LEVELS[eventLevel] < threshold) {
      return false;
    }
    const record = {
      timestamp: clock.timestamp?.() ?? new Date().toISOString(),
      level: eventLevel,
      event,
      ...redact(fields),
    };
    output.write(`${JSON.stringify(record)}\n`);
    return true;
  };

  return {
    debug: (event, fields) => write('debug', event, fields),
    info: (event, fields) => write('info', event, fields),
    warn: (event, fields) => write('warn', event, fields),
    error: (event, fields) => write('error', event, fields),
    level,
  };
}

export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = defaultClock(),
} = {}) {
  if (!logger || typeof logger.info !== 'function') {
    throw new TypeError('requestLogger требуется logger.');
  }
  return (req, res, next) => {
    const requestId = createRequestId();
    const startedAt = clock.now();
    req.requestId = requestId;
    res.set('X-Request-Id', requestId);
    res.once('finish', () => {
      logger.info('http_request', {
        requestId,
        method: req.method,
        path: req.originalUrl.split('?')[0],
        status: res.statusCode,
        durationMs: Math.round((clock.now() - startedAt) * 10) / 10,
      });
    });
    next();
  };
}
