import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';
dotenv.config();

async function findModels() {
    const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    try {
        const result: any = await genAI.models.list();
        console.log('pageInternal:', result.pageInternal);
    } catch (e) {
        console.error('Error:', e);
    }
}

findModels();
