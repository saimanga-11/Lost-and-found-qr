import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectToDatabase, disconnectFromDatabase } from '../src/config/db.js';
import User from '../src/models/User.js';
import Item from '../src/models/Item.js';
import FoundReport from '../src/models/FoundReport.js';
import { deletePhoto } from '../src/utils/photoStorage.js';

const email = 'demo@lostandfound.test';
const password = 'Demo-Password-123!';
const day = 24 * 60 * 60 * 1000;

async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo seed cannot run in production');

  const baseUrl = (process.env.PUBLIC_APP_URL ?? 'http://localhost:5173').trim();
  let parsedUrl;
  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new Error('PUBLIC_APP_URL must be a valid http(s) URL');
  }
  if (!['http:', 'https:'].includes(parsedUrl.protocol) || parsedUrl.search || parsedUrl.hash) {
    throw new Error('PUBLIC_APP_URL must be a valid http(s) URL without a query or fragment');
  }
  const publicUrl = parsedUrl.href.replace(/\/+$/, '');

  await connectToDatabase();
  const passwordHash = await bcrypt.hash(password, 10);
  const owner = await User.findOneAndUpdate(
    { email },
    { $set: { name: 'Demo Owner', passwordHash }, $setOnInsert: { email } },
    { upsert: true, new: true, runValidators: true },
  );

  const oldItems = await Item.find({ ownerId: owner._id }).select('photoUrl');
  const itemIds = oldItems.map((item) => item._id);
  await FoundReport.deleteMany({ itemId: { $in: itemIds } });
  await Item.deleteMany({ ownerId: owner._id });
  for (const item of oldItems) {
    if (item.photoUrl && !(await Item.exists({ photoUrl: item.photoUrl }))) {
      await deletePhoto(item.photoUrl);
    }
  }

  const items = await Item.create([
    { ownerId: owner._id, name: 'Silver Dell laptop', type: 'laptop', status: 'lost', description: 'A silver laptop in a dark blue sleeve, last seen near the library.', rewardNote: 'A small thank-you reward is available.' },
    { ownerId: owner._id, name: 'Navy blue backpack', type: 'bag', status: 'active', description: 'A navy backpack with a water bottle pocket and a stitched mountain patch.', rewardNote: 'Coffee is on me if you return it.' },
    { ownerId: owner._id, name: 'Keys with red keyring', type: 'keys', status: 'lost', description: 'Several house keys on a red fabric keyring, possibly lost near the station.', rewardNote: 'Reward offered for their safe return.' },
    { ownerId: owner._id, name: 'Green city bike', type: 'bike', status: 'recovered', description: 'A green commuter bicycle with a black basket and a rear light.', rewardNote: 'Thank you for helping reunite it with its owner.' },
  ]);

  const now = Date.now();
  const reports = await FoundReport.create([
    { itemId: items[0]._id, message: 'I saw a laptop sleeve at the library help desk.', finderContact: 'finder@example.com', status: 'new', createdAt: new Date(now - day) },
    { itemId: items[0]._id, message: 'A laptop was left on a table.\nI handed it to the front desk.', status: 'read', createdAt: new Date(now - 2 * day) },
    { itemId: items[1]._id, message: 'A blue backpack was found near the bus stop.', status: 'new', location: { lat: 13.083, lng: 80.27 }, createdAt: new Date(now - 3 * day) },
    { itemId: items[2]._id, message: 'I found a red keyring by the station entrance.', finderContact: '+91 90000 12345', status: 'new', createdAt: new Date(now - 4 * day) },
    { itemId: items[2]._id, message: 'The station staff may have these keys.', status: 'read', createdAt: new Date(now - 5 * day) },
    { itemId: items[3]._id, message: 'The bicycle has been returned to its owner.', status: 'resolved', createdAt: new Date(now - 6 * day) },
  ]);

  console.log(`Demo login: ${email} / ${password}`);
  for (const item of items) console.log(`${item.name} (${item.status}): ${publicUrl}/t/${item.tagId}`);
  console.log(`Reports created: ${reports.length}`);
}

try {
  await seed();
} catch (error) {
  console.error(error.message.startsWith('Demo seed') || error.message.startsWith('PUBLIC_APP_URL')
    ? error.message : 'Demo seed failed. Check the database connection and ensure the server is stopped.');
  process.exitCode = 1;
} finally {
  try {
    await disconnectFromDatabase();
  } catch {
    console.error('Failed to close the demo seed database connection.');
    process.exitCode = 1;
  }
}
