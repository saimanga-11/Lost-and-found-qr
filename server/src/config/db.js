import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const dataPath = resolve(dirname(fileURLToPath(import.meta.url)), '../../.data');
let memoryServer;

export async function connectToDatabase() {
  let connectionString = process.env.MONGODB_URI?.trim();

  if (!connectionString) {
    await mkdir(dataPath, { recursive: true });
    memoryServer = await MongoMemoryServer.create({
      instance: { dbPath: dataPath },
    });
    connectionString = memoryServer.getUri();
    console.log(`Using local MongoDB data at ${dataPath}`);
  }

  await mongoose.connect(connectionString);
  console.log('Connected to MongoDB');
}

export async function disconnectFromDatabase() {
  await mongoose.disconnect();

  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = undefined;
  }
}