import { randomUUID } from 'node:crypto';
const levels = ['debug', 'info', 'warn', 'error'];
function redact(key, value) {
  return /^(password|authorization|cookie|connectionString)$/i.test(key) ? '[REDACTED]' : value;
}
export function createLogger({
  level = 'info',
  output = (line) => process.stdout.write(line),
  clock = () => new Date().toISOString(),
} = {}) {
  return Object.fromEntries(
    levels.map((name, index) => [
      name,
      (event, fields = {}) => {
        if (index < levels.indexOf(level)) {
          return;
        }
        const entry = { ...fields, timestamp: clock(), level: name, event };
        output(JSON.stringify(entry, redact) + '\n');
      },
    ]),
  );
}
export function requestLogger({
  logger,
  createRequestId = randomUUID,
  clock = () => performance.now(),
}) {
  return (req, res, next) => {
    const start = clock();
    const incoming = req.get('X-Request-Id');
    const requestId =
      incoming && /^[A-Za-z0-9._-]{1,64}$/.test(incoming) ? incoming : createRequestId();
    res.set('X-Request-Id', requestId);
    const path = req.path;
    res.once('finish', () =>
      logger.info('http_request', {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs: Number((clock() - start).toFixed(2)),
      }),
    );
    next();
  };
}
