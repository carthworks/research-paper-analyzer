import { NextResponse } from 'next/server';
import fs from 'fs-extra';
import path from 'path';
import pdf from 'pdf-parse';

export async function GET() {
    try {
        const docsDir = path.join(process.cwd(), 'sample_docs');
        await fs.ensureDir(docsDir);

        const files = await fs.readdir(docsDir);
        const documents = [];

        for (const file of files) {
            const filePath = path.join(docsDir, file);
            const stats = await fs.stat(filePath);

            if (stats.isFile()) {
                let content = '';
                const ext = path.extname(file).toLowerCase();

                try {
                    if (ext === '.pdf') {
                        const dataBuffer = await fs.readFile(filePath);
                        const pdfData = await pdf(dataBuffer);
                        content = pdfData.text;
                    } else if (['.txt', '.md', '.json', '.js', '.py'].includes(ext)) {
                        content = await fs.readFile(filePath, 'utf-8');
                    } else {
                        // Skip unsupported files for now or just treat as empty
                        continue;
                    }

                    documents.push({
                        name: file,
                        content: content,
                        status: 'ready'
                    });
                } catch (readError) {
                    console.error(`Error reading file ${file}:`, readError);
                    // Optionally include valid file with error message in content
                    documents.push({
                        name: file,
                        content: `Error reading content: ${readError.message}`,
                        status: 'error'
                    });
                }
            }
        }

        return NextResponse.json({ documents });

    } catch (error) {
        console.error('Error fetching documents:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
