export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve().then(() => handler(req, res, next)).catch(next);

export function requiredText(value, label, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new HttpError(400, `${label} is required and must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

export function quantity(value) {
  if (!Number.isInteger(value) || value < 1 || value > 10000) {
    throw new HttpError(400, 'Quantity must be a whole number from 1 to 10000.');
  }
  return value;
}

export function rateLimit(max, windowMs) {
  let resetAt = Date.now() + windowMs;
  const counts = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (now >= resetAt || counts.size >= 10000) {
      counts.clear();
      resetAt = now + windowMs;
    }
    const key = req.ip || 'unknown';
    const count = (counts.get(key) || 0) + 1;
    counts.set(key, count);
    if (count > max) {
      res.set('Retry-After', String(Math.ceil((resetAt - now) / 1000)));
      return next(new HttpError(429, 'Too many requests. Try again shortly.'));
    }
    next();
  };
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON.' });
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request is too large.' });
  if (error instanceof HttpError) return res.status(error.status).json({ message: error.message });
  console.error('API request failed:', req.id, error.name);
  res.status(500).json({ message: 'Internal server error.', requestId: req.id });
}
