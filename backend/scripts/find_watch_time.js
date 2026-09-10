import fs from 'fs';
import path from 'path';

const filePath = 'd:/Eduprova-web/eduprova/frontend/src/app/dashboard/live-host/watch/[streamId]/page.tsx';
const content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

lines.forEach((line, index) => {
    if (line.includes('liveStartedAt') || line.includes('duration') || line.includes('timer')) {
        console.log(`${index + 1}: ${line.trim()}`);
    }
});
