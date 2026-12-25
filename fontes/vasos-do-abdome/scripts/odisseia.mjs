// Gera a pasta do jogo para o Projeto Odisseia: node scripts/odisseia.mjs <pasta de destino>
import {execSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const out = path.resolve(process.argv[2] ?? 'odisseia');
execSync('npx vite build -c vite.odisseia.config.ts', {stdio: 'inherit'});
const D = 'dist-odisseia';
fs.mkdirSync(path.join(out, 'modelos'), {recursive: true});

// Fontes: só o alfabeto latino, embutido no CSS
const cssFile = fs.readdirSync(D, {recursive: true}).find((f) => f.endsWith('.css'));
const css = fs.readFileSync(path.join(D, cssFile), 'utf8').replace(/@font-face\s*\{[^}]*\}/g, (b) => {
  const m = /url\(([^)]+?)\)/.exec(b);
  const name = path.basename(m[1].replace(/['"]/g, ''));
  if (!/-latin(-ext)?-/.test(name)) return '';
  return b.replace(m[0], `url(data:font/woff2;base64,${fs.readFileSync(`${D}/f/${name}`).toString('base64')})`);
});
fs.writeFileSync(path.join(out, 'estilo.css'), css);
fs.copyFileSync(`${D}/jogo.js`, path.join(out, 'jogo.js'));

// Modelos 3D: cada um vira um script, porque fetch() não lê arquivos do disco
for (const f of fs.readdirSync('public/models').filter((x) => x.endsWith('.glb'))) {
  const id = f.slice(0, -4);
  fs.writeFileSync(path.join(out, 'modelos', `${id}.js`), `(window.__modelos ||= {})[${JSON.stringify(id)}] = "${fs.readFileSync(`public/models/${f}`).toString('base64')}";\n`);
}
fs.writeFileSync(
  path.join(out, 'local.js'),
  `// Entrega os modelos 3D guardados em modelos/*.js no lugar de baixá-los
(() => {
  const real = window.fetch.bind(window);
  const load = (id) => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'modelos/' + id + '.js';
    s.onload = ok;
    s.onerror = () => no(new Error('Modelo não encontrado: ' + id));
    document.head.append(s);
  });
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.url ?? String(input);
    const m = /models\\/([\\w-]+)\\.glb/.exec(url);
    if (!m) return real(input, init);
    if (!window.__modelos?.[m[1]]) await load(m[1]);
    const bin = atob(window.__modelos[m[1]]);
    delete window.__modelos[m[1]];
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Response(bytes, {headers: {'Content-Type': 'model/gltf-binary'}});
  };
})();
`,
);
fs.copyFileSync('public/icons/favicon-32.png', path.join(out, 'icone.png'));
fs.copyFileSync('LICENSE', path.join(out, 'LICENSE.txt'));
fs.copyFileSync('public/models/CREDITS.md', path.join(out, 'modelos', 'CREDITOS.md'));
fs.writeFileSync(
  path.join(out, 'index.html'),
  `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">
<title>Vasos do abdome</title>
<link rel="icon" href="icone.png">
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<div id="root"></div>
<script src="local.js"></script>
<script src="jogo.js"></script>
</body>
</html>
`,
);
fs.rmSync(D, {recursive: true});
