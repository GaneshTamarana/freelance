/**
 * One-shot migration: collapse duplicate UserSession rows.
 *
 * For every (userId, userAgent) group that has more than one document,
 * keep the most-recently-active one and delete the rest.
 *
 * Run once:
 *   node backend/scripts/dedup-sessions.mjs
 *
 * Reads MONGODB_URI from environment (or .env in CWD).
 */

import 'dotenv/config';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('ERROR: MONGODB_URI environment variable is not set.');
  process.exit(1);
}

const DB_NAME = new URL(uri).pathname.slice(1) || 'eduprova';

async function run() {
  const client = new MongoClient(uri);
  await client.connect();
  console.log(`Connected to MongoDB (db: ${DB_NAME})`);

  const db = client.db(DB_NAME);
  const col = db.collection('usersessions');

  // Group by userId + userAgent, pick the newest, collect IDs of the rest
  const pipeline = [
    {
      $sort: { lastActive: -1 },
    },
    {
      $group: {
        _id: { userId: '$userId', userAgent: '$userAgent' },
        keepId: { $first: '$_id' },
        allIds: { $push: '$_id' },
      },
    },
    {
      $project: {
        keepId: 1,
        toDelete: {
          $filter: {
            input: '$allIds',
            as: 'id',
            cond: { $ne: ['$$id', '$keepId'] },
          },
        },
      },
    },
    { $match: { 'toDelete.0': { $exists: true } } },
  ];

  const groups = await col.aggregate(pipeline).toArray();
  const toDelete = groups.flatMap((g) => g.toDelete);

  if (toDelete.length === 0) {
    console.log('No duplicate sessions found. Nothing to do.');
    await client.close();
    return;
  }

  console.log(
    `Found ${groups.length} user/device groups with duplicates. Deleting ${toDelete.length} stale rows…`,
  );

  const result = await col.deleteMany({ _id: { $in: toDelete } });
  console.log(`Deleted ${result.deletedCount} duplicate session document(s).`);

  await client.close();
  console.log('Done.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
