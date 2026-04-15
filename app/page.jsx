'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { FaRobot, FaFileAlt, FaUpload, FaPlay, FaSearch, FaSpinner, FaTrash, FaPlus, FaProjectDiagram } from 'react-icons/fa';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { useDropzone } from 'react-dropzone';
import { Toaster, toast } from 'react-hot-toast';
// import { ForceGraph2D } from 'react-force-graph'; <--- CAUSES AFRAME ERROR
import * as pdfjsLib from 'pdfjs-dist';

// Dynamically import ForceGraph with NO SSR to avoid "AFRAME is not defined" error
const ForceGraph3D = dynamic(() => import('react-force-graph-3d'), {
    ssr: false,
    loading: () => <div className="text-muted-foreground flex items-center justify-center h-full">Loading 3D Graph...</div>
});

// Worker setup for PDF.js v4 — use bundled worker, no CDN dependency
if (typeof window !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.min.mjs',
        import.meta.url
    ).toString();
}

export default function Home() {
    const [documents, setDocuments] = useState([]);

    // Fetch documents on load
    useEffect(() => {
        const fetchDocuments = async () => {
            try {
                const res = await fetch('/api/documents');
                if (res.ok) {
                    const data = await res.json();
                    if (data.documents && data.documents.length > 0) {
                        setDocuments(data.documents);
                    }
                }
            } catch (error) {
                console.error("Failed to load documents:", error);
            }
        };
        fetchDocuments();
    }, []);
    const [report, setReport] = useState('');
    const [chatHistory, setChatHistory] = useState([
        { role: 'assistant', content: 'Hello! I am your Research Agent. Load some documents and I can analyze them for you.' }
    ]);
    const [input, setInput] = useState('');
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [activeTab, setActiveTab] = useState('report');
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const graphContainerRef = useRef(null);
    const [containerDimensions, setContainerDimensions] = useState({ width: 800, height: 600 });
    const [selectedDocs, setSelectedDocs] = useState(new Set());

    const toggleDocSelection = (docName) => {
        const newSelection = new Set(selectedDocs);
        if (newSelection.has(docName)) {
            newSelection.delete(docName);
        } else {
            newSelection.add(docName);
        }
        setSelectedDocs(newSelection);
    };

    useEffect(() => {
        if (graphContainerRef.current) {
            setContainerDimensions({
                width: graphContainerRef.current.offsetWidth,
                height: graphContainerRef.current.offsetHeight
            });
        }
    }, [activeTab]); // Recalculate when tab changes

    const readPdfText = async (file) => {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += pageText + '\n';
        }
        return fullText;
    };

    // File Upload Handler with PDF Support & Server Upload
    const onDrop = useCallback((acceptedFiles) => {
        acceptedFiles.forEach(async (file) => {
            let content = '';

            // 1. Upload to Server
            const formData = new FormData();
            formData.append('file', file);

            try {
                await fetch('/api/upload', {
                    method: 'POST',
                    body: formData,
                });
            } catch (err) {
                console.error("Failed to upload to server:", err);
            }

            // 2. Process Locally for UI
            try {
                if (file.type === 'application/pdf') {
                    content = await readPdfText(file);
                } else {
                    content = await new Promise((resolve) => {
                        const reader = new FileReader();
                        reader.onload = (e) => resolve(e.target.result);
                        reader.readAsText(file);
                    });
                }

                if (!documents.some(doc => doc.name === file.name)) {
                    setDocuments(prev => [...prev, {
                        name: file.name,
                        content: content,
                        status: 'new'
                    }]);
                }
            } catch (err) {
                console.error("Error reading file:", err);
                alert(`Failed to read ${file.name}`);
            }
        });
    }, [documents]);

    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        accept: {
            'text/plain': ['.txt', '.md'],
            'application/pdf': ['.pdf']
        },
        noClick: true
    });

    const handleDeleteDoc = (index) => {
        setDocuments(prev => prev.filter((_, i) => i !== index));
    };

    // Streaming Helper
    const streamText = async (text, setter) => {
        let currentText = '';
        setter('');
        const words = text.split(' ');
        for (const word of words) {
            currentText += word + ' ';
            setter(currentText);
            await new Promise(r => setTimeout(r, 20)); // Typing speed
        }
    };

    const handleAnalyze = async () => {
        setIsAnalyzing(true);
        setActiveTab('report');
        setReport('# Starting Analysis...\nChecking for cached results...');

        const newNodes = [];
        const newLinks = [];
        const seenConcepts = new Set();

        // Add document nodes
        documents.forEach(d => {
            newNodes.push({ id: d.name, group: 1, val: 20 });
        });

        const updatedDocuments = [...documents];
        let analysisResults = [];
        let hasNewAnalysis = false;

        for (let i = 0; i < updatedDocuments.length; i++) {
            const doc = updatedDocuments[i];

            // Check if analysis already exists
            if (doc.analysis) {
                analysisResults.push({
                    name: doc.name,
                    summary: doc.analysis.summary,
                    topics: doc.analysis.topics.join(', ')
                });

                // Add to graph
                doc.analysis.topics.forEach(topic => {
                    const cleanTopic = topic.replace(/['"]/g, '');
                    if (!seenConcepts.has(cleanTopic)) {
                        newNodes.push({ id: cleanTopic, group: 2, val: 10 });
                        seenConcepts.add(cleanTopic);
                    }
                    newLinks.push({ source: doc.name, target: cleanTopic });
                });
                continue;
            }

            hasNewAnalysis = true;
            setReport(prev => prev + `\n\n**Analyzing Document ${i + 1}/${documents.length}:** ${doc.name}...\n*(This utilizes your local GPU/CPU, please be patient)*`);

            try {
                const res = await fetch('/api/analyze', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ documentContent: doc.content })
                });

                if (!res.ok) throw new Error('Analysis failed');

                const data = await res.json();
                const text = data.result;

                // Robust parsing of the LLM output
                const summaryMatch = text.match(/Summary:\s*([\s\S]*?)(?=Topics:|$)/i);
                const topicsMatch = text.match(/Topics:\s*([\s\S]*?)$/i);

                const summary = summaryMatch ? summaryMatch[1].trim() : text;
                let topics = [];

                if (topicsMatch) {
                    topics = topicsMatch[1]
                        .replace(/[\[\]]/g, '')
                        .split(',')
                        .map(t => t.trim())
                        .filter(t => t && t.length < 30);
                } else {
                    // Fallback topics if parsing fails
                    topics = ['General Content'];
                }

                // Store analysis in document object
                updatedDocuments[i] = {
                    ...doc,
                    analysis: { summary, topics }
                };

                // Update Graph Data dynamically
                topics.forEach(topic => {
                    // Clean topic string
                    const cleanTopic = topic.replace(/['"]/g, '');
                    if (!seenConcepts.has(cleanTopic)) {
                        newNodes.push({ id: cleanTopic, group: 2, val: 10 });
                        seenConcepts.add(cleanTopic);
                    }
                    newLinks.push({ source: doc.name, target: cleanTopic });
                });

                analysisResults.push({
                    name: doc.name,
                    summary,
                    topics: topics.join(', ')
                });

            } catch (err) {
                console.error(`Error analyzing ${doc.name}:`, err);
                analysisResults.push({
                    name: doc.name,
                    summary: "Failed to generate summary. Ensure Ollama is running.",
                    topics: "Error"
                });
            }
        }

        if (hasNewAnalysis) {
            setDocuments(updatedDocuments);
        }

        setGraphData({ nodes: newNodes, links: newLinks });

        // Generate Final Report
        const docNames = documents.map(d => d.name).join(", ");
        const finalReport = `# Research Analysis Report

**Analysis Timestamp:** ${new Date().toLocaleTimeString()}
**Documents Analyzed:** ${documents.length} (${docNames})

## Executive Overview
The analyzed documents have been processed using local LLMs (gemma3:4b) to extract key insights, summaries, and conceptual relationships.

## Document Insights
${analysisResults.map((res, i) => `
### ${i + 1}. ${res.name}
**Summary**
${res.summary}

**Key Topics Detected**
${res.topics}
`).join('\n')}

## Conclusion
Analysis complete. You can now explore the interactive Knowledge Graph to visualize these relationships or use the Q&A Chat to ask specific questions.
`;

        setIsAnalyzing(false);
        // Use streamText for a nice "typing" effect of the final report
        await streamText(finalReport, setReport);
        setChatHistory(prev => [...prev, { role: 'assistant', content: `Analysis complete for ${documents.length} documents! I have generated a detailed report with summaries.` }]);
    };

    const handleSend = async () => {
        if (!input.trim()) return;

        const question = input;
        setChatHistory(prev => [...prev, { role: 'user', content: question }]);
        setInput('');

        // Add placeholder for assistant response
        setChatHistory(prev => [...prev, { role: 'assistant', content: '' }]);

        // Determine context: Specific Docs vs Global
        let targetDocs = documents;
        if (selectedDocs.size > 0) {
            targetDocs = documents.filter(d => selectedDocs.has(d.name));
        }

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    question,
                    contextDocs: targetDocs.map(d => ({ name: d.name, content: d.content })),
                    model: 'gemma3:4b'
                })
            });

            if (!response.ok) throw new Error('Network response was not ok');
            if (!response.body) return;

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let done = false;
            let currentText = '';

            while (!done) {
                const { value, done: doneReading } = await reader.read();
                done = doneReading;
                const chunkValue = decoder.decode(value, { stream: true });
                currentText += chunkValue;

                setChatHistory(prev => {
                    const newHistory = [...prev];
                    newHistory[newHistory.length - 1].content = currentText;
                    return newHistory;
                });
            }
        } catch (error) {
            console.error('Chat Error:', error);
            toast.error("Failed to get answer from AI agent.");
            setChatHistory(prev => {
                const newHistory = [...prev];
                newHistory[newHistory.length - 1].content = "Error communicating with the AI agent.";
                return newHistory;
            });
        }
    };

    // Helper for safe markdown
    // marked v16 breaking change: parse() is async by default → returns Promise<string>.
    // Pass { async: false } to get a synchronous string back.
    // DOMPurify needs a browser DOM — not available during SSR.
    const renderMarkdown = (text) => {
        const safeText = typeof text === 'string' ? text : '';
        const rawHtml = marked.parse(safeText, { async: false });
        const html = typeof window !== 'undefined' && typeof DOMPurify.sanitize === 'function'
            ? DOMPurify.sanitize(rawHtml)
            : rawHtml;
        return { __html: html };
    };

    return (
        <div className="flex h-screen bg-background overflow-hidden selection:bg-primary/30">

            {/* Sidebar / Documents Panel */}
            <div className="w-80 border-r border-border bg-card p-6 flex flex-col gap-6" {...getRootProps()}>
                <input {...getInputProps()} />

                <div className="flex items-center gap-3 text-primary font-bold text-xl">
                    <div className="p-2 bg-primary/10 rounded-lg">
                        <FaRobot className="w-6 h-6" />
                    </div>
                    <span>Research Agent</span>
                </div>

                <div className="flex-1 overflow-y-auto space-y-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                            Documents {selectedDocs.size > 0 && <span className="text-primary text-xs ml-2">({selectedDocs.size} selected)</span>}
                        </h3>
                        <button
                            onClick={open}
                            className="text-xs flex items-center gap-1 hover:text-primary transition-colors"
                        >
                            <FaPlus /> Import
                        </button>
                    </div>

                    <div className="space-y-2">
                        {documents.map((doc, i) => {
                            const isSelected = selectedDocs.has(doc.name);
                            return (
                                <div
                                    key={i}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        toggleDocSelection(doc.name);
                                    }}
                                    className={`flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-pointer group relative
                                        ${isSelected ? 'bg-primary/20 border-primary' : 'bg-secondary/50 border-border/50 hover:bg-secondary'}
                                    `}
                                >
                                    <div className={`w-3 h-3 rounded border flex items-center justify-center ${isSelected ? 'bg-primary border-primary' : 'border-muted-foreground'}`}>
                                        {isSelected && <div className="w-1.5 h-1.5 bg-white rounded-sm" />}
                                    </div>
                                    <FaFileAlt className={`${isSelected ? 'text-primary' : 'text-muted-foreground'} transition-colors`} />
                                    <span className="text-sm truncate flex-1">{doc.name}</span>

                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteDoc(i);
                                        }}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-destructive opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/10 rounded-md"
                                        title="Remove document"
                                    >
                                        <FaTrash className="w-3 h-3" />
                                    </button>
                                </div>
                            );
                        })}

                        {isDragActive && (
                            <div className="border-2 border-dashed border-primary/50 rounded-lg p-4 flex flex-col items-center justify-center text-primary/50 bg-primary/5 animate-pulse">
                                <FaUpload className="w-6 h-6 mb-2" />
                                <span className="text-xs font-medium">Drop files here</span>
                            </div>
                        )}
                    </div>
                </div>

                <button
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                    className="w-full py-3 px-4 bg-primary text-primary-foreground font-medium rounded-lg hover:bg-primary/90 transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
                >
                    {isAnalyzing ? (
                        <>
                            <FaSpinner className="animate-spin" /> Analyzing...
                        </>
                    ) : (
                        <>
                            <FaPlay /> Start Analysis
                        </>
                    )}
                </button>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0">

                {/* Top Navigation */}
                <div className="h-16 border-b border-border flex items-center px-8 justify-between bg-card/50 backdrop-blur-sm">
                    <div className="flex gap-6">
                        <button
                            onClick={() => setActiveTab('report')}
                            className={`text-sm font-medium py-2 border-b-2 transition-colors ${activeTab === 'report' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                        >
                            Research Report
                        </button>
                        <button
                            onClick={() => setActiveTab('graph')}
                            className={`text-sm font-medium py-2 border-b-2 transition-colors ${activeTab === 'graph' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                        >
                            Knowledge Graph
                        </button>
                        <button
                            onClick={() => setActiveTab('chat')}
                            className={`text-sm font-medium py-2 border-b-2 transition-colors ${activeTab === 'chat' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                        >
                            Q&A Chat
                        </button>
                        <button
                            onClick={() => setActiveTab('help')}
                            className={`text-sm font-medium py-2 border-b-2 transition-colors ${activeTab === 'help' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                        >
                            Help
                        </button>
                    </div>
                    <div className="text-xs text-muted-foreground">
                        Model: <span className="text-foreground font-mono">gemma3:4b</span> (Local)
                    </div>
                </div>

                {/* Content Views */}
                <div className="flex-1 overflow-hidden relative" ref={graphContainerRef}>

                    {/* Report View */}
                    <div className={`absolute inset-0 p-8 overflow-y-auto transition-opacity duration-300 ${activeTab === 'report' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
                        {report ? (
                            <div
                                className="max-w-3xl mx-auto prose prose-invert prose-headings:text-foreground prose-p:text-muted-foreground prose-strong:text-foreground prose-h1:text-3xl prose-h1:font-bold prose-h2:text-xl prose-h2:mt-8 prose-h2:mb-4"
                                dangerouslySetInnerHTML={renderMarkdown(report)}
                            />
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-4">
                                <div className="p-4 rounded-full bg-secondary/50">
                                    <FaFileAlt className="w-8 h-8 opacity-50" />
                                </div>
                                <p>No report generated yet. Click "Start Analysis" to begin.</p>
                            </div>
                        )}
                    </div>

                    {/* Graph View */}
                    <div className={`absolute inset-0 transition-opacity duration-300 ${activeTab === 'graph' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
                        {graphData.nodes.length > 0 ? (
                            <div className="w-full h-full bg-[#000011]">
                                <ForceGraph3D
                                    width={containerDimensions.width}
                                    height={containerDimensions.height}
                                    graphData={graphData}
                                    nodeLabel="id"
                                    nodeColor={node => node.group === 1 ? '#4d8eff' : '#ff4d4d'}
                                    nodeRelSize={6}
                                    linkOpacity={0.3}
                                    linkWidth={1.5}
                                    linkColor={() => 'rgba(255,255,255,0.4)'}
                                    backgroundColor="#000011"
                                    controlType="orbit"
                                    enableNodeDrag={false}
                                />
                                <div className="absolute top-4 right-4 bg-black/50 p-4 rounded-lg text-xs space-y-2 backdrop-blur-md border border-white/10 pointer-events-none select-none">
                                    <h4 className="font-bold text-white mb-2">Interactive 3D Graph</h4>
                                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#4d8eff]"></div> Document</div>
                                    <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#ff4d4d]"></div> Concept</div>
                                    <div className="mt-4 pt-2 border-t border-white/10 text-[10px] text-gray-400">
                                        <p>🖱️ Left Click + Drag to Rotate</p>
                                        <p>🖱️ Right Click + Drag to Pan</p>
                                        <p>🖱️ Scroll to Zoom</p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-4">
                                <FaProjectDiagram className="w-8 h-8 opacity-50" />
                                <p>Generate a report first to build the Knowledge Graph.</p>
                            </div>
                        )}
                    </div>

                    {/* Chat View */}
                    <div className={`absolute inset-0 flex flex-col transition-opacity duration-300 ${activeTab === 'chat' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
                        <div className="flex-1 p-6 overflow-y-auto space-y-6">
                            {chatHistory.map((msg, i) => (
                                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[80%] rounded-2xl px-5 py-3 shadow-sm ${msg.role === 'user'
                                        ? 'bg-primary text-primary-foreground rounded-br-sm'
                                        : 'bg-secondary text-secondary-foreground rounded-bl-sm border border-border'
                                        }`}>
                                        {msg.role === 'assistant' ? (
                                            <div
                                                className="text-sm leading-relaxed prose prose-invert prose-sm max-w-none prose-p:my-1 prose-li:my-0.5 prose-code:text-primary prose-code:bg-primary/10 prose-code:px-1 prose-code:rounded"
                                                dangerouslySetInnerHTML={renderMarkdown(msg.content || '&nbsp;')}
                                            />
                                        ) : (
                                            <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="p-6 border-t border-border bg-card">
                            <div className="flex gap-4 max-w-4xl mx-auto">
                                <input
                                    type="text"
                                    className="flex-1 bg-secondary border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all placeholder:text-muted-foreground/50"
                                    placeholder="Ask a question about the documents..."
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                />
                                <button
                                    onClick={handleSend}
                                    className="bg-primary text-primary-foreground p-3 rounded-xl hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20 aspect-square flex items-center justify-center"
                                >
                                    <FaSearch />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Help View */}
                    <div className={`absolute inset-0 p-8 overflow-y-auto transition-opacity duration-300 ${activeTab === 'help' ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}>
                        <div className="max-w-3xl mx-auto prose prose-invert prose-headings:text-foreground prose-p:text-muted-foreground prose-strong:text-foreground prose-li:text-muted-foreground prose-code:text-primary prose-code:bg-primary/10 prose-code:px-1 prose-code:rounded">
                            <h1>Research Agent — Help Guide</h1>

                            <p>
                                A privacy-first AI research assistant. Upload documents, analyze them with a local LLM,
                                explore a 3D knowledge graph, and chat with your documents — all running on your machine via Ollama.
                            </p>

                            <hr className="my-6 border-border" />

                            <h2>🚀 Quick Start</h2>

                            <h3>Prerequisites</h3>
                            <ul>
                                <li><strong>Ollama</strong> running locally — <code>ollama serve</code></li>
                                <li>Default model pulled — <code>ollama pull gemma3:4b</code></li>
                            </ul>

                            <h3>Configuration</h3>
                            <p>Edit <code>.env.local</code> in the project root to switch models or change the Ollama URL — no code changes needed. Restart the dev server after saving.</p>
                            <ul>
                                <li><code>OLLAMA_BASE_URL</code> — default: <code>http://127.0.0.1:11434</code></li>
                                <li><code>OLLAMA_MODEL</code> — default: <code>gemma3:4b</code></li>
                            </ul>

                            <hr className="my-6 border-border" />

                            <h2>📖 How to Use</h2>

                            <h3>1. Upload Documents</h3>
                            <p>Drag and drop <strong>PDF</strong> or <strong>TXT</strong> files into the sidebar, or click <strong>"Import"</strong>. Files are saved to <code>sample_docs/</code> and persist between page reloads.</p>

                            <h3>2. Analyze</h3>
                            <p>Click <strong>"Start Analysis"</strong>. The AI will summarize each document, extract 3–5 key topics, build the <strong>Knowledge Graph</strong>, and generate a combined <strong>Research Report</strong>. Already-analyzed documents are cached.</p>

                            <h3>3. Knowledge Graph</h3>
                            <p>Explore a 3D interactive graph of document→concept relationships:</p>
                            <ul>
                                <li>🔵 <strong>Blue nodes</strong> = Documents &nbsp;·&nbsp; 🔴 <strong>Red nodes</strong> = Concepts</li>
                                <li>Left-drag to rotate &nbsp;·&nbsp; Right-drag to pan &nbsp;·&nbsp; Scroll to zoom</li>
                            </ul>

                            <h3>4. Q&amp;A Chat (RAG)</h3>
                            <p>Ask natural-language questions about your documents:</p>
                            <ul>
                                <li><strong>Focus on specific docs</strong> — click sidebar items (blue highlight) to limit AI context to those files.</li>
                                <li><strong>Global context</strong> — nothing selected means all documents are used.</li>
                                <li>Responses stream in real-time with full <strong>Markdown</strong> formatting.</li>
                            </ul>

                            <hr className="my-6 border-border" />

                            <h2>⚙️ Switching Models</h2>
                            <p>Any model available in Ollama works. Pull it, set it in <code>.env.local</code>, and restart:</p>
                            <ul>
                                <li><code>ollama pull llama3.2:3b</code></li>
                                <li>In <code>.env.local</code>: <code>OLLAMA_MODEL=llama3.2:3b</code></li>
                            </ul>

                            <hr className="my-6 border-border" />

                            <h2>🛠️ Troubleshooting</h2>
                            <ul>
                                <li><strong>"Error communicating with AI agent"</strong> — Ensure <code>ollama serve</code> is running.</li>
                                <li><strong>Model not found</strong> — Run <code>ollama pull gemma3:4b</code> or check <code>OLLAMA_MODEL</code> in <code>.env.local</code>.</li>
                                <li><strong>Upload failed</strong> — Check write permissions on <code>sample_docs/</code>.</li>
                                <li><strong>PDF shows no text</strong> — PDF may be image-only (scanned). OCR via Tesseract is experimental.</li>
                                <li><strong>Slow analysis</strong> — Normal for local inference. Try a smaller model.</li>
                            </ul>
                        </div>
                    </div>

                </div>
            </div>
            <Toaster position="bottom-right" reverseOrder={false} />
        </div>
    );
}
