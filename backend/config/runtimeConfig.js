const DEFAULT_PORT = 5000;
const DEFAULT_HOST = '0.0.0.0';
const DEFAULT_DEV_ORIGINS = ['http://localhost:5173'];

const parsePort = (value, name, fallback) => {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw new Error(`${name} must be an integer from 1 to 65535.`);
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`${name} must be an integer from 1 to 65535.`);
  return port;
};

const normalizeOrigin = (value) => {
  if (!value || value.includes('*')) throw new Error('CORS_ALLOWED_ORIGINS must contain explicit HTTP(S) origins; wildcard origins are not allowed.');
  let parsed;
  try { parsed = new URL(value); }
  catch { throw new Error('CORS_ALLOWED_ORIGINS contains an invalid origin.'); }
  if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password ||
      parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error('CORS_ALLOWED_ORIGINS entries must be HTTP(S) origins without paths or credentials.');
  }
  return parsed.origin;
};

export const getRuntimeConfig = (env = process.env) => {
  const isProduction = env.NODE_ENV?.toLowerCase() === 'production';
  const rawOrigins = env.CORS_ALLOWED_ORIGINS?.trim();
  if (isProduction && !rawOrigins) {
    throw new Error('CORS_ALLOWED_ORIGINS must be explicitly configured in production.');
  }

  const allowedOrigins = rawOrigins
    ? [...new Set(rawOrigins.split(',').map((origin) => normalizeOrigin(origin.trim())))]
    : DEFAULT_DEV_ORIGINS;

  return {
    port: parsePort(env.PORT, 'PORT', DEFAULT_PORT),
    host: env.HOST?.trim() || DEFAULT_HOST,
    allowedOrigins: new Set(allowedOrigins)
  };
};

export const validateDatabaseEnvironment = (env = process.env) => {
  for (const name of ['DB_HOST', 'DB_USER', 'DB_NAME']) {
    if (typeof env[name] !== 'string' || !env[name].trim()) {
      throw new Error(`${name} must be configured before starting the API.`);
    }
  }
  parsePort(env.DB_PORT, 'DB_PORT', 3306);
};
