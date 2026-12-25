# Curvas -> tubos, com as correções anatômicas desta versão, e contexto -> GLB
#   python 2_montar.py <anat.json> <saida.glb>
import json, sys, numpy as np, trimesh
D = json.load(open(sys.argv[1])); C = {k: [np.array(s) for s in v if len(s) > 1] for k, v in D['curves'].items()}
MIN_R = 0.0011  # vasos finos ficam com pelo menos 2,2 mm de diâmetro, para aparecer na tela
near = lambda p, S: int(np.argmin(np.linalg.norm(S[:, :3] - p[:3], axis=1)))
def bridge(a, b, r, bow=(0, 0, 0), n=12):
    t = np.linspace(0, 1, n)[:, None]; p = a[:3] * (1 - t) + b[:3] * t + np.array(bow) * (4 * t * (1 - t)); return np.c_[p, np.full(n, r)]
def smooth(S, it=6):
    S = S.copy()
    for _ in range(it): S[1:-1, :3] = (S[:-2, :3] + 2 * S[1:-1, :3] + S[2:, :3]) / 4
    return S
def root(S, parent, cap=0.012):
    """Começa o ramo dentro do vaso de origem, sem deixar vão"""
    P = np.vstack(C[parent]); d0, d1 = (np.min(np.linalg.norm(P[:, :3] - e[:3], axis=1)) for e in (S[0], S[-1]))
    if d1 < d0: S = S[::-1]
    q = P[near(S[0], P)]; g = np.linalg.norm(q[:3] - S[0, :3])
    assert g <= cap, (parent, g)
    return np.vstack([np.r_[q[:3], S[0, 3]], S]) if g > 5e-4 else S
one = lambda n: C[n][0]
both = lambda n: [s for side in 'lr' for s in C[f'{n}.{side}']]
V = {}
# ── Tronco celíaco
V['celiac'] = C['Coeliac trunk']
V['left_gastric'] = C['Left gastric artery']; V['common_hepatic'] = C['Common hepatic artery']
V['gastroduodenal'] = C['Gastroduodenal artery']; V['splenic'] = C['Splenic artery']
# CORREÇÃO 1: a curva "Proper hepatic artery" entra no lobo direito. O calibre cai de 3 para 2 mm no ponto 18 (31 mm): ali é a divisão
H = C['Proper hepatic artery']
V['proper_hepatic'] = [H[0][:19]]; V['right_hepatic'] = [H[0][18:], H[1], H[2]]
# CORREÇÃO 2: "Anterior inferior pancreaticoduodenal artery" #0 segue as veias gastromentais na curvatura maior. É a arcada gastromental + a pancreaticoduodenal
A = one('Anterior inferior pancreaticoduodenal artery'); GD = one('Gastroduodenal artery'); LV = one('Left gastro-omental vein'); SP = C['Splenic artery'][0]
j = near(GD[-1], A); m = near(LV[0], A)
V['right_gastroomental'] = [smooth(np.vstack([bridge(GD[-1], A[j], .001)[:-1], A[m:j + 1][::-1]]))]
tail = LV[near(A[0], LV):].copy(); tail[:, 3] = .001
q = SP[near(tail[-1], SP)]
V['left_gastroomental'] = [smooth(np.vstack([A[:m + 1][::-1], tail, np.r_[q[:3], .001]]))]
IP = one('Inferior pancreaticoduodenal artery'); e = IP[-1] if np.linalg.norm(IP[-1, :3] - A[-1, :3]) < np.linalg.norm(IP[0, :3] - A[-1, :3]) else IP[0]
V['pancreaticoduodenal'] = [root(IP, 'Superior mesenteric artery'), smooth(np.vstack([bridge(e, A[-1], .001, n=6)[:-1], A[j:][::-1], bridge(A[j], GD[-1], .001)[1:]]))]
# ── Mesentérica superior
S = C['Superior mesenteric artery']
V['sma'] = [root(S[0], 'Abdominal aorta')]; V['jejunal'] = [S[4], S[5], S[6], S[7]]
V['middle_colic'] = C['Middle colic artery']; V['right_colic'] = [root(C['Right colic artery'][0], 'Superior mesenteric artery'), C['Right colic artery'][1]]
V['ileocolic'] = [root(one('Ileocolic artery'), 'Superior mesenteric artery'), *C['Colic branch of ileocolic artery'], *C['Ileal branch of ileocolic artery']]
V['appendicular'] = C['Appendicular artery']; V['marginal'] = C['Marginal artery']
# ── Mesentérica inferior
V['ima'] = [root(one('Inferior mesenteric artery'), 'Abdominal aorta')]
V['left_colic'] = C['Left colic artery'] + C['Ascending branch of left colic artery'] + C['Descending branch of left colic artery']
V['left_colic_asc'] = C['Ascending branch of left colic artery']; V['left_colic_desc'] = C['Descending branch of left colic artery']
V['sigmoid'] = C['Sigmoid arteries']; V['superior_rectal'] = C['Superior anorectal artery']
# ── Aorta e ramos parietais
AO = one('Abdominal aorta'); V['aorta'] = [AO]
V['inferior_phrenic'] = [root(one('Inferior phrenic artery'), 'Abdominal aorta')]
V['lumbar'] = both('Lumbar arteries'); V['subcostal'] = both('Subcostal artery'); V['median_sacral'] = [root(one('Median sacral artery'), 'Abdominal aorta', .02)]
# ── Rins, suprarrenais e gônadas
V['right_renal'] = [root(one('Right renal artery'), 'Abdominal aorta')]; V['left_renal'] = C['Left renal artery']
V['renal_anterior'] = both('Anterior branch of renal artery'); V['renal_posterior'] = both('Posterior branch of renal artery')
V['inferior_suprarenal'] = [root(s, p) if i == 0 else s for sd, p in (('l', 'Left renal artery'), ('r', 'Right renal artery')) for i, s in enumerate(C[f'Inferior suprarenal artery.{sd}'])]
V['testicular'] = [root(one('Left testicular artery'), 'Abdominal aorta'), root(one('Right testicular artery.r'), 'Abdominal aorta')]
V['x_arcuate'] = C['Intrarenal arteries of left kidney'] + C['Intrarenal arteries of right kidney']
# ── Pelve
for k, n in dict(common_iliac='Common iliac artery', external_iliac='External iliac artery', internal_iliac='Internal iliac artery', iliac_anterior='Anterior division of internal iliac artery', iliac_posterior='Posterior division of internal iliac artery',
                 superior_gluteal='Superior gluteal artery', inferior_gluteal='Inferior gluteal artery', internal_pudendal='Internal pudendal artery').items(): V[k] = both(n)
V['iliolumbar'] = both('Iliolumbar artery') + both('Lumbar branch of iliolumbar artery') + both('Iliacus branch of iliolumbar artery')
V['inferior_epigastric'] = [root(one(f'Inferior epigastric artery.{s}'), f'External iliac artery.{s}') for s in 'lr']
# CORREÇÃO 3: a obturatória do modelo começa solta, a 37 mm da origem. Trecho inicial completado junto à parede lateral da pelve
V['obturator'] = []
for s, sg in (('l', 1), ('r', -1)):
    a = one(f'Anterior division of internal iliac artery.{s}')[-1]; o = one(f'Obturator artery.{s}')
    V['obturator'].append(smooth(np.vstack([bridge(a, o[0], o[0, 3], (sg * .003, 0, .004))[:-1], o])))
V['x_femoral'] = [s[:40] for s in both('Femoral artery')]


# ═══ Vasos desenhados para este projeto (trajeto esquemático, ancorado nos órgãos) ═══
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
import networkx as nx
M = {k: np.array(m['v']) for k, m in D['meshes'].items()}
ab = lambda name, p: M[name][cKDTree(M[name]).query(p)[1]]            # ponto do órgão mais perto de p
def path(pts, r0, r1=None, step=.0025):
    """Curva suave por pontos, afinando de r0 a r1"""
    P = np.array([np.asarray(p)[:3] for p in pts], float); P = P[np.r_[True, np.linalg.norm(np.diff(P, axis=0), axis=1) > 1e-4]]
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1) ** .5)]; n = max(6, int(np.linalg.norm(np.diff(P, axis=0), axis=1).sum() / step))
    Q = CubicSpline(t, P)(np.linspace(0, t[-1], n)) if len(P) > 2 else np.linspace(P[0], P[-1], n)
    return np.c_[Q, np.linspace(r0, r1 or r0, n)]
at = lambda S, y: S[int(np.argmin(np.abs(S[:, 1] - y)))]
mir = lambda S, sg: S * np.array([sg, 1, 1, 1][:S.shape[-1]])
LR = (('l', 1), ('r', -1))
AD = {s: one(f'Anterior division of internal iliac artery.{s}')[-1] for s, _ in LR}

# Curvatura menor: caminho mais curto sobre o estômago, do piloro à cárdia (as aberturas da malha)
stm = trimesh.Trimesh(D['meshes']['o_stomach']['v'], D['meshes']['o_stomach']['f'], process=True)
edge = stm.edges_sorted[trimesh.grouping.group_rows(stm.edges_sorted, require_count=1)]
rings = sorted((stm.vertices[list(c)].mean(0) for c in nx.connected_components(nx.Graph(edge.tolist())) if len(c) > 20), key=lambda c: c[0])
g = nx.Graph(); g.add_weighted_edges_from((a, b, np.linalg.norm(stm.vertices[a] - stm.vertices[b])) for a, b in stm.edges_unique)
pyl, car = rings[0], min(rings[1:], key=lambda c: np.linalg.norm(c - V['left_gastric'][0][-1][:3]))
vi = lambda p: int(np.argmin(np.linalg.norm(stm.vertices - p, axis=1)))
LC = stm.vertices[nx.shortest_path(g, vi(pyl), vi(car), 'weight')]; LC = path(LC[::max(1, len(LC) // 9)], .001)
LC[:, :3] += (np.array([-.002, .0015, 0]))
print('curvatura menor', round(np.linalg.norm(np.diff(LC[:, :3], axis=0), axis=1).sum() * 1000), 'mm', pyl.round(3), car.round(3))
half = int(len(LC) * .45); lg = V['left_gastric'][0]
g0 = len(lg) // 3
V['left_gastric'] = [np.vstack([lg[:g0], path([lg[g0], (lg[g0][:3] + LC[-7, :3]) / 2 + [0, .003, -.002], LC[-7], *LC[half:-9][::-6], LC[half]], .0017, .0009)[1:]])]
PH = V['proper_hepatic'][0]
V['right_gastric'] = [path([PH[4], (PH[4][:3] + LC[2, :3]) / 2 + [0, -.002, .004], LC[2], *LC[8:half:7], LC[half]], .0011, .0009)]
# Hepática esquerda até a fissura umbilical; cística sobre a vesícula
V['left_hepatic'] = [path([PH[-1], (-.028, 1.173, .061), (-.006, 1.184, .058), (.006, 1.194, .066)], .0014), path([(.006, 1.194, .066), (.02, 1.198, .076), (.04, 1.193, .082)], .0012, .0009), path([(.006, 1.194, .066), (.022, 1.21, .062), (.048, 1.215, .058)], .0012, .0009), path([(-.006, 1.184, .058), (-.012, 1.186, .072), (-.018, 1.185, .084)], .0011, .0009)]
GB = M['o_gallbladder']; neck, fund = GB[np.argmax(GB[:, 1])], GB[np.argmax(GB[:, 2] - GB[:, 1])]; RH = V['right_hepatic'][0]; o = RH[near(neck, RH)]
gb = [ab('o_gallbladder', neck * (1 - t) + fund * t + np.array([-.02, .01, 0])) + [-.001, .0008, 0] for t in (.12, .35, .6, .85)]
V['cystic'] = [path([o, *gb], .0011, .0009)]
# Gástricas curtas: do hilo do baço ao fundo gástrico
HIL = C['Splenic artery'][0][-12]; fundus = [ab('o_stomach', p) for p in ((.099, 1.182, .012), (.098, 1.196, .016), (.092, 1.209, .02), (.082, 1.219, .024))]
V['short_gastric'] = [path([HIL, (HIL[:3] + f) / 2 + [.006, .003, -.004], f], .0011, .0009) for f in fundus]
# Pancreáticas dorsal e magna
SA = C['Splenic artery'][0]; pan = lambda x, y: ab('o_pancreas', (x, y, .015))
i1, i2 = near(np.array([.018, 1.15, .02]), SA), near(np.array([.052, 1.155, .01]), SA)
def panc(i, x):
    top, low = pan(x, 1.14), pan(x + .002, 1.118); return [path([SA[i], top, (top + low) / 2 + [0, 0, -.001], low], .0012, .0009), path([(top + low) / 2, pan(x + .016, 1.125)], .0009), path([(top + low) / 2, pan(x - .012, 1.12)], .0009)]
V['dorsal_pancreatic'] = panc(i1, .014); V['great_pancreatic'] = panc(i2, .046)
# Íleo: ramos do terço distal da mesentérica superior
SM = S[0]; V['ileal'] = [S[1], S[2]] + [path([p, (p[:3] + q) / 2 + [0, -.006, .008], q], .0011, .0009) for p, q in ((at(SM[:90], y), ab('o_jejunum', t)) for y, t in ((1.03, (.03, .985, .06)), (1.015, (.015, .955, .06)), (1.0, (-.01, .94, .06))))]
# Frênica inferior esquerda: espelho da direita, com a cúpula 1 cm mais baixa
fr = V['inferior_phrenic'][0]; fl = fr.copy(); fl[:, 0] = 2 * fr[0, 0] - fr[:, 0]; fl[:, 1] -= .012 * np.clip((fl[:, 1] - 1.17) / .06, 0, 1); V['inferior_phrenic'] = [fr, fl]
# Suprarrenais superior (da frênica) e média (da aorta)
AG = M['o_adrenals']; V['superior_suprarenal'], V['middle_suprarenal'] = [], []
for sg, ph in ((1, fl), (-1, fr)):
    G = AG[AG[:, 0] * sg > 0]; top = G[np.argmax(G[:, 1])]; inn = G[np.argmin(np.abs(G[:, 0]))]; k = near(top + [-sg * .02, .012, 0], ph)
    for dx in (0, .006, .012): q = G[np.argmin(np.linalg.norm(G - (top + [sg * dx, -dx * .6, 0]), axis=1))]; V['superior_suprarenal'].append(path([ph[k], (ph[k][:3] + q) / 2 + [0, .005, 0], q], .0011, .0009))
    a0 = AO[near(np.array([0, 1.146, 0]), AO)]; mid = G[np.argmin(np.linalg.norm(G - np.array([sg * .036, 1.15, -.012]), axis=1))]; V['middle_suprarenal'].append(path([a0, (a0[:3] + mid) / 2 + [0, .003, -.004], mid], .0011, .0009))
# ── Pelve
names = ('lateral_sacral', 'umbilical', 'superior_vesical', 'inferior_vesical', 'middle_rectal', 'inferior_rectal', 'uterine', 'ovarian')
for n in names: V[n] = []
UT = lambda t: np.array([0, .868, -.038]) * (1 - t) + np.array([0, .918, .012]) * t
for s, sg in LR:
    A0 = AD[s][:3]; X = lambda x, y, z: np.array([sg * x, y, z])
    ls = C[f'Lateral sacral veins.{s}'][0][::-1].copy(); ls[:, 0] += sg * .003; ls[:, 3] = .0011; pd = one(f'Posterior division of internal iliac artery.{s}')[-1]
    V['lateral_sacral'].append(path([pd, *ls[2::6]], .0012, .001))
    um = path([A0, X(.041, .906, .004), X(.037, .888, .018), X(.03, .905, .042), X(.018, .945, .062)], .0014, .0011); V['umbilical'].append(um); u = um[near(X(.037, .888, .018), um)]
    V['superior_vesical'] += [path([u, ab('o_bladder', X(.026, .884, .01)), ab('o_bladder', X(.01, .89, .012))], .0011, .0009), path([u, ab('o_bladder', X(.034, .866, .02)), ab('o_bladder', X(.02, .87, .04))], .0011, .0009)]
    V['inferior_vesical'].append(path([A0, X(.041, .885, -.022), ab('o_bladder', X(.036, .85, -.018)), ab('o_bladder', X(.02, .834, -.01))], .0011, .0009))
    V['middle_rectal'].append(path([A0, X(.037, .888, -.042), X(.032, .862, -.05), ab('o_sigmoid', X(.022, .85, -.05))], .0012, .0009))
    pu = one(f'Internal pudendal artery.{s}'); pu = C[f'Internal pudendal artery.{s}'][-1]; q = pu[near(X(.043, .84, -.05), pu)]
    V['inferior_rectal'].append(path([q, (q[:3] + ab('o_sigmoid', X(.015, .814, -.045))) / 2 + [0, -.004, 0], ab('o_sigmoid', X(.015, .814, -.045))], .0011, .0009))
    V['uterine'].append(path([A0, X(.038, .893, -.028), X(.026, .872, -.037), X(.0165, .876, -.032), X(.021, .893, -.014), X(.026, .91, .002), X(.035, .914, -.008)], .0014, .001))
    te = V['testicular'][0 if s == 'l' else 1]; V['ovarian'].append(path([*te[:near(X(.05, .965, .0), te)][::12], X(.052, .945, -.004), X(.044, .916, -.012)], .0011))

# ═══ Veias ═══
W = {}
r = lambda S, k: np.c_[S[:, :3], np.maximum(S[:, 3], k)]
v1 = lambda n: C[n][0]
IVC = np.vstack([v1('Inferior vena cava (abdominal part)'), v1('Inferior vena cava (thoracic part)')[1:]]); W['ivc'] = [IVC]
def drain(S, P, k=0.0011, cap=.03):
    """Liga a ponta mais próxima do vaso em que drena"""
    P = np.vstack(P) if isinstance(P, list) else P; S = r(S, k); T = cKDTree(P[:, :3]); d = [T.query(e[:3]) for e in (S[0], S[-1])]
    if d[1][0] < d[0][0]: S = S[::-1]; d = d[::-1]
    assert d[0][0] < cap, d[0][0]
    return np.vstack([np.r_[P[d[0][1], :3], S[0, 3]], S]) if d[0][0] > 5e-4 else S
def beside(art, P, off, k=.0012, cap=.045): return drain(np.c_[art[:, :3] + np.array(off), np.full(len(art), k)], P, k, cap)
# Porta: o modelo sobe reto e atravessa o lobo caudado. Refeita da confluência ao hilo, com os ramos direito e esquerdo
conf = v1('Hepatic portal vein')[0][:3]; bif = np.array([-.027, 1.172, .043])
PV = path([conf, (-.013, 1.159, .036), bif], .0058); W['portal'] = [PV]
W['portal_right'] = [path([bif, (-.044, 1.175, .036), (-.062, 1.177, .027)], .0042, .003), path([(-.062, 1.177, .027), (-.078, 1.192, .03), (-.086, 1.205, .036)], .0026, .0016), path([(-.062, 1.177, .027), (-.082, 1.166, .012), (-.094, 1.15, .004)], .0026, .0016)]
W['portal_left'] = [path([bif, (-.012, 1.181, .046), (.002, 1.189, .058), (.005, 1.192, .072)], .0036, .0026), path([(.002, 1.189, .058), (.025, 1.21, .06), (.05, 1.216, .062)], .002, .0013), path([(.005, 1.192, .072), (.025, 1.192, .08), (.045, 1.19, .084)], .002, .0013)]
# Hepáticas: nos planos entre os segmentos
def seam(a, b, bands):
    A, B = np.vstack([M[x] for x in a]), np.vstack([M[x] for x in b]); P = A[cKDTree(B).query(A)[0] < .004]; return [P[np.abs(P[:, 1] - y) < .008].mean(0) for y in bands]
top = np.array([-.014, 1.237, .014])
W['hepatic_right'] = [path([top, *seam(['s_5', 's_8'], ['s_6', 's_7'], (1.216, 1.19, 1.163, 1.138))], .0045, .0018)]
tr = np.array([-.012, 1.236, .026]); W['hepatic_middle'] = [path([top, tr, *seam(['s_4'], ['s_5', 's_8'], (1.222, 1.2, 1.175, 1.152))], .0042, .0017)]
W['hepatic_left'] = [path([tr, seam(['s_4'], ['s_2', 's_3'], (1.224,))[0] + [0, .003, -.008], (.026, 1.217, .062), (.055, 1.211, .076)], .0036, .0015)]
W['splenic_v'] = [r(s_, .0011) for s_ in C['Splenic vein']]; W['splenic_v'][0] = np.c_[W['splenic_v'][0][:, :3], np.linspace(.0024, .0044, len(W['splenic_v'][0]))]
# Mesentérica superior: a curva do modelo também contém a ileocólica (primeira alça)
sm = v1('Superior mesenteric vein'); low = int(np.argmin(sm[:, 1])); far = int(np.argmin(sm[:, 0])); SMV = sm[far + 4:]; SMV = np.c_[SMV[:, :3], np.linspace(.0016, .0046, len(SMV))]; W['smv'] = [SMV]
W['ileocolic_v'] = [r(sm[:far + 5], .0015)]
W['imv'] = [r(v1('Inferior mesenteric vein'), .0017)]
for n, m in (('left_gastroomental_v', 'Left gastro-omental vein'), ('sigmoid_v', 'Sigmoid veins')): W[n] = [r(x, .0011) for x in C[m]]
W['right_gastroomental_v'] = [r(v1('Right gastro-omental vein'), .0012)]
# O modelo chama de "cólica média" também a direita, e de "cólica direita" o ramo cólico da ileocólica
MC = C['Middle colic vein']; W['middle_colic_v'] = [drain(MC[1], SMV, .0013, .05), r(MC[2], .0011)]; W['right_colic_v'] = [drain(MC[0], SMV, .0013)]
W['ileocolic_v'] += [drain(C['Right colic vein'][0], np.vstack([W['ileocolic_v'][0], SMV]), .0012)] + [r(x, .0011) for x in C['Right colic vein'][1:]]
LV_ = LC[:, :3] + [-.0028, .001, -.001]
W['left_gastric_v'] = [path([PV[2], (PV[2][:3] + LV_[-9]) / 2 + [.004, 0, -.003], LV_[-9], *LV_[half:-11][::-6], LV_[half]], .0017, .0011)]
W['right_gastric_v'] = [path([PV[len(PV) // 2], (PV[len(PV) // 2][:3] + LV_[2]) / 2 + [-.002, 0, .003], LV_[2], *LV_[8:half:7], LV_[half]], .0013, .0011)]
W['cystic_v'] = [beside(V['cystic'][0], np.vstack(W['portal_right'][:1]), (.003, 0, .001), .0011)]
W['short_gastric_v'] = [beside(x[4:], W['splenic_v'][0], (.001, .003, .002), .0011) for x in V['short_gastric']]
W['pancreatic_v'] = [beside(x[2:], W['splenic_v'][0], (.004, 0, -.001), .0011) for x in (V['dorsal_pancreatic'][0], V['great_pancreatic'][0])]
W['pancreaticoduodenal_v'] = [beside(V['pancreaticoduodenal'][1], SMV, (-.0028, 0, .002), .0011)]
W['jejunal_v'] = [beside(x, SMV, (0, .003, .001), .0012, .08) if i == 0 else np.c_[x[:, :3] + [0, .003, .001], np.full(len(x), .0011)] for i, x in enumerate(V['jejunal'])] + [beside(x, SMV, (0, .003, .001), .0011) for x in V['ileal'][2:]]
W['appendicular_v'] = [beside(V['appendicular'][0], W['ileocolic_v'][0], (.003, 0, .001), .0011)] + [x + [.003, 0, .001, 0] for x in V['appendicular'][1:]]
W['left_colic_v'] = [beside(V['left_colic'][0], W['imv'][0], (0, .003, .001), .0012)] + [np.c_[x[:, :3] + [0, .003, .001], np.full(len(x), .0011)] for x in V['left_colic'][1:]]
W['superior_rectal_v'] = [beside(V['superior_rectal'][0], W['imv'][0], (.003, 0, .001), .0013)]
# Cava
LRV = v1('Left renal vein'); W['left_renal_v'] = [LRV]; W['right_renal_v'] = [drain(v1('Right renal vein'), IVC)]
W['x_intrarenal_v'] = [r(x, .0011) for n in ('left', 'right') for x in C[f'Intrarenal veins of {n} kidney']]
GL, GR = AG[AG[:, 0] > 0], AG[AG[:, 0] < 0]; al, ar = GL[np.argmin(GL[:, 1])], GR[np.argmin(np.linalg.norm(GR - np.array([-.03, 1.155, -.004]), axis=1))]
W['left_suprarenal_v'] = [path([LRV[near(al, LRV)], (LRV[near(al, LRV)][:3] + al) / 2, al, al + [.006, .012, 0]], .0014, .0011)]; W['right_suprarenal_v'] = [path([IVC[near(ar, IVC)], (IVC[near(ar, IVC)][:3] + ar) / 2 + [0, .001, -.002], ar], .0016, .0013)]
W['left_testicular_v'] = [drain(v1('Left testicular vein'), LRV)]; W['right_testicular_v'] = [drain(v1('Right testicular vein'), IVC)]
W['inferior_phrenic_v'] = [beside(x[int(np.argmax(x[:, 1] > 1.236)):], IVC, (0, .001, .003), .0011, .07) for x in (fr, fl)]
W['lumbar_v'] = [drain(x, IVC, .0011, .06) for s, _ in LR for x in C[f'Lumbar veins.{s}']]
for n, m in dict(common_iliac_v='Common iliac vein', external_iliac_v='External iliac vein', internal_iliac_v='Internal iliac vein', superior_gluteal_v='Superior gluteal veins', inferior_gluteal_v='Inferior gluteal veins', lateral_sacral_v='Lateral sacral veins').items(): W[n] = [r(x, .0013) for x in both(m)]
pick = lambda n, s: C[f'{n}.{s}'][0]
for n in ('iliolumbar_v', 'inferior_epigastric_v', 'internal_pudendal_v', 'obturator_v', 'vesical_v', 'middle_rectal_v', 'inferior_rectal_v', 'uterine_v'): W[n] = []
for i, (s, sg) in enumerate(LR):
    II = np.vstack(C[f'Internal iliac vein.{s}']); IP = r(pick('Internal pudendal vein', s), .0012); W['internal_pudendal_v'].append(IP)
    W['lateral_sacral_v'][i] = drain(W['lateral_sacral_v'][i], II)
    W['iliolumbar_v'].append(drain(pick('Iliolumbar vein', s), np.vstack(C[f'Common iliac vein.{s}']), .0012, .06)); W['inferior_epigastric_v'].append(drain(pick('Inferior epigastric vein', s), pick('External iliac vein', s)))
    for n, a, P in (('obturator_v', 'obturator', II), ('vesical_v', 'inferior_vesical', II), ('middle_rectal_v', 'middle_rectal', II), ('uterine_v', 'uterine', II), ('inferior_rectal_v', 'inferior_rectal', IP)): W[n].append(beside(V[a][i][3:], P, (-sg * .001, -.003, -.002), .0012, .05))
W['median_sacral_v'] = [beside(V['median_sacral'][0][6:], C['Common iliac vein.l'][0], (.003, 0, 0), .0012)]

def tube(S, sides=12):
    keep = [0]
    for i in range(1, len(S)):
        if np.linalg.norm(S[i, :3] - S[keep[-1], :3]) > 7e-4: keep.append(i)
    S = S[keep]; P = S[:, :3]; R = np.maximum(S[:, 3], MIN_R)
    if len(P) < 2: return None
    T = np.gradient(P, axis=0)
    for i in np.where(np.linalg.norm(T, axis=1) < 1e-6)[0]: T[i] = P[i] - P[i - 1] if i else P[1] - P[0]
    T /= np.linalg.norm(T, axis=1)[:, None]
    n = np.cross(T[0], [0, 1, 0] if abs(T[0][1]) < .9 else [1, 0, 0]); n /= np.linalg.norm(n); a = np.linspace(0, 2 * np.pi, sides, endpoint=False); vs = []
    # tampas arredondadas
    rows = [(P[0] - T[0] * R[0] * np.sin(x), R[0] * np.cos(x), 0) for x in (1.35, .8)] + [(P[i], R[i], i) for i in range(len(P))] + [(P[-1] + T[-1] * R[-1] * np.sin(x), R[-1] * np.cos(x), len(P) - 1) for x in (.8, 1.35)]
    last = 0
    for p, r, i in rows:
        for k in range(last + 1, i + 1): n = n - T[k] * n.dot(T[k]); n /= np.linalg.norm(n)
        last = i; b = np.cross(T[i], n); vs.append(p + r * (np.cos(a)[:, None] * n + np.sin(a)[:, None] * b))
    N = len(vs); f = []
    for i in range(N - 1):
        for k in range(sides):
            q, w = i * sides + k, i * sides + (k + 1) % sides; f += [[q, w, q + sides], [w, w + sides, q + sides]]
    vs = np.vstack(vs); c0, c1 = len(vs), len(vs) + 1; vs = np.vstack([vs, vs[:sides].mean(0), vs[-sides:].mean(0)])
    for k in range(sides): f += [[c0, (k + 1) % sides, k], [c1, (N - 1) * sides + k, (N - 1) * sides + (k + 1) % sides]]
    return trimesh.Trimesh(vs, f, process=False)
def kidney(name):
    """Rim esquemático próprio, no lugar definido pelas artérias arqueadas"""
    P = np.vstack(C[name])[:, :3]; lo, hi = P.min(0), P.max(0); c = (lo + hi) / 2; sg = np.sign(c[0]); m = trimesh.creation.icosphere(4); v = m.vertices.copy()
    x, y, z = v.T; med = np.clip(-x * sg, 0, 1); x = x + sg * .75 * med ** 2 * np.exp(-(y / .38) ** 2)
    h = (hi - lo) / 2; v = np.c_[x * (h[0] + .009), y * (h[1] + .012), z * .021]; t = np.radians(12) * -sg
    v[:, 0], v[:, 1] = v[:, 0] * np.cos(t) - v[:, 1] * np.sin(t), v[:, 0] * np.sin(t) + v[:, 1] * np.cos(t); m.vertices = v + c; m.invert() if m.volume < 0 else None; return m
def close(m):
    """Tampa a janela que o modelo deixa no estômago, com uma cúpula suave"""
    import networkx as nx
    e = m.edges_sorted; u = trimesh.grouping.group_rows(e, require_count=1); g = nx.Graph(e[u].tolist()); v = [*m.vertices]; f = [*m.faces.tolist()]; mid = m.vertices.mean(0)
    for loop in nx.connected_components(g):
        if len(loop) < 8: continue
        ring = [a for a, _ in nx.find_cycle(g.subgraph(loop))]; R = m.vertices[ring]; c = R.mean(0); out = (c - mid) / np.linalg.norm(c - mid); rad = np.linalg.norm(R - c, axis=1).mean(); prev = ring
        for t in (.75, .5, .25):
            cur = list(range(len(v), len(v) + len(ring))); v += [*(c + (R - c) * t + out * rad * .28 * (1 - t * t))]
            for i in range(len(ring)): k = (i + 1) % len(ring); f += [[prev[i], prev[k], cur[i]], [prev[k], cur[k], cur[i]]]
            prev = cur
        v.append(c + out * rad * .28); f += [[prev[i], prev[(i + 1) % len(ring)], len(v) - 1] for i in range(len(ring))]
        print('  furo fechado:', len(ring), 'pontos')
    m = trimesh.Trimesh(np.array(v), f, process=True); trimesh.repair.fix_normals(m); return m
sc = trimesh.Scene()
for k, S_ in [*V.items(), *((k if k[:2] == 'x_' else 'v_' + k, x) for k, x in W.items())]:
    ms = [t for t in map(tube, S_) if t is not None]; me = trimesh.util.concatenate(ms); me.vertex_normals
    sc.add_geometry(me, node_name=k if k[1] == '_' and k[0] in 'xv' else 'a_' + k, geom_name='g_' + k)
    print(k, len(ms), end="; ")
sc.add_geometry(trimesh.util.concatenate([kidney('Intrarenal arteries of left kidney'), kidney('Intrarenal arteries of right kidney')]), node_name='o_kidneys', geom_name='g_kidneys')
# Útero e ovários esquemáticos (o modelo é masculino): só aparecem nas perguntas deles
ut = trimesh.creation.icosphere(4); q = ut.vertices.copy(); ax = UT(1) - UT(0); L_ = np.linalg.norm(ax); ax /= L_; up = np.cross([1., 0, 0], ax)
t_ = (q[:, 1] + 1) / 2; w_ = .011 + .013 * np.clip((t_ - .35) / .4, 0, 1); ut.vertices = UT(0) + np.outer(t_ * L_, ax) + np.outer(q[:, 0] * w_, [1, 0, 0]) + np.outer(q[:, 2] * w_ * .75, up)
sc.add_geometry(ut, node_name='o_uterus', geom_name='g_uterus')
ov = []
for sg in (1, -1): e_ = trimesh.creation.icosphere(3); e_.vertices = e_.vertices * [.009, .014, .008] + [sg * .044, .914, -.012]; ov.append(e_)
sc.add_geometry(trimesh.util.concatenate(ov), node_name='o_ovaries', geom_name='g_ovaries')
for k, m in D['meshes'].items():
    if k[:2] == 's_': continue
    if k == 'o_sigmoid':  # o reto vem junto com o sigmoide
        me = trimesh.Trimesh(m['v'], m['f'], process=True); f_ = me.triangles_center[:, 1] < .885
        for n_, q_ in (('o_rectum', f_), ('o_sigmoid', ~f_)): z_ = me.submesh([np.where(q_)[0]], append=True); z_.vertex_normals; sc.add_geometry(z_, node_name=n_, geom_name='g_' + n_)
        continue
    me = trimesh.Trimesh(m['v'], m['f'], process=True)
    if k == 'o_stomach': me = close(me)
    me.vertex_normals; sc.add_geometry(me, node_name=k, geom_name='g_' + k)
open(sys.argv[2], 'wb').write(trimesh.exchange.gltf.export_glb(sc, include_normals=True))
