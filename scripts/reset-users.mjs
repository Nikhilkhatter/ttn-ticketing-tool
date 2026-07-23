import { connectDB } from '../lib/db/connect.js';
import User from '../lib/models/User.js';
import { loadEnvFile } from './lib/load-env.mjs';

async function resetUsers() {
  loadEnvFile();
  await connectDB();

  const result = await User.deleteMany({});
  console.log(`Deleted ${result.deletedCount} users`);
}

resetUsers()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Reset users failed:', error);
    process.exit(1);
  });
