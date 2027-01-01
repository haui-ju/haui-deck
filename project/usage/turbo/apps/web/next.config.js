import path from 'node:path';

const react = path.resolve(import.meta.dirname, 'node_modules/react');
const reactDom = path.resolve(import.meta.dirname, 'node_modules/react-dom');

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: path.resolve(import.meta.dirname, '..', '..', '..', '..'),
    resolveAlias: { react, 'react-dom': reactDom },
  },
};

export default nextConfig;
