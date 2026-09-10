require('dotenv').config();
const Redis = require('ioredis');

async function run() {
  const redis = new Redis(process.env.REDIS_URL || 'redis://127.0.0.1:6379');
  
  const stream1 = redis.scanStream({ match: 'count:likes:*', count: 100 });
  const stream2 = redis.scanStream({ match: 'cache:feed:*', count: 100 });
  
  let deletedKeys = 0;
  
  const processStream = (stream) => {
    return new Promise((resolve, reject) => {
      stream.on('data', async (keys) => {
        if (keys.length) {
          const pipeline = redis.pipeline();
          keys.forEach(key => pipeline.del(key));
          await pipeline.exec();
          deletedKeys += keys.length;
          console.log(`Deleted ${keys.length} keys...`);
        }
      });
      stream.on('end', resolve);
      stream.on('error', reject);
    });
  };

  try {
    await processStream(stream1);
    await processStream(stream2);
    console.log(`✅ Cache cleaned successfully! Total keys deleted: ${deletedKeys}`);
  } catch (error) {
    console.error('Error cleaning cache:', error);
  } finally {
    redis.disconnect();
  }
}

run().catch(console.error);
