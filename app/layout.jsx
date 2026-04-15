import './globals.css'
import { Inter } from 'next/font/google'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata = {
    title: 'Research Paper Analyzer Agent',
    description: 'AI agent that analyzes research documents, generates reports, and answers questions.',
}

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body className={`${inter.variable} font-sans min-h-screen antialiased bg-background text-foreground`}>
                {children}
            </body>
        </html>
    )
}
