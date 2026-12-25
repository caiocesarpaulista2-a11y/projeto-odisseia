import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

// Versão para o Projeto Odisseia: abre com dois cliques, direto do disco.
// Um único script comum (navegadores bloqueiam módulos em file://). Ver scripts/odisseia.mjs
export default defineConfig({
  plugins: [react()],
  base: './',
  publicDir: false,
  define: {
    'import.meta.env.VITE_APP': JSON.stringify('1'),
    'import.meta.env.VITE_HOME': JSON.stringify(process.env.INICIO ?? '../../Abrir%20Odisseia.html'),
  },
  build: {
    outDir: 'dist-odisseia',
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rollupOptions: {output: {format: 'iife', inlineDynamicImports: true, entryFileNames: 'jogo.js', assetFileNames: 'f/[name][extname]'}},
  },
});
