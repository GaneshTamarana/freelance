import { Redis } from '@upstash/redis';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

if (!url || !token) {
    console.error("❌ Redis credentials not found in .env");
    process.exit(1);
}

async function main() {
    console.log("Connecting to Upstash Redis:", url);
    const redis = new Redis({ url, token });
    const pong = await redis.ping();
    console.log("Ping response:", pong);

    // Let's scan for keys matching live:*
    let cursor = '0';
    const keys = [];
    do {
        const res = await redis.scan(cursor, { match: 'live:*' });
        cursor = res[0];
        if (res[1]) keys.push(...res[1]);
    } while (cursor !== '0' && cursor !== 0);

    console.log(`\nFound ${keys.length} keys in Redis:\n`);
    for (const key of keys) {
        try {
            const ttl = await redis.ttl(key);
            const type = await redis.type(key);
            let val;
            if (type === 'string') {
                val = await redis.get(key);
            } else if (type === 'set') {
                val = await redis.smembers(key);
            } else if (type === 'hash') {
                val = await redis.hgetall(key);
            } else if (type === 'zset') {
                val = await redis.zrange(key, 0, -1, { withScores: true });
            } else {
                val = `[Complex type: ${type}]`;
            }
            console.log(`- Key: ${key} (${type})`);
            console.log(`  Value: ${JSON.stringify(val)}`);
            console.log(`  TTL: ${ttl}s`);
        } catch (e) {
            console.log(`- Key: ${key} (failed to read: ${e.message})`);
        }
        console.log("------------------------------------------");
    }
}

main().catch(err => {
    console.error("❌ Error:", err);
    process.exit(1);
});
