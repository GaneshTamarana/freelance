import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';
dotenv.config();

async function listAllModels() {
    const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    try {
        let result: any = await genAI.models.list();
        let allModels = [];

        // The SDK Pager should have a way to get all items. 
        // Usually it's an async iterator or it has a next method.
        // Based on previous logs, it's an object with idxInternal, etc.

        // Let's try to just print what we have and see if there's a next page token.
        console.log('--- Page 1 ---');
        result.pageInternal.forEach(m => console.log(m.name));

        // If there's more, we'd need to call list with a pageToken.
        // but the snapshot showed paramsInternal: { config: { queryBase: true, pageToken: undefined } }
    } catch (e) {
        console.error('Error:', e);
    }
}

listAllModels();
