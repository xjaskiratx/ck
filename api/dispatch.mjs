import { createApp } from '../server/app.js';
import { connectDB, isDatabaseReady } from '../server/config/db.js';

const app = createApp();
let connection;

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const route = url.searchParams.get('ckApiPath');
  url.searchParams.delete('ckApiPath');
  if (url.pathname === '/api/dispatch' && route) {
    const cleanRoute = route.replace(/^\/+/, '');
    if (!cleanRoute || cleanRoute.includes('..') || cleanRoute.includes('\\') || /[\r\n\0]/.test(cleanRoute)) {
      url.pathname = '/api/__invalid';
    } else {
      url.pathname = `/api/${cleanRoute}`;
    }
  }
  if (!url.pathname.startsWith('/api/') && url.pathname !== '/api') {
    url.pathname = '/api/__invalid';
  }
  req.url = url.pathname + url.search;

  if (process.env.MONGO_URI && !isDatabaseReady()) {
    connection ??= connectDB().catch(() => {
      console.error('MongoDB connection failed.');
    }).finally(() => {
      connection = undefined;
    });
  }
  await connection;
  return app(req, res);
}
