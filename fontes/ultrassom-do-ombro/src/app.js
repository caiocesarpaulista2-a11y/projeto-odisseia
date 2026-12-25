import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { gunzipSync } from 'fflate';
import { criarMotor, colorOf, LARGURA } from './imagem.js';
import { NOMES, JANELAS, DOENCAS, texto } from './textos.js';

const $ = (s) => document.querySelector(s);
const V3 = (a) => new THREE.Vector3(...a);
const guarda = { ler: (k) => { try { return localStorage.getItem('ultrassom:' + k); } catch { return null; } }, por: (k, v) => { try { localStorage.setItem('ultrassom:' + k, v); } catch { /* sem armazenamento */ } } };
let L = guarda.ler('lang') === '1' ? 1 : guarda.ler('lang') === '0' ? 0 : /^pt/i.test(navigator.language) ? 0 : 1;
const t = (k) => texto(k, L);
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const nome = (id) => NOMES[id]?.[L] ?? '';
const sorteia = (a) => a[Math.floor(Math.random() * a.length)];
const mistura = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

const { meta, volume, malhas } = window.__ombro;
const normal = gunzipSync(bytes(volume));
let vol = normal;
const [nx, ny, nz] = meta.n, ids = meta.ids, ix = Object.fromEntries(ids.map((k, i) => [k, i]));
const idx = (p) => { const i = Math.floor((p.x - meta.lo[0]) / meta.h), j = Math.floor((p.y - meta.lo[1]) / meta.h), k = Math.floor((p.z - meta.lo[2]) / meta.h); return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : i + nx * (j + ny * k); };
const tecido = (p) => { const i = idx(p); return i < 0 ? 0 : vol[i]; };

// ── Doenças: alteram uma cópia do volume
function adoecer(id) {
  if (id === 'normal') return normal;
  const v = normal.slice(), h = meta.h, pos = (i) => [meta.lo[0] + ((i % nx) + 0.5) * h, meta.lo[1] + ((Math.floor(i / nx) % ny) + 0.5) * h, meta.lo[2] + (Math.floor(i / nx / ny) + 0.5) * h];
  const elipse = (de, para, c, r) => { for (let i = 0; i < v.length; i++) if (de.includes(v[i])) { const p = pos(i); if (p.reduce((s, x, k) => s + ((x - c[k]) / r[k]) ** 2, 0) < 1) v[i] = para; } };
  const cresce = (de, para, em, n, dentro = () => true) => { let borda = []; for (let i = 0; i < v.length; i++) if (v[i] === de && dentro(pos(i))) borda.push(i); const ja = new Set(borda); for (let k = 0; k < n; k++) { const prox = []; for (const i of borda) for (const d of [1, -1, nx, -nx, nx * ny, -nx * ny]) { const j = i + d; if (j < 0 || j >= v.length || ja.has(j) || !em.includes(v[j])) continue; ja.add(j); v[j] = para; prox.push(j); } borda = prox; } };
  const mole = ['fat', 'connective', 'deltoid', 'capsule', 'ch_ligament'].map((k) => ix[k]);
  if (id === 'rotura') { elipse([ix.supraspinatus_t, ix.bursa], ix.fluid, [-11, 22, 1], [5.5, 14, 6]); }
  if (id === 'calcio') elipse([ix.supraspinatus_t], ix.calcium, [-6, 25.6, 1], [4, 1.7, 3.6]);
  if (id === 'bursite') { cresce(ix.bursa, ix.fluid, mole, 4); for (let i = 0; i < v.length; i++) if (v[i] === ix.bursa) v[i] = ix.fluid; }
  if (id === 'biceps') { cresce(ix.biceps_long_t, ix.fluid, [...mole, ix.sheath], 3, (p) => p[1] > -34 && p[1] < 12 && p[2] > 6); }
  return v;
}

// ── Estado do transdutor: ponto na pele, normal e direção da imagem, mais três ângulos
const st = { c: new THREE.Vector3(), n: new THREE.Vector3(0, 0, 1), u: new THREE.Vector3(1, 0, 0), girar: 0, inclinar: 0, balancar: 0, prof: 40, ganho: 1, foco: 2, nomes: true, janela: 'ssp_l', doenca: 'normal', marca: 0 };
let modo = 'explorar', quiz = null, sujo = true;
const plano = () => {
  const n = st.n.clone(), u = st.u.clone().addScaledVector(n, -st.u.dot(n)).normalize().applyAxisAngle(n, THREE.MathUtils.degToRad(st.girar));
  const d = n.clone().negate().applyAxisAngle(u, THREE.MathUtils.degToRad(st.inclinar)); const w = new THREE.Vector3().crossVectors(u, d).normalize();
  const b = THREE.MathUtils.degToRad(st.balancar); d.applyAxisAngle(w, b); u.applyAxisAngle(w, b);
  const O = st.c.clone().addScaledVector(d, -0.8);
  return { O: O.toArray(), U: u.toArray(), D: d.toArray(), prof: st.prof, o: O, u, d };
};
function irJanela(id, manterMarca) {
  const j = JANELAS.find((x) => x.id === id), a = V3(j.alvo), f = V3(j.fora).normalize(); let k = 0, ultimo = 0;
  for (; k < 90; k += 0.4) if (tecido(a.clone().addScaledVector(f, k)) !== 0) ultimo = k;
  st.c.copy(a).addScaledVector(f, ultimo + 0.3); st.n.copy(f); st.u.copy(V3(j.u).normalize()); Object.assign(st, { girar: 0, inclinar: 0, balancar: 0, prof: j.prof, foco: Math.min(4, Math.max(1, ultimo / 10)), janela: id }); if (!manterMarca) st.marca = 0;
  painel(); vistaPara(f); sujo = true;
}

// Mesma deformação de contato do motor de imagem: profundidade na tela -> no corpo
const vao = (p, x) => (vao1(p, x - 1.6) + vao1(p, x) * 2 + vao1(p, x + 1.6)) / 4;
const vao1 = (p, x) => { const q = p.o.clone().addScaledVector(p.u, x); for (let a = 0; a < 18; a += 0.25) if (tecido(q.clone().addScaledVector(p.d, a)) !== 0) return a < 0.4 || a > 17 ? 0 : a; return 0; };
const funda = (z, s) => { const k = Math.min(1, z / (s * 2.6 + 6)); return z + s * (1 - k * k * (3 - 2 * k)); };

// ── Cena 3D
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 1, 2000), giro = { a: 0.2, b: 0.15, r: 400, a2: 0.2, b2: 0.15 };
let rend, pele, sonda, folha; const grupo = new THREE.Group(), musculos = [];
const vistaPara = (f) => { giro.a2 = Math.atan2(f.x, f.z) + 0.55; giro.b2 = Math.max(-0.5, Math.min(1, Math.asin(f.y) * 0.8 + 0.12)); };
const MUSC = { deltoid: 'deltoid', supraspinatus: 'supraspinatus_m', infraspinatus: 'infraspinatus_m', subscapularis: 'subscapularis_m', teres_minor: 'teres_minor_m', teres_major: 'teres_major', biceps_long: 'biceps_long_t', biceps_short: 'biceps_short_m', coracobrachialis: 'coracobrachialis_m' };
async function montar3D() {
  rend = new THREE.WebGLRenderer({ canvas: $('#c3'), antialias: true, alpha: true }); rend.setPixelRatio(Math.min(2, devicePixelRatio));
  cena.add(new THREE.HemisphereLight('#ffffff', '#26343c', 1.4)); const l = new THREE.DirectionalLight('#ffffff', 2.4); l.position.set(-120, 220, 260); cena.add(l); const l2 = new THREE.DirectionalLight('#bcd8ff', 0.9); l2.position.set(200, 40, -240); cena.add(l2);
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes(malhas).buffer, ''); g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => {
    if (!o.isMesh) return; const k = o.name || o.parent.name, geo = o.geometry.clone();
    if (geo.attributes.position.isInterleavedBufferAttribute || geo.attributes.position.normalized) { const p = geo.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { a[i * 3] = p.getX(i); a[i * 3 + 1] = p.getY(i); a[i * 3 + 2] = p.getZ(i); } geo.setAttribute('position', new THREE.BufferAttribute(a, 3)); }
    geo.deleteAttribute('normal'); geo.applyMatrix4(o.matrixWorld); geo.computeVertexNormals(); const e = k === 'skin';
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(e ? { color: '#D9A588', transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.7, side: THREE.FrontSide } : { color: colorOf(MUSC[k] ?? { axillary_artery: 'artery', cephalic_vein: 'vein' }[k] ?? k), roughness: 0.62, side: THREE.DoubleSide }));
    if (e) { pele = m; m.renderOrder = 5; } if (k in MUSC) musculos.push(m); grupo.add(m);
  });
  cena.add(grupo);
  // Transdutor linear: cabo, corpo e face, com marca do lado esquerdo da imagem
  sonda = new THREE.Group(); const cinza = new THREE.MeshStandardMaterial({ color: '#E9EEF0', roughness: 0.4 }), escuro = new THREE.MeshStandardMaterial({ color: '#2E3B42', roughness: 0.6 });
  const peca = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; sonda.add(m); return m; };
  peca(new THREE.BoxGeometry(LARGURA + 5, 5, 10), escuro, 2.6); const corpo = peca(new THREE.CylinderGeometry(9, 25, 24, 28), cinza, 17); corpo.scale.z = 0.42; peca(new THREE.CapsuleGeometry(8, 38, 6, 20), cinza, 46); peca(new THREE.CylinderGeometry(2.4, 3.4, 26, 12), escuro, 82);
  const marca = peca(new THREE.SphereGeometry(2.6, 14, 10), new THREE.MeshBasicMaterial({ color: '#22C3D6' }), 9); marca.position.x = -22; marca.position.z = 4; cena.add(sonda);
  folha = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture($('#us')), side: THREE.DoubleSide, transparent: true, opacity: 0.92 })); folha.material.map.colorSpace = THREE.SRGBColorSpace; cena.add(folha);
}
function porSonda(p) { const m = new THREE.Matrix4().makeBasis(p.u, p.d.clone().negate(), new THREE.Vector3().crossVectors(p.u, p.d.clone().negate())); sonda.quaternion.setFromRotationMatrix(m); sonda.position.copy(p.o); folha.quaternion.copy(sonda.quaternion); folha.scale.set(LARGURA, p.prof, 1); folha.position.copy(p.o).addScaledVector(p.d, p.prof / 2); }

const raio = new THREE.Raycaster();
function ponteiro() {
  const c = $('#c3'); let pega = null, x = 0, y = 0;
  const mira = (e) => { const r = c.getBoundingClientRect(); raio.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), cam); };
  c.onpointerdown = (e) => { mira(e); pega = raio.intersectObject(sonda, true).length ? 'sonda' : 'vista'; x = e.clientX; y = e.clientY; c.setPointerCapture(e.pointerId); };
  c.onpointermove = (e) => {
    if (!pega) return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY;
    if (pega === 'vista') { giro.a2 -= dx * 0.008; giro.b2 = Math.max(-1.3, Math.min(1.45, giro.b2 + dy * 0.008)); sujo = true; return; }
    mira(e); pele.material.side = THREE.DoubleSide; const h = raio.intersectObject(pele)[0]; pele.material.side = THREE.FrontSide; if (h) mover(h.point);
  };
  c.onpointerup = c.onpointercancel = () => { pega = null; };
  c.onwheel = (e) => { e.preventDefault(); giro.r = Math.max(180, Math.min(650, giro.r * (1 + e.deltaY * 0.001))); sujo = true; };
}
// Normal suave da pele: do volume, para a sonda não tremer sobre os triângulos
function normalPele(p) { const n = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (let k = -4; k <= 4; k++) if (i * i + j * j + k * k <= 17) { q.set(p.x + i * 2.6, p.y + j * 2.6, p.z + k * 2.6); if (tecido(q) === 0) n.add(q.set(i, j, k)); } return n.lengthSq() ? n.normalize() : null; }
function mover(p) { const n = normalPele(p); if (!n) return; if (['x', 'y', 'z'].some((a, i) => p[a] < meta.lo[i] + 4 || p[a] > meta.lo[i] + meta.n[i] * meta.h - 4)) return; const giroN = new THREE.Quaternion().setFromUnitVectors(st.n, n); st.u.applyQuaternion(giroN); st.n.copy(n); st.c.copy(p).addScaledVector(n, 0.3); st.janela = ''; sujo = true; marcarJanela(); }

// ── Desenho
let motor;
const SEM = new Set(['air', 'skin', 'fat', 'connective', 'sheath', 'cc_ligament', 'serratus', 'latissimus', 'brachialis', 'subclavius', 'rib']);
function presentes(p, passo = 0.7) {
  const m = new Map(), q = new THREE.Vector3(); let oss = 0;
  for (let i = 0; i < LARGURA / passo; i++) { let sombra = false; const s0 = vao(p, (i + 0.5) * passo - LARGURA / 2); for (let j = 1; j < p.prof / passo; j++) { const x = (i + 0.5) * passo, z = j * passo; q.copy(p.o).addScaledVector(p.u, x - LARGURA / 2).addScaledVector(p.d, funda(z, s0)); const k = tecido(q); if (sombra) break; if ([ix.humerus, ix.scapula, ix.clavicle, ix.rib].includes(k)) { sombra = true; oss++; } let a = m.get(k); if (!a) m.set(k, (a = { n: 0, x: 0, z: 0, pts: [] })); a.n++; a.x += x; a.z += z; a.pts.push([x, z]); } }
  const r = []; m.forEach((a, k) => { const id = ids[k]; if (SEM.has(id) || a.n * passo * passo < (id === 'bursa' || id === 'cartilage' || id === 'labrum' ? 5 : 9) && !['humerus', 'scapula', 'clavicle'].includes(id)) return; const cx = a.x / a.n, cz = a.z / a.n; const c = a.pts.reduce((b, s) => ((s[0] - cx) ** 2 + (s[1] - cz) ** 2 < (b[0] - cx) ** 2 + (b[1] - cz) ** 2 ? s : b)); r.push({ id, k, n: a.n, x: c[0] / LARGURA, z: Math.min(0.95, (c[1] + (/humerus|scapula|clavicle/.test(id) ? 3 : 0)) / p.prof) }); });
  return r.sort((a, b) => b.n - a.n);
}
function rotulos(lista) {
  for (const id of ['#lus', '#lsec']) { const el = $(id); el.replaceChildren(); if (!lista) continue; const y = []; for (const r of lista.slice(0, 9)) { const s = document.createElement('span'); s.textContent = nome(r.id); let z = r.z * 100; while (y.some((o) => Math.abs(o[1] - z) < 5.5 && Math.abs(o[0] - r.x) < 0.45)) z += 5.5; if (z > 97) continue; y.push([r.x, z]); s.style.left = Math.min(80, Math.max(20, r.x * 100)) + '%'; s.style.top = z + '%'; el.append(s); } }
}
function escalas() { const e = $('#escala'); e.replaceChildren(); for (let k = 0; k <= st.prof / 10; k++) { const s = document.createElement('i'); s.style.top = (k * 1000) / st.prof + '%'; s.textContent = k; e.append(s); } }
function tamanho() {
  for (const id of ['#us', '#sec']) { const c = $(id), cx = c.parentElement.parentElement.getBoundingClientRect(), f = LARGURA / st.prof, h = Math.min(cx.height - 8, (cx.width - 34) / f), w = h * f; c.parentElement.style.width = w + 'px'; c.parentElement.style.height = h + 'px'; const q = Math.min(1.5, devicePixelRatio), W = Math.max(60, Math.round(Math.min(620, w * q))); const H = Math.round(W / f); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } }
  const r = $('#c3').parentElement.getBoundingClientRect(); rend.setSize(r.width, r.height, false); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix();
}
function quadro() {
  requestAnimationFrame(quadro); const k = 0.16, da = Math.atan2(Math.sin(giro.a2 - giro.a), Math.cos(giro.a2 - giro.a)), db = giro.b2 - giro.b; const anda = Math.abs(da) + Math.abs(db) > 0.002; if (!sujo && !anda) return;
  giro.a += da * k; giro.b += db * k; const R = giro.r * Math.max(1, 0.95 / cam.aspect), alvo = new THREE.Vector3(6, -8, 0); cam.position.set(Math.sin(giro.a) * Math.cos(giro.b), Math.sin(giro.b), Math.cos(giro.a) * Math.cos(giro.b)).multiplyScalar(R).add(alvo); cam.lookAt(alvo);
  if (sujo) {
    sujo = false; tamanho(); const p = plano(), esconde = quiz && !quiz.resp; motor.desenhar($('#us'), p, 0, { ganho: st.ganho, foco: st.foco, marca: st.marca }); motor.desenhar($('#sec'), p, 1, { marca: st.marca });
    porSonda(p); if (folha.userData.w !== $('#us').width + 'x' + $('#us').height) { folha.material.map.dispose(); folha.userData.w = $('#us').width + 'x' + $('#us').height; } folha.material.map.needsUpdate = true; rotulos(st.nomes && !esconde ? presentes(p) : null); escalas(); $('#tampa').hidden = !esconde;
  }
  rend.render(cena, cam);
}

// ── Painel
const el = (tag, props = {}, ...f) => { const e = Object.assign(document.createElement(tag), props); e.append(...f); return e; };
function marcarJanela() { document.querySelectorAll('[data-j]').forEach((b) => b.classList.toggle('on', b.dataset.j === st.janela)); }
function painel() {
  document.documentElement.lang = L ? 'en' : 'pt-BR'; document.title = t('titulo'); $('h1').textContent = t('titulo'); $('#tus').textContent = t('us'); $('#tsec').textContent = t('corte'); $('#dica').textContent = t('dica3d'); $('#aviso').textContent = t('aviso'); $('#cred').textContent = t('credito'); $('#casa').textContent = '‹ ' + t('inicio');
  $('#lang').replaceChildren(...['PT', 'EN'].map((x, i) => el('button', { textContent: x, className: i === L ? 'on' : '', onclick: () => { L = i; guarda.por('lang', i); painel(); sujo = true; } })));
  $('#modos').replaceChildren(...['explorar', 'doencas', 'quiz', 'quizd'].map((m) => el('button', { textContent: t(m), className: m === modo ? 'on' : '', onclick: () => trocar(m) })));
  const p = $('#corpo'); p.replaceChildren();
  if (modo === 'doencas') { p.append(el('div', { className: 'chips' }, ...DOENCAS.map((d) => el('button', { textContent: d.n[L], className: d.id === st.doenca ? 'on' : '', onclick: () => { porDoenca(d.id); irJanela(d.jan); } })))); const d = DOENCAS.find((x) => x.id === st.doenca); p.append(el('ul', {}, ...d.a.map((x) => el('li', { textContent: x[L] })))); if (d.id !== 'normal') p.append(el('button', { className: 'fino', textContent: t('comparar'), onpointerdown: () => { vol = normal; motor.carregar(vol); sujo = true; }, onpointerup: () => porDoenca(st.doenca), onpointerleave: () => vol === normal && porDoenca(st.doenca) })); }
  if (quiz?.q) painelQuiz(p);
  if (!quiz || quiz.tipo === 'dx') {
    p.append(el('h2', { textContent: t('janelas') }), el('div', { className: 'chips' }, ...JANELAS.map((j) => { const b = el('button', { textContent: j.n[L], onclick: () => irJanela(j.id) }); b.dataset.j = j.id; return b; })));
    const j = JANELAS.find((x) => x.id === st.janela); if (j && modo === 'explorar') p.append(el('p', { textContent: j.d[L] }));
  }
  const barra = (k, a, b, s, u, mult = 1) => { const o = el('output', { textContent: +(st[k] / mult).toFixed(1) + u }), i = el('input', { type: 'range', min: a, max: b, step: s, value: st[k], id: 'r-' + k }); i.oninput = () => { st[k] = +i.value; o.textContent = +(st[k] / mult).toFixed(1) + u; sujo = true; }; return el('label', { htmlFor: 'r-' + k }, el('span', { textContent: t(k) }), i, o); };
  p.append(el('div', { className: 'barras' }, barra('girar', -180, 180, 1, '°'), barra('inclinar', -30, 30, 1, '°'), barra('balancar', -25, 25, 1, '°'), barra('prof', 20, 70, 5, ' cm', 10), barra('ganho', 0.4, 2, 0.05, ''), barra('foco', 0.5, 5, 0.1, ' cm')));
  const liga = (k, v, f) => { const i = el('input', { type: 'checkbox', checked: v }); i.onchange = () => { f(i.checked); sujo = true; }; return el('label', { className: 'lig' }, i, t(k)); };
  p.append(el('div', { className: 'ligs' }, liga('nomes', st.nomes, (v) => (st.nomes = v)), liga('musculos', musculos[0]?.visible ?? true, (v) => musculos.forEach((m) => (m.visible = v))), liga('pele', pele?.visible ?? true, (v) => (pele.visible = v)))); marcarJanela();
}
function porDoenca(id) { st.doenca = id; vol = adoecer(id); motor.carregar(vol); sujo = true; }
function trocar(m) { modo = m; quiz = null; st.marca = 0; if (st.doenca !== 'normal') porDoenca('normal'); if (m === 'doencas') porDoenca('rotura'), irJanela('ssp_l'); else if (m === 'quiz' || m === 'quizd') { quiz = { tipo: m === 'quizd' ? 'dx' : 'an', n: 0, ok: 0, total: m === 'quizd' ? 5 : 10 }; pergunta(); } painel(); sujo = true; }

// ── Quiz
function pergunta() {
  quiz.resp = null; quiz.n++; st.marca = 0;
  if (quiz.tipo === 'dx') { quiz.ordem ??= mistura([...DOENCAS, sorteia(DOENCAS)].map((d) => d.id)); const id = quiz.ordem[quiz.n - 1]; porDoenca(id); irJanela(sorteia(['ssp_l', 'ssp_s', 'lhb_s'])); quiz.q = { k: 'dx', certo: id, ops: DOENCAS.map((d) => d.id) }; return painel(); }
  for (let i = 0; i < 30; i++) {
    const j = sorteia(JANELAS); irJanela(j.id); st.girar = (Math.random() - 0.5) * 12; const a = presentes(plano()).filter((x) => NOMES[x.id] && x.id !== 'capsule'), k = sorteia(['nome', 'nome', 'toque', 'janela']);
    if (k === 'janela') { quiz.q = { k, certo: j.id, ops: mistura([j.id, ...mistura(JANELAS.filter((x) => x.id !== j.id)).slice(0, 3).map((x) => x.id)]) }; break; }
    const alvo = sorteia(a.filter((x) => k === 'nome' || x.n > 45)); if (!alvo || quiz.antes === alvo.id) continue; quiz.antes = alvo.id;
    if (k === 'nome') st.marca = alvo.k; const outros = mistura([...new Set([...a.map((x) => x.id), ...Object.keys(NOMES)])].filter((x) => x !== alvo.id && !['fluid', 'calcium', 'capsule'].includes(x))); quiz.q = { k, certo: alvo.id, ops: mistura([alvo.id, ...outros.slice(0, 3)]) }; break;
  }
  painel(); sujo = true;
}
const rotuloOp = (id) => (quiz.q.k === 'dx' ? DOENCAS.find((d) => d.id === id).n[L] : quiz.q.k === 'janela' ? JANELAS.find((j) => j.id === id).n[L] : nome(id));
function responder(id) { if (quiz.resp) return; quiz.resp = id ?? '?'; if (id === quiz.q.certo) quiz.ok++; if (quiz.q.k === 'toque') st.marca = ix[quiz.q.certo]; painel(); sujo = true; }
function painelQuiz(p) {
  const q = quiz.q, box = el('div', { className: 'quiz' });
  if (quiz.fim) { const r = 'melhor-' + quiz.tipo, m = Math.max(+(guarda.ler(r) ?? 0), quiz.ok); guarda.por(r, m); box.append(el('h2', { textContent: t('fim') }), el('strong', { textContent: `${quiz.ok}/${quiz.total}` }), el('p', { textContent: `${t('recorde')}: ${m}/${quiz.total}` }), el('button', { className: 'ir', textContent: t('denovo'), onclick: () => trocar(modo) })); p.append(box); return; }
  box.append(el('small', { textContent: `${quiz.n} ${t('de')} ${quiz.total}` }), el('h2', { textContent: q.k === 'toque' ? t('q_toque') + nome(q.certo) : t('q_' + q.k) }));
  if (q.k !== 'toque') box.append(el('div', { className: 'ops' }, ...q.ops.map((o) => el('button', { textContent: rotuloOp(o), disabled: !!quiz.resp, className: quiz.resp ? (o === q.certo ? 'certo' : o === quiz.resp ? 'errado' : '') : '', onclick: () => responder(o) }))));
  if (quiz.resp) { const ok = quiz.resp === q.certo; box.append(el('p', { className: ok ? 'msg certo' : 'msg errado', textContent: ok ? t('certo') : (q.k === 'toque' && nome(quiz.resp) ? t('ali') + nome(quiz.resp) + '. ' : '') + t('errado') + rotuloOp(q.certo) })); if (q.k === 'dx') box.append(el('ul', {}, ...DOENCAS.find((d) => d.id === q.certo).a.map((x) => el('li', { textContent: x[L] })))); box.append(el('button', { className: 'ir', textContent: quiz.n < quiz.total ? t('proxima') : t('fim'), onclick: () => { if (quiz.n < quiz.total) pergunta(); else { quiz.fim = true; st.marca = 0; painel(); sujo = true; } } })); }
  p.append(box);
}
$('#us').onpointerdown = (e) => { if (quiz?.q?.k !== 'toque' || quiz.resp) return; const r = e.target.getBoundingClientRect(), p = plano(); const x = ((e.clientX - r.left) / r.width - 0.5) * LARGURA; const q = p.o.clone().addScaledVector(p.u, x).addScaledVector(p.d, funda(((e.clientY - r.top) / r.height) * p.prof, vao(p, x))); responder(ids[tecido(q)]); };
$('#casa').onclick = (e) => { if (window.parent !== window) { e.preventDefault(); window.parent.postMessage('odisseia:inicio', '*'); } };
addEventListener('resize', () => (sujo = true));
addEventListener('keydown', (e) => { const k = { q: ['girar', -3], e: ['girar', 3], w: ['inclinar', 2], s: ['inclinar', -2], a: ['balancar', -2], d: ['balancar', 2] }[e.key.toLowerCase()]; if (k && !e.ctrlKey && !e.metaKey) { st[k[0]] += k[1]; const i = $('#r-' + k[0]); if (i) { i.value = st[k[0]]; st[k[0]] = +i.value; i.oninput(); } } });

(async () => {
  try { motor = criarMotor(meta, vol); await montar3D(); ponteiro(); irJanela('ssp_l'); giro.a = giro.a2; giro.b = giro.b2; $('#carga').remove(); window.__us = { st, plano, presentes, trocar, irJanela, quiz: () => quiz, responder, ids }; quadro(); }
  catch (e) { console.error(e); $('#carga').textContent = t('erro'); }
})();
