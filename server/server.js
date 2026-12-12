import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';

await connectDB();
const port = Number(process.env.PORT || 5001);
const host = process.env.HOST || '127.0.0.1';
const server = createApp().listen(port, host, () => console.log(`API listening on http://${host}:${port}`));

const shutdown = () => {
  server.close(async () => {
    await mongoose.disconnect().catch(() => {});
    process.exit(0);
  });
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
