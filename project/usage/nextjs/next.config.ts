import path from 'node:path';
import type { NextConfig } from 'next';

const react = path.resolve(import.meta.dirname, 'node_modules/react');
const reactDom = path.resolve(import.meta.dirname, 'node_modules/react-dom');
const reactQuery = './node_modules/@tanstack/react-query';

const config: NextConfig = {
  turbopack: {
    root: path.resolve(import.meta.dirname, '..', '..'),
    resolveAlias: { react, 'react-dom': reactDom, '@tanstack/react-query': reactQuery },
  },
};

export default config;
