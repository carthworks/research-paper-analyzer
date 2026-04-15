# 🤖 Research Paper Analyzer Agent (Next.js Edition)

A modern, full-stack AI research agent built with **Next.js**, **React**, **LangGraph** (Python), and **Ollama**. It allows users to upload documents (PDF/TXT), analyze them using local LLMs, view relationship graphs, and chat with their documents.

![License](https://img.shields.io/badge/License-MIT-yellow.svg)
![Next.js](https://img.shields.io/badge/Next.js-13+-black.svg)
![Ollama](https://img.shields.io/badge/Ollama-Local%20LLM-white.svg)

---

## ✨ Features

- **Document Ingestion**: Drag & Drop interface for PDF and TXT files.
- **Server-Side Persistence**: Uploaded files are saved and processed locally.
- **AI Analysis**: Generates comprehensive reports using local `gemma3:4b` (or other models).
- **Knowledge Graph**: Interactive 2D visualization of concepts and document relationships.
- **Q&A Chat**: Real-time streaming chat interface to ask questions about your documents using RAG.
- **Privacy-First**: All processing happens locally on your machine via Ollama.

---

## 🚀 Getting Started

### Prerequisites

1.  **Node.js** (v18+)
2.  **Unpython** (v3.10+)
3.  **Ollama** installed and running.

### Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/yourusername/research-agent.git
    cd research-agent
    ```

2.  **Install Frontend Dependencies**:
    ```bash
    npm install
    # or
    npm install --force # if you encounter legacy peer dep issues
    ```

3.  **Prepare Ollama**:
    Ensure Ollama is serving and pull the required model:
    ```bash
    ollama pull gemma3:4b
    ```

4.  **Create Docs Directory**:
    The app uses `sample_docs/` to store uploads. It should be created automatically, but you can ensure it exists:
    ```bash
    mkdir sample_docs
    ```

### Running the App

1.  **Start the Next.js Development Server**:
    ```bash
    npm run dev
    ```

2.  **Open in Browser**:
    Navigate to [http://localhost:3000](http://localhost:3000).

---

## 📖 How to Use

1.  **Upload Documents**:
    - Drag and drop PDF or TXT files onto the sidebar.
    - They will be uploaded to the `sample_docs` folder and parsed.

2.  **Analyze**:
    - Click **"Start Analysis"**.
    - The agent will generate a Markdown report summarizing the key themes.
    - A **Knowledge Graph** will be built connecting documents to concepts.

3.  **Chat**:
    - Switch to the **Q&A Chat** tab.
    - **Select specific documents** in the sidebar (click them) to focus the AI's answer.
    - Ask questions like "What are the key findings?" or "Explain the methodology."

---

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, React, Tailwind CSS, Framer Motion
- **Visualization**: react-force-graph-2d
- **PDF Processing**: pdfjs-dist
- **Backend (API)**: Next.js API Routes (Node.js) acting as a bridge to Ollama
- **AI Model**: Ollama (Gemma 3 4B)

---

## 📝 License

MIT License.
