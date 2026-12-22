export function createShutdown({ server, pool, logger, timeoutMs = 10000 }) {
  let pending;
  async function close() {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    await pool.end();
  }
  return (signal) => {
    if (!pending) {
      let timer;
      const deadline = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Shutdown timeout')), timeoutMs);
      });
      pending = Promise.race([close(), deadline])
        .then(() => logger.info('shutdown_complete', { signal }))
        .finally(() => clearTimeout(timer));
    }
    return pending;
  };
}
