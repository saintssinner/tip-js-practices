import { Router } from 'express';

function unavailable(ping) {
  return ping().then(
    (ok) => ok === true,
    () => false,
  );
}

export function createHealthRouter({ store, releaseVersion = '0.0.0-local' } = {}) {
  if (!store || typeof store.ping !== 'function') {
    throw new TypeError('Для health endpoints требуется хранилище с ping().');
  }
  const router = Router();

  // Liveness: процесс принимает HTTP-запросы. К базе не обращаемся.
  router.get('/live', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Readiness: можно ли направлять прикладные запросы. Ошибка базы — 503.
  router.get('/ready', async (req, res) => {
    const ready = await unavailable(() => store.ping());
    if (!ready) {
      return res.status(503).json({ status: 'not_ready', version: releaseVersion });
    }
    res.json({ status: 'ready', version: releaseVersion });
  });

  return router;
}
