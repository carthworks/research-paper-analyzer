import { NextResponse } from 'next/server';
import { Ollama } from 'ollama';

const ollama = new Ollama({ host: 'http://127.0.0.1:11434' });

export async function POST(req) {
    try {
        const { question, contextDocs, model } = await req.json();

        if (!question) {
            return NextResponse.json({ error: 'Question is required' }, { status: 400 });
        }

        // Build context from documents
        let contextText = "";
        if (contextDocs && contextDocs.length > 0) {
            contextText = contextDocs.map(d => `--- Document: ${d.name} ---\n${d.content}\n`).join("\n");
        }

        const systemPrompt = `You are an expert Research AI assistant. 
    Use the provided document context to answer the user's question accurately.
    If the answer is NOT in the context, say "I cannot find the answer in the provided documents." 
    Do not hallucinate facts not present in the context.
    
    Context:
    ${contextText}
    `;

        const response = await ollama.chat({
            model: model || 'gemma3:4b',
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: question }
            ],
            stream: true, // Enable streaming from Ollama
        });

        // Create a ReadableStream to stream the response back to the client
        const stream = new ReadableStream({
            async start(controller) {
                for await (const part of response) {
                    const text = part.message.content;
                    controller.enqueue(new TextEncoder().encode(text));
                }
                controller.close();
            },
        });

        return new NextResponse(stream, {
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });

    } catch (error) {
        console.error('Chat Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
