import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../modules/user/user.model.js';

const backfillUsernames = async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured');
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false });

  const users = await User.find({
    $or: [{ username: { $exists: false } }, { username: null }, { username: '' }],
  })
    .select('_id name email')
    .lean();

  for (const user of users) {
    const rawBase = user.email?.split('@')[0] || user.name;
    const base =
      rawBase
        .toLowerCase()
        .replace(/[^a-z0-9._-]/g, '')
        .slice(0, 21) || 'user';
    const username = `${base}-${String(user._id).slice(-8)}`;
    const collision = await User.exists({ username });
    if (collision) throw new Error(`Generated username collision for user ${user._id}`);

    await User.updateOne(
      {
        _id: user._id,
        $or: [{ username: { $exists: false } }, { username: null }, { username: '' }],
      },
      { $set: { username } },
    );
  }

  await User.collection.createIndex({ username: 1 }, { unique: true, sparse: true });
  console.log(`Backfilled usernames for ${users.length} user account(s)`);
};

backfillUsernames()
  .catch((error) => {
    console.error('Username backfill failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
