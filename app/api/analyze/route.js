import { NextResponse } from 'next/server';
import { Ollama } from 'ollama';

const ollama = new Ollama({ host: process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434' });
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'gemma3:4b';

export async function POST(req) {
    try {
        const { documentContent, model } = await req.json();

        if (!documentContent) {
            return NextResponse.json({ error: 'Document content is required' }, { status: 400 });
        }

        const prompt = `
        Analyze the following document text and provide:
        1. A concise summary (2-3 sentences).
        2. A list of 3-5 key topics or concepts discussed.

        Format your response exactly as follows:
        Summary: [Your summary here]
        Topics: [Topic 1, Topic 2, Topic 3, ...]

        Document Text:
        ${documentContent.substring(0, 5000)} // Truncate to avoid context window issues
        `;

        const response = await ollama.chat({
            model: model || DEFAULT_MODEL,
            messages: [{ role: 'user', content: prompt }],
            stream: false,
        });

        const text = response.message.content;

        // Simple parsing logic (can be made more robust on frontend or here)
        return NextResponse.json({ result: text });

    } catch (error) {
        console.error('Analysis Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
