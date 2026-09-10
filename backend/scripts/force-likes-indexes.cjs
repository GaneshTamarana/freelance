require('dotenv').config();
const { MongoClient } = require('mongodb');

async function run() {
  const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eduprova');
  await client.connect();
  const db = client.db();
  const collection = db.collection('likes');
  
  console.log('🔄 Forcing correct likes indexes...');
  
  const existingIndexes = await collection.indexes();
  
  for (const idx of existingIndexes) {
    if (idx.name === 'postId_1_userId_1' || idx.name === 'commentId_1_userId_1') {
      console.log(`🗑️ Dropping existing index: ${idx.name}`);
      await collection.dropIndex(idx.name);
    }
  }

  console.log('✅ Creating postId_1_userId_1 index with partialFilterExpression');
  await collection.createIndex(
    { postId: 1, userId: 1 },
    { 
      unique: true, 
      partialFilterExpression: { postId: { $exists: true, $type: "objectId" } }
    }
  );

  console.log('✅ Creating commentId_1_userId_1 index with partialFilterExpression');
  await collection.createIndex(
    { commentId: 1, userId: 1 },
    { 
      unique: true, 
      partialFilterExpression: { commentId: { $exists: true, $type: "objectId" } }
    }
  );

  console.log('✅ Index correction complete!');
  
  const finalIndexes = await collection.indexes();
  console.log(JSON.stringify(finalIndexes, null, 2));

  await client.close();
}

run().catch(console.error);
