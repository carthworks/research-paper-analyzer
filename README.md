# 🤖 Research Paper Analyzer Agent

A modern, full-stack AI research agent built with **Next.js 15**, **React 19**, **LangGraph** (Python), and **Ollama**. Upload documents (PDF/TXT), analyze them with local LLMs, explore interactive knowledge graphs, and chat with your documents — all fully private, running on your own machine.

![License](https://img.shields.io/badge/License-MIT-yellow.svg)
![Next.js](https://img.shields.io/badge/Next.js-15-black.svg)
![React](https://img.shields.io/badge/React-19-61dafb.svg)
![Ollama](https://img.shields.io/badge/Ollama-Local%20LLM-white.svg)

---

## ✨ Features

- **Document Ingestion** — Drag & Drop or browse for PDF and TXT files
- **Server-Side Persistence** — Uploaded files are saved locally to `sample_docs/`
- **AI Analysis** — Generates summaries and extracts key concepts using your local model
- **Knowledge Graph** — Interactive 3D visualization of document → concept relationships
- **Q&A Chat (RAG)** — Real-time streaming chat; focus answers on specific documents by selecting them
- **Markdown Rendering** — AI responses render with full markdown formatting (bold, lists, code blocks)
- **Privacy-First** — 100% local via Ollama; nothing leaves your machine
- **Configurable** — Switch models or Ollama host via `.env.local`, no code changes needed

---

## 🚀 Getting Started

### Prerequisites

1. **Node.js** v18+
2. **Python** 3.10+
3. **Ollama** installed and running — [ollama.com](https://ollama.com)

### Installation

1. **Clone the repository**:
    ```bash
    git clone https://github.com/yourusername/research-agent.git
    cd research-agent
    ```

2. **Install frontend dependencies**:
    ```bash
    npm install --legacy-peer-deps
    ```
    > `--legacy-peer-deps` is required because some packages (`react-force-graph-3d`, `next-auth`) declare peer deps against older React versions.

3. **Install Python dependencies**:
    ```bash
    pip install -r requirements.txt
    ```

4. **Pull the default Ollama model**:
    ```bash
    ollama pull gemma3:4b
    ```

5. **Configure environment** (optional):
    Copy `.env.local` and edit to change the model or Ollama host:
    ```bash
    # .env.local (already created, defaults shown below)
    OLLAMA_BASE_URL=http://127.0.0.1:11434
    OLLAMA_MODEL=gemma3:4b
    ```

6. **Create the docs directory** (auto-created on first upload, but you can pre-populate it):
    ```bash
    mkdir sample_docs
    ```

### Running the App

```bash
npm run dev
```

Navigate to [http://localhost:3000](http://localhost:3000).

---

## 📖 How to Use

### 1. Upload Documents
Drag and drop **PDF** or **TXT** files into the sidebar, or click **"Import"**. Files are saved to `sample_docs/` on the server and parsed client-side for immediate display.

### 2. Analyze
Click **"Start Analysis"**. The agent calls your local Ollama model to:
- Generate a 2–3 sentence summary per document
- Extract 3–5 key topics/concepts
- Build a **Knowledge Graph** connecting documents to shared concepts
- Produce a combined **Research Report** in Markdown

Analysis results are cached in the session — re-clicking "Start Analysis" only processes new documents.

### 3. Knowledge Graph
Switch to the **Knowledge Graph** tab to explore a 3D interactive graph:
- 🔵 **Blue nodes** = Documents
- 🔴 **Red nodes** = Concepts / Topics
- Left-drag to rotate, right-drag to pan, scroll to zoom

### 4. Q&A Chat (RAG)
Switch to the **Q&A Chat** tab and ask natural-language questions:
- **Select documents** in the sidebar (blue highlight) to focus the AI on specific files
- Leave nothing selected to use all documents as context
- AI responses render with full **Markdown** formatting

---

## ⚙️ Configuration

| Variable | Default | Description |
|---|---|---|
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` | Ollama server address |
| `OLLAMA_MODEL` | `gemma3:4b` | Model used for analysis and chat |

To use a different model (e.g. `llama3.2:3b`):
```bash
ollama pull llama3.2:3b
# Then edit .env.local:
OLLAMA_MODEL=llama3.2:3b
# Restart dev server
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15, React 19, Tailwind CSS |
| **AI / LLM** | Ollama (local) — default: `gemma3:4b` |
| **Knowledge Graph** | react-force-graph-3d |
| **PDF Processing** | pdfjs-dist v4 (client), pdf-parse (server) |
| **Markdown** | marked + DOMPurify |
| **Python Agent** | LangGraph, langchain-ollama |
| **API** | Next.js App Router Route Handlers |

---

## 🐍 Python CLI Agent (`main.py`)

A standalone LangGraph pipeline you can run from the terminal:

```bash
python main.py
```

This runs the full Load → Summarize → Report → Q&A loop in the terminal. The report is saved to `outputs/research_report.md`.

> Currently independent of the web UI. Planned: expose via FastAPI so the web app can use the full LangGraph pipeline.

---

## 🛠️ Troubleshooting

| Error | Fix |
|---|---|
| `Error communicating with AI agent` | Ensure `ollama serve` is running |
| `Model not found` | Run `ollama pull gemma3:4b` (or your configured model) |
| `Upload failed` | Check write permissions on `sample_docs/` |
| PDF shows no text | PDF may be image-only (scanned). OCR support is experimental via `tesseract.js` |
| Slow analysis | Normal — local GPU/CPU inference. Use a smaller model if needed |

---

## 📝 License

MIT License.
