function closeServer(server) {
  if (!server || typeof server.close !== 'function') {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

export function createShutdown({ server, pool, logger, timeoutMs = 10_000 } = {}) {
  let pending;

  const run = async (signal) => {
    let timer;
    const timeout = new Promise((resolve, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`Завершение не уложилось в ${timeoutMs} мс.`));
      }, timeoutMs);
      timer.unref?.();
    });

    const stop = (async () => {
      await closeServer(server);
      if (pool && typeof pool.end === 'function') {
        await pool.end();
      }
      logger?.info?.('shutdown_complete', { signal });
    })();

    try {
      await Promise.race([stop, timeout]);
    } finally {
      clearTimeout(timer);
    }
    return { stopped: true };
  };

  // Повторный вызов возвращает тот же promise: ресурсы закрываются один раз.
  return function shutdown(signal = 'manual') {
    if (!pending) {
      pending = run(signal).catch((error) => {
        logger?.error?.('shutdown_failed', { signal, reason: error.message });
        throw error;
      });
    }
    return pending;
  };
}
