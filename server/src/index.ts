import http from 'node:http';
import { env, validateProductionEnv } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { initSocketServer } from './services/socket.js';

async function bootstrap() {
  validateProductionEnv();
  await connectDatabase(env.mongodbUri);
  console.log('Connected to MongoDB');

  const app = createApp();
  const server = http.createServer(app);
  initSocketServer(server);

  server.listen(env.port, () => {
    console.log(`GoodNeighbour API server listening on port ${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
