/**
 * One-time migration: populate teacherVerificationStatus and freelancerVerificationStatus
 * on the users collection.
 * Run with: node scripts/migrate-verification-statuses.mjs
 */

import { MongoClient } from 'mongodb';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';

dns.setDefaultResultOrder('ipv4first');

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

async function run() {
  const client = new MongoClient(mongoUri);
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');

    // Infer DB name from URI or fall back to 'eduprova'
    const uriDb = mongoUri.split('/').pop()?.split('?')[0];
    const dbName = uriDb || 'eduprova';
    const db = client.db(dbName);
    const col = db.collection('users');

    // Find users missing either field
    const query = {
      $or: [
        { teacherVerificationStatus: { $exists: false } },
        { freelancerVerificationStatus: { $exists: false } }
      ]
    };

    const users = await col.find(query).toArray();
    console.log(`Found ${users.length} user records requiring verification status migration.`);

    let migratedCount = 0;

    for (const user of users) {
      const updateFields = {};
      const roles = user.roles || [];
      const isVerified = !!user.isVerified;

      if (user.teacherVerificationStatus === undefined) {
        if (roles.includes('TEACHER')) {
          updateFields.teacherVerificationStatus = isVerified ? 'VERIFIED' : 'PENDING';
        } else {
          updateFields.teacherVerificationStatus = 'NONE';
        }
      }

      if (user.freelancerVerificationStatus === undefined) {
        if (roles.includes('FREELANCER')) {
          updateFields.freelancerVerificationStatus = isVerified ? 'VERIFIED' : 'PENDING';
        } else {
          updateFields.freelancerVerificationStatus = 'NONE';
        }
      }

      if (Object.keys(updateFields).length > 0) {
        await col.updateOne({ _id: user._id }, { $set: updateFields });
        migratedCount++;
      }
    }

    console.log(`\n🎉 Migration complete. Successfully updated ${migratedCount} user records.`);
  } finally {
    await client.close();
  }
}

run().catch(err => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
