import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';

await connectDB();
const port = Number(process.env.PORT || 5001);
const host = process.env.HOST || '127.0.0.1';
createApp().listen(port, host, () => console.log(`API listening on http://${host}:${port}`));
