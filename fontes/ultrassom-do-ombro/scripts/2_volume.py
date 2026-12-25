# Malhas -> volume de tecidos (cada ponto sabe qual estrutura é) + malhas leves para o 3D
#   python 2_volume.py <ombro.npz> <pasta de saída>
import sys, json, gzip, numpy as np, igl, trimesh
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage import measure
D = np.load(sys.argv[1]); out = sys.argv[2]
H = .65; LO = np.array([-66., -78., -80.]); HI = np.array([60., 52., 60.]); N = np.ceil((HI - LO) / H).astype(int); print('grade', N, N.prod() / 1e6)
ax = [LO[i] + (np.arange(N[i]) + .5) * H for i in range(3)]
def mesh(k): return D[k + '_v'].astype(float), D[k + '_f'].astype(np.int64)
def fill(k, grow=0):
    """Pontos dentro da malha (número de voltas: funciona mesmo com malha imperfeita)"""
    V, F = mesh(k); m = np.zeros(N, bool); a = np.maximum(((V.min(0) - 2 - LO) / H).astype(int), 0); b = np.minimum(((V.max(0) + 2 - LO) / H).astype(int) + 1, N)
    if (b <= a).any(): return m
    G = np.stack(np.meshgrid(*[ax[i][a[i]:b[i]] for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    w = igl.fast_winding_number(V, F, G); s = np.abs(w) > .5
    m[a[0]:b[0], a[1]:b[1], a[2]:b[2]] = s.reshape(b - a); return m
IDS = ['air', 'skin', 'fat', 'connective', 'humerus', 'scapula', 'clavicle', 'rib', 'cartilage', 'labrum', 'capsule', 'bursa', 'deltoid', 'supraspinatus_m', 'supraspinatus_t', 'infraspinatus_m', 'infraspinatus_t', 'subscapularis_m', 'subscapularis_t',
       'teres_minor_m', 'teres_minor_t', 'teres_major', 'biceps_long_t', 'biceps_short_m', 'coracobiceps_t', 'coracobrachialis_m', 'pectoralis_major_m', 'pectoralis_major_t', 'pectoralis_minor', 'trapezius', 'latissimus', 'serratus', 'triceps', 'brachialis', 'subclavius',
       'ca_ligament', 'ch_ligament', 'cc_ligament', 'ac_joint', 'sheath', 'artery', 'vein', 'nerve', 'fluid', 'calcium', 'biceps_long_m']
I = {k: i for i, k in enumerate(IDS)}; L = np.zeros(N, np.uint8)
G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).astype('f4')
def put(m, k, over=None): L[m if over is None else m & over] = I[k]
M = {k[:-2]: fill(k[:-2]) for k in D.files if k.endswith('_v') and not k.startswith('ins_')}
bone = M['humerus'] | M['scapula'] | M['clavicle'] | M['ribs']
# ── pele: fecho suave em volta de tudo
solid = np.zeros(N, bool)
for k, m in M.items(): solid |= m
pad = 30; P = np.pad(solid, pad); P = nd.zoom(P.astype('f4'), .5, order=1) > .5; h2 = H * 2
d = nd.distance_transform_edt(~P) * h2; big = d < 17; e = nd.distance_transform_edt(big) * h2; body = nd.gaussian_filter((e > 13.2).astype('f4'), 1.6)
body = nd.zoom(body, 2, order=1); body = body[pad:pad + N[0], pad:pad + N[1], pad:pad + N[2]]; body = np.pad(body, [(0, N[i] - body.shape[i]) for i in range(3)], mode='edge'); inside = body > .5
di = nd.distance_transform_edt(np.pad(inside, 1, mode='edge'))[1:-1, 1:-1, 1:-1] * H
L[inside] = I['connective']; put(di < 1.7, 'skin', inside)
near = nd.distance_transform_edt(~solid) * H; put(inside & (di >= 1.7) & (near > .1) & (di < 14), 'fat')
# O modelo traz o tendão do supraespinal com ~3 mm. Engrossa para fora, para perto dos 5 a 6 mm habituais
hc = np.array([2.4, 1.3, -1.8])
for k, r, g_ in (('supraspinatus', 26, 2.4), ('subscapularis', 24, 1.2)):
    t = M[k] & (cKDTree(D[f'ins_{k}_v']).query(G)[0].reshape(N) < r); d = nd.distance_transform_edt(~t) * H; M[k] |= (d < g_) & (np.linalg.norm(G - hc, axis=-1) > 21) & ~bone & ~M['biceps_long'] & ~M['ca_ligament']
# Inserção do supraespinal: camada contínua sobre a faceta superior, de 5,5 mm afinando até o osso
dhu = nd.distance_transform_edt(~M['humerus']) * H; X, Y, Z = G[..., 0], G[..., 1], G[..., 2]
esp = np.clip(5.5 * (1 - ((-X - 7) / 16).clip(0) ** 1.4), 0, 5.5) * np.clip((14 - np.abs(Z + 1)) / 4, 0, 1)
faixa = (dhu > 0) & (dhu < esp) & (X < 9) & (X > -23) & (Y > 8) & ~bone & ~M['biceps_long'] & ~M['infraspinatus'] & ~M['ca_ligament']; M['supraspinatus'] |= faixa
# ── músculos e tendões
ins = {k: cKDTree(D[f'ins_{k}_v']) for k in ('supraspinatus', 'infraspinatus', 'subscapularis', 'teres_minor')}
def split(k, reach):
    m = M[k]; q = G[m]; t = np.zeros(N, bool); t[m] = ins[k].query(q)[0] < reach; return m & ~t, t
for k in ('serratus', 'latissimus', 'triceps', 'brachialis', 'subclavius', 'trapezius', 'pectoralis_minor', 'teres_major'): put(M[k], k)
pm = M['pectoralis_major']; put(pm, 'pectoralis_major_m'); put(pm & (nd.distance_transform_edt(~M['humerus']) * H < 13), 'pectoralis_major_t')
put(M['coracobrachialis'], 'coracobrachialis_m'); put(M['biceps_short'], 'biceps_short_m')
tip = D['coracobrachialis_v'][D['coracobrachialis_v'][:, 1].argmax()]; put((M['coracobrachialis'] | M['biceps_short']) & (np.linalg.norm(G - tip, axis=-1) < 24), 'coracobiceps_t')
for k, r in (('subscapularis', 24), ('teres_minor', 12), ('infraspinatus', 24), ('supraspinatus', 25)): a, b = split(k, r); put(a, k + '_m'); put(b, k + '_t')
manguito = M['supraspinatus'] | M['infraspinatus'] | M['subscapularis'] | M['teres_minor']; put(M['deltoid'] & ~manguito, 'deltoid')
for k, n in (('axillary_nerve', 'nerve'), ('axillary_artery', 'artery'), ('cephalic_vein', 'vein')): put(M[k], n)
# bursa: película entre o deltoide/acrômio e o manguito. Da malha só fica a faixa colada ao manguito
cuff = M['supraspinatus'] | M['infraspinatus'] | M['subscapularis'] | M['teres_minor']; dc = nd.distance_transform_edt(~(cuff | M['humerus'])) * H
perto_b = nd.distance_transform_edt(~M['bursa']) * H < 5; livre = perto_b & ~cuff & ~bone & ~M['biceps_long'] & inside & (Y > -4)
put(livre & (dc > .2) & (dc <= 1.3), 'bursa'); put(livre & (dc > 1.3) & (dc < 2.3), 'fat')
for k in ('cc_ligament', 'ch_ligament', 'capsule', 'ca_ligament'): put(M[k] & ~cuff if k in ('ch_ligament', 'capsule') else M[k], k)
put(M['labrum'], 'labrum'); put(M['ac_capsule'] | M['ac_disc'], 'ac_joint')
# ── bíceps: cabeça longa e bainha
bl = M['biceps_long']; bl = bl | (nd.binary_dilation(bl, iterations=1) & (G[..., 1] > -40) & ~bone); put(bl & (G[..., 1] < -62), 'biceps_long_m')
put(M['sheath'], 'sheath', ~bone); put(bl & (G[..., 1] >= -62), 'biceps_long_t')
# ── ossos e cartilagem
put(M['ribs'], 'rib'); put(M['scapula'], 'scapula'); put(M['clavicle'], 'clavicle'); put(M['humerus'], 'humerus')
hd = D['humerus_v']; hd = hd[(hd[:, 1] > -14) & (hd[:, 0] > 0)]; A = np.c_[2 * hd, np.ones(len(hd))]; s = np.linalg.lstsq(A, (hd ** 2).sum(1), rcond=None)[0]; HC = s[:3]; HR = float(np.sqrt(s[3] + HC @ HC)); print('cabeça do úmero', HC.round(1), round(HR, 1))
nrm = (G - HC) / np.maximum(np.linalg.norm(G - HC, axis=-1, keepdims=True), 1e-3); face = nrm @ np.array([.72, .62, -.31]); dh = nd.distance_transform_edt(~M['humerus']) * H
put((dh > 0) & (dh < 1.7) & (face > .12) & ~M['scapula'] & ~bl, 'cartilage')
dg = nd.distance_transform_edt(~M['scapula']) * H; put((dg > 0) & (dg < 1.5) & (np.linalg.norm(G - HC, axis=-1) < HR + 5) & ~M['humerus'] & ~M['labrum'] & (G[..., 0] > HC[0]), 'cartilage')
L[~inside & ~solid] = 0
# ── vãos do modelo: cada músculo cresce até 3 mm no tecido frouxo, deixando uma película entre eles
grow = [('deltoid', 3.2), ('infraspinatus_m', 2.4), ('teres_minor_m', 2.4), ('subscapularis_m', 2.4), ('supraspinatus_m', 2.4), ('supraspinatus_t', 1.4), ('infraspinatus_t', 1.2), ('subscapularis_t', 1.6), ('pectoralis_major_m', 2), ('triceps', 2), ('coracobrachialis_m', 1.5), ('biceps_short_m', 1.5)]
best = np.full(N, 99., 'f4'); second = best.copy(); who = np.zeros(N, np.uint8); lim = np.zeros(N, 'f4')
for k, r in grow:
    d = (nd.distance_transform_edt(L != I[k]) * H).astype('f4'); b = d < best; second = np.where(b, best, np.minimum(second, d)); who[b] = I[k]; lim[b] = r; best = np.minimum(best, d)
g_ = (L == I['connective']) & (best < lim) & (second - best > .9); L[g_] = who[g_]
cnt = np.bincount(L.ravel(), minlength=len(IDS)); print({k: round(cnt[i] * H ** 3 / 1000, 2) for k, i in I.items() if cnt[i]})
raw = np.transpose(L, (2, 1, 0)).tobytes(); z = gzip.compress(raw, 9); open(out + '/volume.gz', 'wb').write(z); print('volume', len(raw) // 1024, 'KB ->', len(z) // 1024, 'KB')
json.dump({'ids': IDS, 'n': N.tolist(), 'lo': LO.tolist(), 'h': H, 'head': HC.round(2).tolist(), 'r': round(HR, 2)}, open(out + '/volume.json', 'w'))
np.save('/home/user/fontes/vol.npy', L)
# ── malhas para o 3D
sc = trimesh.Scene()
def add(n, V, F):
    m = trimesh.Trimesh(V, F, process=True); m.vertex_normals; sc.add_geometry(m, node_name=n, geom_name='g_' + n)
b2 = nd.gaussian_filter(np.pad(body, 1, mode='edge'), 1.2)[::2, ::2, ::2]; v, f, _, _ = measure.marching_cubes(b2, .5); add('skin', v * 2 * H + LO - H / 2, f[:, ::-1])
for k in ('humerus', 'scapula', 'clavicle', 'deltoid', 'supraspinatus', 'infraspinatus', 'subscapularis', 'teres_minor', 'teres_major', 'biceps_long', 'biceps_short', 'coracobrachialis', 'ca_ligament', 'axillary_artery', 'cephalic_vein', 'labrum'):
    V, F = mesh(k); keep = (V[F].mean(1)[:, 1] > -95) & (V[F].mean(1)[:, 0] < 95); add(k, V, F[keep])
open(out + '/bruto.glb', 'wb').write(trimesh.exchange.gltf.export_glb(sc, include_normals=True))
