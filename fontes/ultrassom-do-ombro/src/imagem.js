// Motor de imagem: calcula o ultrassom e o corte anatômico no plano do transdutor, a partir do volume de tecidos.
// Tudo em milímetros. O = início da imagem na pele (centro), U = para a direita da imagem, D = direção do feixe.
export const LARGURA = 42;

// Por tecido: [brilho, granulação, feixes de fibras, atenuação dB/mm, tipo]  tipo: 0 comum, 1 osso, 2 líquido, 3 cálcio, 4 ar
const T = {
  air: [0, 0, 0, 0, 4], skin: [0.8, 0.35, 0, 0.12, 0], fat: [0.3, 0.55, 0.35, 0.06, 0], connective: [0.44, 0.6, 0.3, 0.07, 0],
  humerus: [0, 0, 0, 0, 1], scapula: [0, 0, 0, 0, 1], clavicle: [0, 0, 0, 0, 1], rib: [0, 0, 0, 0, 1],
  cartilage: [0.05, 0.25, 0, 0.02, 0], labrum: [0.78, 0.4, 0, 0.1, 0], capsule: [0.66, 0.4, 0, 0.08, 0], bursa: [0.07, 0.3, 0, 0, 2],
  ca_ligament: [0.74, 0.35, 0.5, 0.1, 0], ch_ligament: [0.7, 0.35, 0.5, 0.1, 0], cc_ligament: [0.7, 0.35, 0.5, 0.1, 0], ac_joint: [0.5, 0.5, 0, 0.08, 0], sheath: [0.08, 0.3, 0, 0, 2],
  artery: [0.04, 0.25, 0, 0, 2], vein: [0.03, 0.25, 0, 0, 2], nerve: [0.4, 0.4, 0.8, 0.06, 0], fluid: [0.015, 0.2, 0, -0.35, 2], calcium: [1, 0.1, 0, 0, 3],
};
const MUSCLE = [0.24, 0.55, 0.75, 0.08, 0];
const TENDON = [0.7, 0.4, 1, 0.1, 0];
const specOf = (id) => T[id] ?? (/_t$/.test(id) ? TENDON : MUSCLE);

// Direção das fibras de cada estrutura (x esquerda do paciente, y cima, z frente). 1 no fim = contorna a cabeça do úmero
const FIBER = {
  supraspinatus_t: [1, 0.35, -0.25, 1], supraspinatus_m: [1, 0.12, -0.55, 0], infraspinatus_t: [0.75, -0.25, -0.6, 1], infraspinatus_m: [0.85, -0.45, -0.2, 0], subscapularis_t: [1, -0.15, -0.2, 1], subscapularis_m: [0.85, -0.4, -0.6, 0],
  teres_minor_t: [0.6, -0.55, -0.6, 1], teres_minor_m: [0.7, -0.65, -0.2, 0], teres_major: [0.7, -0.7, -0.4, 0], biceps_long_t: [0.3, 1, -0.05, 1], biceps_long_m: [0, 1, 0, 0], deltoid: [0.25, 1, 0.05, 0], pectoralis_major_m: [1, 0.1, 0.8, 0], pectoralis_major_t: [1, 0.1, 0.6, 0],
  coracobiceps_t: [0.35, 1, 0, 0], biceps_short_m: [0.2, 1, 0, 0], coracobrachialis_m: [0.2, 1, 0, 0], triceps: [0.15, 1, 0, 0], ca_ligament: [0.8, 0.1, 0.6, 0], ch_ligament: [1, 0.1, 0.1, 0],
};
const COLOR = {
  air: '#000', skin: '#E3B79A', fat: '#E6CF7A', connective: '#8D8068', humerus: '#F1ECDD', scapula: '#DDD9CC', clavicle: '#E9E2CF', rib: '#D8D2C2', cartilage: '#7FC4E8', labrum: '#E39A4B', capsule: '#C9B79A', bursa: '#4FD0D6', sheath: '#4FD0D6', ca_ligament: '#D9C9A0', ch_ligament: '#D9C9A0', cc_ligament: '#D9C9A0', ac_joint: '#C4A982',
  artery: '#E03A34', vein: '#3F72D8', nerve: '#F0D34A', fluid: '#1E8FE0', calcium: '#FFFFFF',
};
const rgb = (h) => { const s = h.length === 4 ? [...h.slice(1)].map((c) => c + c).join('') : h.slice(1); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255); };
export const colorOf = (id) => COLOR[id] ?? (/_t$/.test(id) ? '#EFE6D2' : { deltoid: '#A8433F', supraspinatus_m: '#C2524A', infraspinatus_m: '#B34A3A', subscapularis_m: '#9E3C45', teres_minor_m: '#C56A52', triceps: '#8F3B3B' }[id] ?? '#A34C46');

const VERT = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; precision highp int; precision highp usampler3D;
in vec2 v; out vec4 cor;
uniform usampler3D vol; uniform ivec3 n; uniform vec3 lo; uniform float h;
uniform vec3 O, U, D, C; uniform float W, Z, ganho, foco, raio; uniform vec2 px; uniform int modo, marca;
uniform float esp[5 * 48]; uniform vec4 fib[48]; uniform vec3 pal[48];
int bruto(ivec3 i){ return any(lessThan(i, ivec3(0))) || any(greaterThanEqual(i, n)) ? 0 : int(texelFetch(vol, i, 0).r); }
int perto(vec3 p){ return bruto(ivec3(floor((p - lo) / h))); }
// Tecido no ponto p com borda lisa: pesos quadráticos em 27 vizinhos, vence o mais pesado
int tecido(vec3 p){
  vec3 g = (p - lo) / h - .5; ivec3 b = ivec3(floor(g)); int c0 = bruto(b); bool igual = true;
  for (int k = 1; k < 8; k++) if (bruto(b + ivec3(k & 1, (k >> 1) & 1, k >> 2)) != c0){ igual = false; break; }
  if (igual) return c0;
  ivec3 m = ivec3(floor(g + .5)); vec3 f = g - vec3(m); vec3 w[3]; w[0] = .5 * (.5 - f) * (.5 - f); w[1] = .75 - f * f; w[2] = .5 * (.5 + f) * (.5 + f);
  int id[5]; float s[5]; int n_ = 0; for (int k = 0; k < 5; k++){ id[k] = -1; s[k] = 0.; }
  for (int z = 0; z < 3; z++) for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++){ int t = bruto(m + ivec3(x, y, z) - 1); float q = w[x].x * w[y].y * w[z].z; for (int k = 0; k < 5; k++){ if (id[k] == t){ s[k] += q; break; } if (id[k] < 0){ id[k] = t; s[k] = q; break; } } }
  int r = id[0]; float o = s[0]; for (int k = 1; k < 5; k++) if (s[k] > o){ o = s[k]; r = id[k]; } return r;
}
float E(int t, int k){ return esp[t * 5 + k]; }
uvec3 emb(uvec3 x){ x = x * 1664525u + 1013904223u; x.x += x.y * x.z; x.y += x.z * x.x; x.z += x.x * x.y; x ^= x >> 16u; x.x += x.y * x.z; x.y += x.z * x.x; x.z += x.x * x.y; return x; }
float ac(ivec3 i){ return float(emb(uvec3(i + 4096)).x) / 4294967295.; }
float ruido(vec3 p){ ivec3 i = ivec3(floor(p)); vec3 f = fract(p); f = f * f * (3. - 2. * f); float r = 0.;
  for (int k = 0; k < 8; k++){ ivec3 o = ivec3(k & 1, (k >> 1) & 1, k >> 2); vec3 t = mix(1. - f, f, vec3(o)); r += t.x * t.y * t.z * ac(i + o); } return r; }
// Interferência: amplitude de dois campos aleatórios presos ao tecido, mais largos longe do foco
float granulado(vec3 p, float z){
  float l = .42 + .012 * abs(z - foco * 10.); vec3 q = vec3(dot(p, U) / l, dot(p, D) / .19, dot(p, cross(U, D)) / .9);
  float a = ruido(q) - .5, b = ruido(q + vec3(37.2, 11.7, 5.1)) - .5; return length(vec2(a, b)) * 3.1;
}
vec3 fibra(int t, vec3 p){
  vec4 f = fib[t]; if (f.w < .5) return normalize(f.xyz);
  vec3 r = normalize(p - C); return normalize(f.xyz - r * dot(f.xyz, r) + 1e-4);
}
// Feixes: riscos longos na direção da fibra; de lado viram pontos
float feixes(int t, vec3 p, float fino){
  vec3 f = fibra(t, p), r = fib[t].w > .5 ? normalize(p - C) : normalize(cross(f, vec3(.21, .13, .97))), s = normalize(cross(f, r));
  float camada = fib[t].w > .5 ? length(p - C) : dot(p, r); vec3 q = vec3(camada / fino, dot(p, s) / (fino * 1.7), dot(p, f) / (fino * 16.));
  return ruido(q) * .65 + ruido(q * 2.1 + 9.) * .35;
}
float vao(float x){ vec3 q = O + U * x; float a = 0.; for (int k = 0; k < 36; k++){ a = float(k) * .5; if (perto(q + D * a) != 0) break; } if (a < .4) return 0.; if (a > 17.) return 0.; float b = a; a -= .6; for (int k = 0; k < 5; k++){ float m = .5 * (a + b); if (tecido(q + D * m) != 0) b = m; else a = m; } return b; }
float funda(float z, float s){ float k = 1. - smoothstep(0., 1., z / (s * 2.6 + 6.)); return z + s * k; }
void main(){
  vec2 uv = vec2(v.x, 1. - v.y); float x = (uv.x - .5) * W, s0 = (vao(x - 1.6) + vao(x) * 2. + vao(x + 1.6)) * .25, z = funda(uv.y * Z, s0); vec3 p = O + U * x + D * z; int t = tecido(p);
  bool borda = false;
  if (marca > 0){ bool eu = t == marca; for (int k = 0; k < 4; k++){ vec2 d = vec2(k < 2 ? 1. : 0., k < 2 ? 0. : 1.) * (k % 2 == 0 ? 1.6 : -1.6) * px; if ((tecido(p + U * d.x * W + D * d.y * Z) == marca) != eu) borda = true; } }
  if (modo == 1){
    vec3 c = pal[t]; float s = 1.;
    if (fib[t].x != 0. || fib[t].y != 0.) s = .8 + .4 * feixes(t, p, .9);
    int a = tecido(p + D * .28), b = tecido(p + U * .28); if (a != t || b != t) s *= .45;
    if (E(t, 4) == 1.) s *= .9 + .2 * ruido(p / .9);
    cor = vec4(borda ? vec3(1., .55, .1) : c * s, 1.); return;
  }
  // Caminho do som: acha o primeiro osso ou cálcio e soma a atenuação até este ponto
  float passo = .3, db = 0., zo = -1., zc = -1.; bool corpo = false; int nmax = int(min(z + 1., Z) / passo) + 1;
  for (int k = 0; k < 260; k++){
    if (k >= nmax) break; float zk = float(k) * passo; int q = perto(O + U * x + D * zk); float tipo = E(q, 4);
    if (!corpo){ if (q == 0) continue; corpo = true; }
    if (tipo == 1.){ zo = zk; break; }
    if (tipo == 3. && zc < 0.) zc = zk;
    db += E(q, 3) * passo;
  }
  if (zo >= 0.){ float a = max(zo - passo * 2.5, 0.), b = zo + passo * 1.5; for (int k = 0; k < 7; k++){ float m = .5 * (a + b); if (E(tecido(O + U * x + D * m), 4) == 1.) b = m; else a = m; } zo = b; }
  float g = granulado(p, z), y = 0.;
  if (t == 0) y = corpo ? .02 : .05;
  else if (zo >= 0. && z >= zo - .05){
    // Osso: linha brilhante conforme o ângulo, depois sombra com reverberação fraca
    vec3 q = O + U * x + D * zo; float e = 1.; int l = tecido(O + U * (x - .9) + D * (zo - .55)), r = tecido(O + U * (x + .9) + D * (zo - .55)); if (E(l, 4) == 1. || E(r, 4) == 1.) e = .6;
    float d = z - zo; y = 1.15 * e * exp(-pow(max(d - .15, 0.) / .42, 2.)) + .16 * exp(-d / 1.6) * g + .035 * g * exp(-d / 9.);
  } else {
    float base = E(t, 0), gr = E(t, 1), fx = E(t, 2);
    if (fx > 0. && (fib[t].x != 0. || fib[t].y != 0. || fib[t].z != 0.)){
      bool tend = base > .6; float s = feixes(t, p, tend ? .34 : .62); float c = abs(dot(D, fibra(t, p)));
      // Anisotropia: o tendão escurece quando o feixe não chega perpendicular às fibras
      float an = tend ? mix(.2, 1., exp(-pow(c / .3, 2.))) : mix(.75, 1., 1. - c);
      base *= an * (tend ? .5 + 1. * s : .55 + 1.7 * pow(smoothstep(.45, .85, s), 1.5) * fx * 1.6);
    } else if (fx > 0.) base *= .7 + .7 * ruido(vec3(dot(p, U) / 3.2, dot(p, D) / .8, dot(p, cross(U, D)) / 3.));
    y = base * mix(1., g, gr);
    // Interfaces: eco onde o tecido muda ao longo do feixe
    int a = tecido(p - D * .3), b = tecido(p + D * .15);
    if (a != t || b != t){ int o = a != t ? a : b; if (E(o, 4) < 1. || E(o, 4) == 2.) y += (.2 + .5 * abs(E(o, 0) - E(t, 0))) * (.6 + .5 * g); }
    if (E(t, 4) == 3.) y = .95 + .2 * g;
    y *= pow(10., -clamp(db, -4., 9.) / 26.);
    if (zc >= 0. && z > zc + 1.5) y *= .12 + .3 * exp(-(z - zc - 1.5) / 2.);
  }
  y += .018 * ruido(vec3(gl_FragCoord.xy * .6, z)) * (1. + z / 25.);
  y = pow(clamp(y * ganho, 0., 1.4), .86); y = y / (1. + .22 * y); 
  vec3 c = vec3(y) * vec3(.98, 1., 1.03); if (borda) c = vec3(1., .55, .1);
  cor = vec4(c, 1.);
}`;

export function criarMotor(meta, dados) {
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false });
  if (!gl) throw new Error('webgl2');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(pr, n);
  gl.bindTexture(gl.TEXTURE_3D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  const [nx, ny, nz] = meta.n;
  const carregar = (d) => gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8UI, nx, ny, nz, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, d);
  carregar(dados);
  const esp = new Float32Array(240), fib = new Float32Array(192), pal = new Float32Array(144);
  meta.ids.forEach((id, i) => { esp.set(specOf(id), i * 5); fib.set(FIBER[id] ?? [0, 0, 0, 0], i * 4); pal.set(rgb(colorOf(id)), i * 3); });
  gl.uniform1fv(u('esp'), esp); gl.uniform4fv(u('fib'), fib); gl.uniform3fv(u('pal'), pal);
  gl.uniform3i(u('n'), nx, ny, nz); gl.uniform3fv(u('lo'), meta.lo); gl.uniform1f(u('h'), meta.h); gl.uniform3fv(u('C'), meta.head); gl.uniform1f(u('raio'), meta.r);
  const loc = Object.fromEntries(['O', 'U', 'D', 'W', 'Z', 'ganho', 'foco', 'px', 'modo', 'marca'].map((k) => [k, u(k)]));
  return {
    carregar,
    // Desenha no canvas 2D de destino. plano = {O, U, D, prof}
    desenhar(destino, plano, modo, { ganho = 1, foco = 2, marca = 0 } = {}) {
      const w = destino.width, h = destino.height;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform3fv(loc.O, plano.O); gl.uniform3fv(loc.U, plano.U); gl.uniform3fv(loc.D, plano.D); gl.uniform1f(loc.W, LARGURA); gl.uniform1f(loc.Z, plano.prof);
      gl.uniform1f(loc.ganho, ganho); gl.uniform1f(loc.foco, foco); gl.uniform2f(loc.px, 1 / w, 1 / h); gl.uniform1i(loc.modo, modo); gl.uniform1i(loc.marca, marca);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      destino.getContext('2d').drawImage(cv, 0, 0);
    },
  };
}
