require('dotenv').config();
const { MongoClient } = require('mongodb');

async function run() {
  const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eduprova');
  await client.connect();
  const db = client.db();
  
  console.log('🔄 Syncing post comment counts...');
  
  // Aggregate actual comment counts per post (only non-deleted comments)
  const postComments = await db.collection('comments').aggregate([
    { $match: { isDeleted: { $ne: true } } },
    { $group: { _id: '$postId', actualCount: { $sum: 1 } } }
  ]).toArray();

  const postCommentsMap = new Map();
  postComments.forEach(pc => postCommentsMap.set(pc._id.toString(), pc.actualCount));

  // Get all posts to update
  const allPosts = await db.collection('posts').find({}).project({ _id: 1, commentCount: 1 }).toArray();
  
  let postsUpdated = 0;
  const postBulkOps = [];

  for (const post of allPosts) {
    const expected = post.commentCount || 0;
    const actual = postCommentsMap.get(post._id.toString()) || 0;
    
    if (expected !== actual) {
      postBulkOps.push({
        updateOne: {
          filter: { _id: post._id },
          update: { $set: { commentCount: actual } }
        }
      });
      postsUpdated++;
      console.log(`Post ${post._id}: commentCount changed from ${expected} to ${actual}`);
    }
  }

  if (postBulkOps.length > 0) {
    await db.collection('posts').bulkWrite(postBulkOps);
    console.log(`✅ Fixed ${postsUpdated} posts.`);
  } else {
    console.log('✅ All posts are already in sync.');
  }

  console.log('\n🔄 Syncing comment reply counts...');
  
  // Aggregate actual reply counts per comment
  const commentReplies = await db.collection('comments').aggregate([
    { $match: { parentCommentId: { $exists: true, $ne: null }, isDeleted: { $ne: true } } },
    { $group: { _id: '$parentCommentId', actualCount: { $sum: 1 } } }
  ]).toArray();

  const commentRepliesMap = new Map();
  commentReplies.forEach(cr => commentRepliesMap.set(cr._id.toString(), cr.actualCount));

  // Get all comments to update
  const allComments = await db.collection('comments').find({}).project({ _id: 1, replyCount: 1 }).toArray();
  
  let commentsUpdated = 0;
  const commentBulkOps = [];

  for (const comment of allComments) {
    const expected = comment.replyCount || 0;
    const actual = commentRepliesMap.get(comment._id.toString()) || 0;
    
    if (expected !== actual) {
      commentBulkOps.push({
        updateOne: {
          filter: { _id: comment._id },
          update: { $set: { replyCount: actual } }
        }
      });
      commentsUpdated++;
      console.log(`Comment ${comment._id}: replyCount changed from ${expected} to ${actual}`);
    }
  }

  if (commentBulkOps.length > 0) {
    await db.collection('comments').bulkWrite(commentBulkOps);
    console.log(`✅ Fixed ${commentsUpdated} comments.`);
  } else {
    console.log('✅ All comments are already in sync.');
  }

  await client.close();
}

run().catch(console.error);
