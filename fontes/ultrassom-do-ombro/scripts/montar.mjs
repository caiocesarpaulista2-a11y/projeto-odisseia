// node scripts/montar.mjs [destino] : gera a pasta que abre direto do disco ou de um site. INICIO = endereço da tela inicial
import { build } from 'esbuild';
import fs from 'node:fs';
const out = process.argv[2] ?? 'pronto'; fs.mkdirSync(out, { recursive: true });
await build({ entryPoints: ['src/app.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', outfile: out + '/app.js', logLevel: 'error' });
const b = (f) => fs.readFileSync(f).toString('base64');
fs.writeFileSync(out + '/dados.js', `window.__ombro={meta:${JSON.stringify(JSON.parse(fs.readFileSync('dados/volume.json')))},volume:"${b('dados/volume.gz')}",malhas:"${b('dados/ombro.glb')}"};`);
fs.writeFileSync(out + '/index.html', fs.readFileSync('src/index.html', 'utf8').replace('__INICIO__', process.env.INICIO ?? '../../Abrir%20Odisseia.html'));
fs.copyFileSync('src/estilo.css', out + '/estilo.css'); if (fs.existsSync('src/icone.png')) fs.copyFileSync('src/icone.png', out + '/icone.png'); if (fs.existsSync('CREDITOS.md')) fs.copyFileSync('CREDITOS.md', out + '/CREDITOS.md');
