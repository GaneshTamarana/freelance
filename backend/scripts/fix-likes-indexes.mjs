/**
 * One-time migration: drop stale sparse indexes on the `likes` collection.
 * Run with: node scripts/fix-likes-indexes.mjs
 *
 * The old `{ commentId_1_userId_1, sparse: true }` index caused
 * E11000 duplicate key errors because Mongoose stores unset optional
 * ObjectId fields as `null`, and MongoDB's sparse index still indexes null.
 * The new indexes use partialFilterExpression to skip null values entirely.
 */

import { MongoClient } from 'mongodb';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load .env manually (no dotenv dependency needed)
const envPath = resolve(__dirname, '../.env');
const envVars = {};
try {
  const raw = readFileSync(envPath, 'utf8');
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    envVars[key] = val;
  }
} catch (e) {
  console.error('Could not read .env file:', e.message);
  process.exit(1);
}

const mongoUri = envVars.MONGODB_URI || envVars.MONGO_URI || envVars.DATABASE_URL;
if (!mongoUri) {
  console.error('❌ No MongoDB URI found in .env (tried MONGODB_URI, MONGO_URI, DATABASE_URL)');
  process.exit(1);
}

const INDEXES_TO_DROP = ['commentId_1_userId_1', 'postId_1_userId_1'];

async function run() {
  const client = new MongoClient(mongoUri);
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');

    // Infer DB name from URI or fall back to 'eduprova'
    const uriDb = mongoUri.split('/').pop()?.split('?')[0];
    const dbName = uriDb || 'eduprova';
    const db = client.db(dbName);
    const col = db.collection('likes');

    // List existing indexes
    const existing = await col.indexes();
    console.log('\nExisting indexes on `likes`:');
    existing.forEach(idx => console.log(' -', idx.name, JSON.stringify(idx.key)));

    let dropped = 0;
    for (const indexName of INDEXES_TO_DROP) {
      const found = existing.find(i => i.name === indexName);
      if (found) {
        // Only drop if it's the OLD sparse index (no partialFilterExpression)
        if (found.sparse && !found.partialFilterExpression) {
          await col.dropIndex(indexName);
          console.log(`\n🗑️  Dropped stale sparse index: ${indexName}`);
          dropped++;
        } else {
          console.log(`\n✅ Index "${indexName}" already has correct definition, skipping.`);
        }
      } else {
        console.log(`\nℹ️  Index "${indexName}" not found, skipping.`);
      }
    }

    if (dropped > 0) {
      console.log(`\n✅ Dropped ${dropped} stale index(es). Restart the NestJS server to recreate them with partialFilterExpression.`);
    } else {
      console.log('\nℹ️  No stale indexes needed dropping. Make sure to restart the server anyway to apply schema changes.');
    }
  } finally {
    await client.close();
  }
}

run().catch(err => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
