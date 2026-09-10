import mongoose from 'mongoose';
import * as dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '.env') });

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const db = mongoose.connection.db;
  const acts = await db.collection('activities').find({ type: 'post_comment' }).sort({ createdAt: -1 }).limit(5).toArray();
  console.log('Activities found:', acts.length);
  if (acts.length > 0) {
    console.log('First activity userId:', acts[0].userId.toString());
  }
  await mongoose.disconnect();
}

run().catch(console.error);
