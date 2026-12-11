import { Request, Response, NextFunction } from 'express';

/**
 * Minimal fixed-window rate limiter (no external dependencies).
 * Guards sensitive endpoints such as login/register against brute forcing.
 */
const WINDOW_MS = 60_000;

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

// Periodically drop expired buckets so the map cannot grow unbounded
const sweep = setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}, WINDOW_MS);
sweep.unref?.();

export const rateLimit = (maxRequestsPerWindow: number) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = `${req.ip || req.socket.remoteAddress}:${req.path}`;
    const now = Date.now();
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
      res.setHeader('Retry-After', Math.ceil(WINDOW_MS / 1000));
      next();
      return;
    }

    bucket.count += 1;
    if (bucket.count > maxRequestsPerWindow) {
      res.setHeader('Retry-After', Math.ceil((bucket.resetAt - now) / 1000));
      res.status(429).json({ message: 'Too many requests. Please slow down and try again shortly.' });
      return;
    }
    next();
  };
};
