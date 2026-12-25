# Extrai curvas das artérias e malhas de contexto do Z-Anatomy (CC BY-SA 4.0).
#   python 1_extrair.py <Startup.blend> <saida.json>      (precisa do pacote bpy)
# Os rins do Z-Anatomy NÃO são usados: derivam de um modelo CC BY-NC. Ver 2_montar.py
import bpy, json, re, sys
from mathutils.geometry import interpolate_bezier
bpy.ops.wm.open_mainfile(filepath=sys.argv[1], load_ui=False, use_scripts=False)
dg = bpy.context.evaluated_depsgraph_get()
G = lambda v: [round(v.x, 6), round(v.z, 6), round(-v.y, 6)]  # Blender -> glTF: +X esquerda do paciente, +Y cima, +Z frente
curves = {}
for o in bpy.data.objects:
    if o.type != 'CURVE' or not re.search(r'arter|aorta|coeliac trunk|division of internal|vein|vena cava', o.name, re.I): continue
    S = []
    for s in o.data.splines:
        pts = []
        if s.type == 'BEZIER':
            b = s.bezier_points
            for i in range(len(b) - 1):
                seg = interpolate_bezier(b[i].co, b[i].handle_right, b[i + 1].handle_left, b[i + 1].co, 7)
                for k, c in enumerate(seg[:-1]): pts.append(G(o.matrix_world @ c) + [b[i].radius + (b[i + 1].radius - b[i].radius) * k / 6])
            if len(b): pts.append(G(o.matrix_world @ b[-1].co) + [b[-1].radius])
        else:
            pts = [G(o.matrix_world @ p.co.to_3d()) + [p.radius] for p in s.points]
        # raio em metros = raio do ponto x bevel_depth
        S.append([[*p[:3], round(p[3] * o.data.bevel_depth, 6)] for p in pts])
    curves[o.name] = S
MESH = {
    'o_liver': ['Liver'], 'o_stomach': ['Stomach'], 'o_duodenum': ['Duodenum'], 'o_pancreas': ['Pancreas'], 'o_spleen': ['Spleen'], 'o_gallbladder': ['Gallbladder'],
    'o_ascending': ['Ascending colon'], 'o_transverse': ['Transverse colon'], 'o_descending': ['Descending colon'], 'o_sigmoid': ['Sigmoid colon'], 'o_testes': ['Testis.l', 'Testis.r'],
    # só para traçar vasos nos planos entre segmentos; não vão para o GLB
    's_1': ['Posterior segment of liver (I)'], 's_2': ['Left posterior lateral segment of liver (II)'], 's_3': ['Left anterior lateral segment of liver (III)'], 's_4': ['Left medial segment of liver (IV)'],
    's_5': ['Anterior medial segment of liver (V)'], 's_6': ['Anterior lateral segment of liver (VI)'], 's_7': ['Posterior lateral segment of liver (VII)'], 's_8': ['Posterior medial segment of liver (VIII)'], 'o_appendix': ['Vermiform appendix'],
    'o_adrenals': ['Suprarenal gland.l', 'Suprarenal gland.r'], 'o_bladder': ['Urinary bladder'], 'o_prostate': ['Prostate', 'Seminal gland.l', 'Seminal gland.r'], 'o_jejunum': ['Jejunum'],
    'b_spine': ['Vertebra T11', 'Vertebra T12'] + [f'Vertebra L{i}' for i in range(1, 6)], 'b_sacrum': ['Sacrum', 'Coccyx'], 'b_hips': ['Hip bone.l', 'Hip bone.r'],
}
meshes = {}
for k, names in MESH.items():
    V, F = [], []
    for n in names:
        o = bpy.data.objects.get(n)
        if not o: print('FALTA', n); continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.calc_loop_triangles(); base = len(V)
        V += [G(o.matrix_world @ v.co) for v in me.vertices]; F += [[base + i for i in t.vertices] for t in me.loop_triangles]
    meshes[k] = {'v': V, 'f': F}; print(k, len(V), len(F))
json.dump({'curves': curves, 'meshes': meshes}, open(sys.argv[2], 'w'))
print(len(curves), 'curvas')
