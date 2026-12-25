# Extrai do Z-Anatomy (CC BY-SA 4.0) as malhas do ombro direito, em milímetros, centradas na cabeça do úmero
#   python 1_extrair.py <Startup.blend> <saida.npz>
import bpy, sys, re, numpy as np
bpy.ops.wm.open_mainfile(filepath=sys.argv[1], load_ui=False, use_scripts=False)
dg = bpy.context.evaluated_depsgraph_get()
S = {
 'humerus': ['Humerus.r'], 'scapula': ['Scapula.r'], 'clavicle': ['Clavicle.r'], 'ribs': ['First rib.r', 'Second rib.r', 'Third rib.r', 'Fourth rib.r', 'Fifth rib.r', 'Sixth rib.r'],
 'deltoid': ['Clavicular part of deltoid muscle.r', 'Acromial part of deltoid muscle.r', 'Scapular spinal part of deltoid muscle.r'],
 'supraspinatus': ['Supraspinatus muscle.r'], 'infraspinatus': ['Infraspinatus muscle.r'], 'subscapularis': ['Subscapularis muscle.r'], 'teres_minor': ['Teres minor muscle.r'], 'teres_major': ['Teres major muscle.r'],
 'biceps_long': ['Long head of biceps brachii.r'], 'biceps_short': ['Short head of biceps brachii.r'], 'coracobrachialis': ['Coracobrachialis muscle.r'],
 'pectoralis_major': ['Clavicular head of pectoralis major muscle.r', 'Sternocostal head of pectoralis major muscle.r'], 'pectoralis_minor': ['Pectoralis minor muscle.r'],
 'trapezius': ['Descending part of trapezius muscle.r', 'Transverse part of trapezius muscle.r', 'Ascending part of trapezius muscle.r'], 'latissimus': ['Latissimus dorsi muscle.r'], 'serratus': ['Serratus anterior muscle.r'],
 'triceps': ['Long head of triceps brachii.r', 'Lateral head of triceps brachii.r', 'Medial head of triceps brachii.r'], 'brachialis': ['Brachialis muscle.r'], 'subclavius': ['Subclavius muscle.r'],
 'bursa': ['Subacromial bursa.r', 'Subdeltoid bursa.r'], 'ca_ligament': ['Coraco-acromial ligament.r'], 'ch_ligament': ['Coracohumeral ligament.r'], 'ac_capsule': ['Articular capsule of acromioclavicular joint.r', 'Acromioclavicular ligament.r'],
 'ac_disc': ['Articular disc of acromioclavicular joint.r'], 'capsule': ['Articular capsule of glenohumeral joint.r'], 'labrum': ['Glenoid labrum.r'], 'sheath': ['Intertubercular tendon sheath.r'],
 'cc_ligament': ['Conoid ligament.r', 'Trapezoid ligament.r'],
 'ins_supraspinatus': ['Supraspinatus muscle.er'], 'ins_infraspinatus': ['Infraspinatus muscle.er'], 'ins_subscapularis': ['Subscapularis muscle.er'], 'ins_teres_minor': ['Teres minor muscle.er'],
 'axillary_artery': ['Axillary artery.r', 'Brachial artery.r'], 'cephalic_vein': ['Cephalic vein.r'], 'axillary_nerve': ['Axillary nerve.r'],
}
H = bpy.data.objects['Humerus.r']; P = np.array([(H.matrix_world @ v.co)[:] for v in H.data.vertices]) * 1000
top = P[:, 2].max(); head = P[P[:, 2] > top - 40]; med = head[head[:, 0] > np.median(head[:, 0])]
c = np.array([(head[:, 0].min() + head[:, 0].max()) / 2, (head[:, 1].min() + head[:, 1].max()) / 2, top - 23]); print('centro', c)
out = {'centro': c}
for k, names in S.items():
    V, F, b = [], [], 0
    for n in names:
        o = bpy.data.objects.get(n)
        if not o: print('FALTA', n); continue
        if o.type == 'CURVE': o.data.bevel_resolution = 3
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.calc_loop_triangles()
        q = np.array([(o.matrix_world @ v.co)[:] for v in me.vertices]) * 1000 - c
        # x = esquerda do paciente, y = cima, z = frente
        V.append(np.c_[q[:, 0], q[:, 2], -q[:, 1]]); F.append(np.array([t.vertices[:] for t in me.loop_triangles], int).reshape(-1, 3) + b); b += len(q)
    if V: V, F = np.vstack(V), np.vstack(F); out[k + '_v'], out[k + '_f'] = V.astype('f4'), F.astype('i4'); print(f'{k:18s} {len(V):6d} {np.round(V.min(0)).astype(int)} {np.round(V.max(0)).astype(int)}')
np.savez_compressed(sys.argv[2], **out)
