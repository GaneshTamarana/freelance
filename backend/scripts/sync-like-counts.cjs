require('dotenv').config();
const { MongoClient } = require('mongodb');

async function run() {
  const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eduprova');
  await client.connect();
  const db = client.db();
  
  console.log('🔄 Syncing post like counts...');
  
  // Aggregate actual like counts per post
  const postLikes = await db.collection('likes').aggregate([
    { $match: { postId: { $exists: true, $ne: null } } },
    { $group: { _id: '$postId', actualCount: { $sum: 1 } } }
  ]).toArray();

  const postLikesMap = new Map();
  postLikes.forEach(pl => postLikesMap.set(pl._id.toString(), pl.actualCount));

  // Get all posts to update
  const allPosts = await db.collection('posts').find({}).project({ _id: 1, likeCount: 1 }).toArray();
  
  let postsUpdated = 0;
  const postBulkOps = [];

  for (const post of allPosts) {
    const expected = post.likeCount || 0;
    const actual = postLikesMap.get(post._id.toString()) || 0;
    
    if (expected !== actual) {
      postBulkOps.push({
        updateOne: {
          filter: { _id: post._id },
          update: { $set: { likeCount: actual } }
        }
      });
      postsUpdated++;
      console.log(`Post ${post._id}: likeCount changed from ${expected} to ${actual}`);
    }
  }

  if (postBulkOps.length > 0) {
    await db.collection('posts').bulkWrite(postBulkOps);
    console.log(`✅ Fixed ${postsUpdated} posts.`);
  } else {
    console.log('✅ All posts are already in sync.');
  }

  console.log('\n🔄 Syncing comment like counts...');
  
  // Aggregate actual like counts per comment
  const commentLikes = await db.collection('likes').aggregate([
    { $match: { commentId: { $exists: true, $ne: null } } },
    { $group: { _id: '$commentId', actualCount: { $sum: 1 } } }
  ]).toArray();

  const commentLikesMap = new Map();
  commentLikes.forEach(cl => commentLikesMap.set(cl._id.toString(), cl.actualCount));

  // Get all comments to update
  const allComments = await db.collection('comments').find({}).project({ _id: 1, likeCount: 1 }).toArray();
  
  let commentsUpdated = 0;
  const commentBulkOps = [];

  for (const comment of allComments) {
    const expected = comment.likeCount || 0;
    const actual = commentLikesMap.get(comment._id.toString()) || 0;
    
    if (expected !== actual) {
      commentBulkOps.push({
        updateOne: {
          filter: { _id: comment._id },
          update: { $set: { likeCount: actual } }
        }
      });
      commentsUpdated++;
    }
  }

  if (commentBulkOps.length > 0) {
    await db.collection('comments').bulkWrite(commentBulkOps);
    console.log(`✅ Fixed ${commentsUpdated} comments.`);
  } else {
    console.log('✅ All comments are already in sync.');
  }
  
  // Also clean up Redis cache to make sure UI fetches fresh data
  console.log('\n🧹 You should probably flush Redis cache for likes `redis-cli KEYS "count:likes:*" | xargs redis-cli DEL` or similar, or they will eventually expire.');

  await client.close();
}

run().catch(console.error);
