import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Emulate __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/eduprova';

async function cleanSeededFreelancers() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB for cleanup...');

    const db = mongoose.connection.db;

    // Identify demo users based on unique seed script signature
    // The seed script used emails starting with "toprated" and ending with "@example.com"
    // and username starting with "toprated_"
    const query = {
      username: { $regex: /^toprated_/i },
      emailHash: { $exists: true }
    };

    const usersToDelete = await db.collection('users').find(query).toArray();
    
    if (usersToDelete.length === 0) {
      console.log('No seeded demo users found in the database. Cleanup already completed or seed script was never run.');
      return;
    }

    const userIds = usersToDelete.map(u => u._id);
    
    console.log(`Found ${userIds.length} seeded demo users. Proceeding to delete...`);

    // Delete associated freelancer profiles
    const sellerDeleteResult = await db.collection('freelancerprofiles').deleteMany({ userId: { $in: userIds } });
    console.log(`Deleted ${sellerDeleteResult.deletedCount} associated seller profiles.`);

    // Delete users
    const userDeleteResult = await db.collection('users').deleteMany({ _id: { $in: userIds } });
    console.log(`Deleted ${userDeleteResult.deletedCount} seeded user accounts.`);

    console.log('Cleanup completed successfully. Genuine users were untouched.');
  } catch (err) {
    console.error('Error during cleanup:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

cleanSeededFreelancers();
