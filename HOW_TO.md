# 📘 How-To Guide: Research Agent

This guide covers the core workflows for using the Research Agent application.

## 1. Setting Up the Environment

Before running the application, ensure all dependencies are ready.

1.  **Start Ollama**:
    Open a terminal and run:
    ```bash
    ollama serve
    ```
    *Keep this terminal open.*

2.  **Verify Model**:
    Ensure you have the `gemma3:4b` model (or edit the code to use your preferred model).
    ```bash
    ollama list
    # If missing:
    ollama pull gemma3:4b
    ```

## 2. Running the Application

1.  **Start the Server**:
    In the project root, run:
    ```bash
    npm run dev
    ```
    *Note: If you see peer dependency errors during install, use `npm install --force`.*

2.  **Access UI**:
    Open `http://localhost:3000` in Chrome/Edge or Firefox.

## 3. Uploading & Managing Documents

*   **Import**: Click the **Import** button or drag-and-drop PDF/TXT files into the sidebar area.
*   **Select**: Click on a document in the list to "select" it. Selected documents are highlighted with a blue border.
    *   *Why select?* When you ask a question in Chat, the AI will prioritize searching ONLY the selected documents.
    *   *Select Multiple*: Click multiple documents to combine their context.
*   **Delete**: Hover over a document and click the Trash icon to remove it from the session.

## 4. Analyzing Documents

1.  Click the **Start Analysis** button in the sidebar.
2.  **Wait for processing**: The agent will read all docs and extract concepts.
3.  **View Results**:
    *   **Research Report**: A structured summary of all documents.
    *   **Knowledge Graph**: Click the "Knowledge Graph" tab to see how documents link to key AI concepts.

## 5. Q&A Chat

1.  Switch to the **Q&A Chat** tab.
2.  **Context Aware**: 
    *   If you selected specific documents in the sidebar, the AI will answer based ONLY on those.
    *   If no documents are selected, it tries to answer generally based on all loaded context.
3.  **Streaming**: The answer will stream in token-by-token.

## 6. Troubleshooting

*   **"Error communicating with AI agent"**: 
    *   Check if `ollama serve` is running.
    *   Check the terminal for server errors.
    *   Ensure the model name in `app/page.jsx` matches your installed Ollama model.
*   **PDF text is garbled**:
    *   Some PDFs are scanned images. This agent currently supports **text-based PDFs**. OCR integration is a future feature.
