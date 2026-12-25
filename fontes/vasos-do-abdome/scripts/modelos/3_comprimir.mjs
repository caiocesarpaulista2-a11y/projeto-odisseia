// node 3_comprimir.mjs <bruto.glb> <../../public/models/abdome.glb>
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld, simplifyPrimitive, meshopt, prune, dedup} from '@gltf-transform/functions';
import {MeshoptEncoder, MeshoptSimplifier} from 'meshoptimizer';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder': MeshoptEncoder});
const CAP = {b_spine: 14000, b_sacrum: 5000, b_hips: 7000, o_ascending: 3000, o_transverse: 3000, o_descending: 4000, o_jejunum: 7000, o_liver: 7000, o_stomach: 5000};
const doc = await io.read(process.argv[2]);
await doc.transform(weld());
let n = 0;
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  const cap = CAP[node.getName()] ?? 1e9;
  for (const p of mesh.listPrimitives()) { const t = p.getIndices().getCount() / 3; if (t > cap) simplifyPrimitive(p, {simplifier: MeshoptSimplifier, ratio: cap / t, error: 0.01}); n += p.getIndices().getCount() / 3; }
}
await doc.transform(dedup(), prune(), meshopt({encoder: MeshoptEncoder, level: 'medium', quantizationVolume: 'scene', quantizePosition: 15, quantizeNormal: 10}));
await io.write(process.argv[3], doc);
console.log(n, 'triângulos', doc.getRoot().listNodes().map((x) => x.getName()).filter(Boolean).length, 'nós');
