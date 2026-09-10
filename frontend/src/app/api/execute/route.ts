import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

// Judge0 language ID map
const LANGUAGE_MAP: Record<string, number> = {
  javascript: 63,
  typescript: 74,
  python: 71,
  java: 62,
  cpp: 54,
  c: 50,
  go: 60,
  rust: 73,
  ruby: 72,
  php: 68,
  swift: 83,
  kotlin: 78,
  sql: 82,
  csharp: 51,
  r: 80,
  scala: 81,
};

export async function POST(req: NextRequest) {
  try {
    const { source_code, language, stdin } = await req.json();

    const language_id = LANGUAGE_MAP[language?.toLowerCase()] || 63;

    const response = await axios.post(
      'https://ce.judge0.com/submissions?base64_encoded=false&wait=true',
      { source_code, language_id, stdin: stdin || '' },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-Auth-Token': process.env.JUDGE0_API_KEY || '',
        },
        timeout: 30000,
      }
    );

    return NextResponse.json(response.data);
  } catch (error: any) {
    const msg = error?.response?.data?.message || error?.message || 'Execution failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
