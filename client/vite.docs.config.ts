import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const location = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: location('../docs/site'),
  base: '/hackathon/',
  plugins: [react()],
  resolve: {
    alias: {
      'react-dom': location('./node_modules/react-dom'),
      react: location('./node_modules/react'),
    },
  },
  build: { outDir: location('../dist/docs'), emptyOutDir: true },
});