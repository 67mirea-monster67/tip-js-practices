function parsePort(raw) {
  if (!/^[1-9]\d*$/.test(raw)) {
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

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL. Создайте .env по образцу .env.example.');
  }
  const host = env.API_HOST ?? '127.0.0.1';
  const environment = env.NODE_ENV ?? 'development';
  const logLevel = env.LOG_LEVEL ?? 'info';
  const releaseVersion = env.RELEASE_VERSION ?? '0.0.0-local';
  if (!/^\S{1,255}$/.test(host)) {
    throw new Error('API_HOST');
  }
  if (!['development', 'production', 'test'].includes(environment)) {
    throw new Error('NODE_ENV');
  }
  if (!['debug', 'info', 'warn', 'error'].includes(logLevel)) {
    throw new Error('LOG_LEVEL');
  }
  if (!/^[A-Za-z0-9_.-]{1,64}$/.test(releaseVersion)) {
    throw new Error('RELEASE_VERSION');
  }
  if (environment === 'production' && env.ENABLE_DEBUG_RESET === 'true') {
    throw new Error('ENABLE_DEBUG_RESET');
  }
  return {
    host,
    environment,
    logLevel,
    releaseVersion,
    port: parsePort(env.API_PORT ?? '5505'),
    connectionString,
    enableDebugReset: parseBoolean(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET'),
  };
}
