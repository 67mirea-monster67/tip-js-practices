import { Router } from 'express';
export function createHealthRouter({ store, releaseVersion: version }) {
  const router = Router({ caseSensitive: true });
  router.get('/live', (req, res) => res.json({ status: 'ok' }));
  router.get('/ready', async (req, res) => {
    try {
      if (await store.ping()) {
        return res.json({ status: 'ready', version });
      }
    } catch {
      // Сведения драйвера не должны попадать в HTTP-ответ.
    }
    res.status(503).json({ status: 'not_ready', version });
  });
  return router;
}
