const DEFAULTS = Object.freeze({
  loginWindowMs: 15 * 60 * 1000,
  loginMax: 5,
  registerWindowMs: 60 * 60 * 1000,
  registerMax: 5
});
const MAX_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_REQUESTS = 10000;
const MAX_TRACKED_IPS = 25000;
const OVERFLOW_KEY = '__rate_limit_capacity__';

const readPositiveInteger = (env, name, fallback, maximum) => {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) {
    throw new Error(`${name} must be a positive whole number.`);
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
    throw new Error(`${name} must be between 1 and ${maximum}.`);
  }
  return value;
};

const readConfiguration = (env) => ({
  loginWindowMs: readPositiveInteger(env, 'AUTH_LOGIN_RATE_LIMIT_WINDOW_MS', DEFAULTS.loginWindowMs, MAX_WINDOW_MS),
  loginMax: readPositiveInteger(env, 'AUTH_LOGIN_RATE_LIMIT_MAX', DEFAULTS.loginMax, MAX_REQUESTS),
  registerWindowMs: readPositiveInteger(env, 'AUTH_REGISTER_RATE_LIMIT_WINDOW_MS', DEFAULTS.registerWindowMs, MAX_WINDOW_MS),
  registerMax: readPositiveInteger(env, 'AUTH_REGISTER_RATE_LIMIT_MAX', DEFAULTS.registerMax, MAX_REQUESTS)
});

const createIpLimiter = ({ windowMs, max, message, skipSuccessfulRequests = false }) => {
  const buckets = new Map();

  const pruneExpired = (now) => {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  };

  const cleanupTimer = setInterval(() => pruneExpired(Date.now()), Math.min(windowMs, 60_000));
  cleanupTimer.unref?.();

  return (req, res, next) => {
    const now = Date.now();
    let key = req.ip || req.socket?.remoteAddress || 'unknown';
    let bucket = buckets.get(key);
    if (bucket?.resetAt <= now) {
      buckets.delete(key);
      bucket = undefined;
    }

    if (!bucket) {
      if (buckets.size >= MAX_TRACKED_IPS) {
        pruneExpired(now);
        if (buckets.size >= MAX_TRACKED_IPS) key = OVERFLOW_KEY;
      }
      bucket = buckets.get(key);
      if (!bucket || bucket.resetAt <= now) {
        bucket = { count: 0, resetAt: now + windowMs };
        buckets.set(key, bucket);
      }
    } else {
      // Keep frequently used IP entries near the end so capacity eviction drops cold entries first.
      buckets.delete(key);
      buckets.set(key, bucket);
    }

    const resetSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, max - bucket.count - 1)));
    res.setHeader('RateLimit-Reset', String(resetSeconds));

    if (bucket.count >= max) {
      res.setHeader('Retry-After', String(resetSeconds));
      return res.status(429).json({ success: false, message });
    }

    bucket.count += 1;
    if (skipSuccessfulRequests) {
      res.once('finish', () => {
        if (res.statusCode < 400 && buckets.get(key) === bucket) {
          bucket.count = Math.max(0, bucket.count - 1);
        }
      });
    }
    return next();
  };
};

export const createAuthRateLimiters = (env = process.env) => {
  const config = readConfiguration(env);
  return {
    loginLimiter: createIpLimiter({
      windowMs: config.loginWindowMs,
      max: config.loginMax,
      skipSuccessfulRequests: true,
      message: 'Too many unsuccessful login attempts. Please try again later.'
    }),
    registerLimiter: createIpLimiter({
      windowMs: config.registerWindowMs,
      max: config.registerMax,
      message: 'Too many registration attempts. Please try again later.'
    })
  };
};
