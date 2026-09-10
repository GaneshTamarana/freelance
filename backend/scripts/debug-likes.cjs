require('dotenv').config();
const { MongoClient } = require('mongodb');

async function run() {
  const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eduprova');
  await client.connect();
  const db = client.db();
  
  const posts = await db.collection('posts').find({ likeCount: { $gt: 1 } }).project({ caption: 1, likeCount: 1 }).toArray();
  console.log('--- POSTS WITH LIKES ---');
  console.log(posts);

  // Check how many actual documents are in the likes collection for the first one
  if (posts.length > 0) {
    const postLikes = await db.collection('likes').find({ postId: posts[0]._id }).toArray();
    console.log(`\n--- ACTUAL LIKES IN DB FOR POST ${posts[0]._id} ---`);
    console.log(`Expected: ${posts[0].likeCount}, Actual in DB: ${postLikes.length}`);
    console.log(postLikes.map(l => l.userId));
  }

  await client.close();
}

run().catch(console.error);
