import { MongoClient } from 'mongodb';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/eduprova';

async function updateReapplyDates() {
  const client = new MongoClient(MONGODB_URI);
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db();
    const collection = db.collection('recruiterapplications');
    
    const rejectedApplications = await collection.find({
      status: 'rejected',
      reapplyAllowedAfter: { $exists: true, $ne: null }
    }).toArray();
    
    console.log(`Found ${rejectedApplications.length} rejected applications to update`);
    
    for (const appDoc of rejectedApplications) {
      const currentReapplyDate = appDoc.reapplyAllowedAfter;
      const reviewedAt = appDoc.reviewedAt ? new Date(appDoc.reviewedAt) : new Date();
      
      const newReapplyDate = new Date(reviewedAt.getTime() + 2 * 24 * 60 * 60 * 1000);
      
      await collection.findOneAndUpdate(
        { _id: appDoc._id },
        { $set: { reapplyAllowedAfter: newReapplyDate } }
      );
      
      console.log(`Updated application ${appDoc._id}: ${currentReapplyDate} -> ${newReapplyDate}`);
    }
    
    console.log('Done!');
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await client.close();
  }
}

updateReapplyDates();