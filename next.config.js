/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    webpack: (config) => {
        // Suppress canvas warning from pdfjs-dist
        config.resolve.alias.canvas = false;
        // Allow pdfjs-dist v4 .mjs worker files to be processed
        config.module.rules.push({
            test: /\.mjs$/,
            include: /node_modules\/pdfjs-dist/,
            type: 'javascript/auto',
        });
        return config;
    },
}

module.exports = nextConfig
