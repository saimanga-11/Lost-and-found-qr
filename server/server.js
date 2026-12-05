import 'dotenv/config';
import app from './app.js';
import {
  connectToDatabase,
  disconnectFromDatabase,
} from './src/config/db.js';

const port = Number(process.env.PORT) || 5000;
let httpServer;
let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log(`${signal} received; shutting down`);

  try {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    await disconnectFromDatabase();
    process.exit(0);
  } catch (error) {
    console.error('Failed to shut down cleanly:', error.message);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

async function startServer() {
  if (!process.env.JWT_SECRET?.trim()) {
    throw new Error('JWT_SECRET is required');
  }

  await connectToDatabase();
  httpServer = app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});