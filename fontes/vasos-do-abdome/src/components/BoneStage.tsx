import {useGLTF} from '@react-three/drei';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import React, {Component, Suspense, useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {ModelRef} from '../data/vasos';
import {getUi} from '../lib/i18n';

// Um arquivo só: a_* artérias que são pergunta, x_* outras artérias, o_* órgãos, b_* ossos
const FILE = `${import.meta.env.BASE_URL}models/abdome.glb`;
const ORGAN: Record<string, string> = {
  o_liver: '#9C5A48', o_stomach: '#C99A7C', o_spleen: '#8E5A86', o_pancreas: '#D2B36A', o_duodenum: '#B9A27A', o_gallbladder: '#6E9A5E', o_appendix: '#D9B39A', o_kidneys: '#A8604F', o_adrenals: '#D9B25A',
  o_jejunum: '#C49A8A', o_bladder: '#C9B27A', o_prostate: '#B58A6A', o_uterus: '#C98A94', o_ovaries: '#E0C0A0', o_testes: '#D9B8A0',
};
const COLON = ['o_ascending', 'o_transverse', 'o_descending', 'o_sigmoid', 'o_rectum'];
const node = (id: string) => (/^[boxv]_/.test(id) ? id : id === 'arcuate' || id === 'femoral' ? `x_${id}` : `a_${id}`);

export type Slot = 'prev' | 'cur' | 'next' | 'gone';
const SIDE_SCALE = 0.5;
type View = {yaw: number; pitch: number; held: boolean; shown: number};

// Desliza entre os lugares e balança em torno da vista de frente (ou de costas), sem dar a volta, para manter D e E
const Mover: React.FC<{slot: Slot; bad: number; back: boolean; view: React.RefObject<View>; children: React.ReactNode}> = ({slot, bad, back, view, children}) => {
  const g = useRef<THREE.Group>(null!);
  const vw = useThree((st) => st.viewport.width);
  const side = Math.min(4.3, vw * 0.36);
  const started = useRef(false);
  const clock = useRef(0);
  useFrame((st, dt) => {
    const tx = slot === 'prev' ? -side : slot === 'next' ? side : slot === 'gone' ? -side - 6 : 0;
    const ts = slot === 'cur' ? 1 : SIDE_SCALE;
    if (!started.current) {
      started.current = true;
      g.current.position.x = slot === 'cur' ? 7 : tx + 6;
      g.current.scale.setScalar(ts * 0.6);
    }
    const k = 1 - Math.exp(-dt * 7);
    const x = g.current.position.x + (tx - g.current.position.x) * k;
    g.current.scale.setScalar(g.current.scale.x + (ts - g.current.scale.x) * k);
    const v = view.current;
    const mine = slot === 'cur';
    if (!(mine && v.held)) clock.current += dt;
    const yaw = (back ? Math.PI : 0) + Math.sin(clock.current * 0.6) * 0.5 + (mine ? v.yaw : 0);
    g.current.rotation.set(mine ? v.pitch : 0, yaw, 0);
    if (mine) v.shown = yaw;
    const t = st.clock.elapsedTime;
    const shake = bad > 0 ? Math.sin(t * 60) * 0.024 * bad : 0;
    g.current.position.set(x + shake, 0, mine ? 0 : -0.6);
  });
  return <group ref={g}>{children}</group>;
};

const mat = (color: string, opacity: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.6, transparent: true, opacity, depthWrite: false, ...extra});

type Est = 'hl' | 'near' | 'far' | 'bone' | 'root' | 'done' | 'focus' | 'organ';
const ON: Record<Est, number> = {hl: 1, near: 0.42, far: 0.09, bone: 0.13, root: 0.8, done: 0.9, focus: 1, organ: 0.2};
const OFF: Record<Est, number> = {hl: 0.35, near: 0.1, far: 0.02, bone: 0.05, root: 0.2, done: 0.2, focus: 0.3, organ: 0.04};

const Model: React.FC<{model: ModelRef; bad: boolean; dim: boolean}> = ({model, bad, dim}) => {
  const {scene} = useGLTF(FILE, false, true);
  const vein = [...model.hl, ...(model.root ?? []), ...(model.done ?? [])].some((x) => x.startsWith('v_'));
  const m = useMemo(
    () => ({
      hl: mat('#FF3B30', 1, {roughness: 0.42, depthWrite: true}),
      near: mat(vein ? '#8FB3DC' : '#D98A80', ON.near),
      far: mat(vein ? '#7F95B5' : '#BB7777', ON.far),
      bone: mat('#D9D2C4', ON.bone),
      root: mat('#F1ECE3', ON.root),
      done: mat('#F0B13E', ON.done, {emissive: '#8A5A00', emissiveIntensity: 0.35, depthWrite: true}),
      focus: mat('#FFFFFF', 1, {emissive: '#FFFFFF', emissiveIntensity: 0.6, depthWrite: true}),
    }),
    [vein],
  );
  // Malhas montadas uma vez; a cada pergunta só trocam material e visibilidade
  const {holder, meshes, organs} = useMemo(() => {
    scene.updateMatrixWorld(true);
    const holder = new THREE.Group();
    const meshes = new Map<string, THREE.Mesh>();
    const organs = new Map<string, THREE.MeshStandardMaterial>();
    scene.traverse((o) => {
      const src = o as THREE.Mesh;
      if (!src.isMesh) return;
      const n = /^[aboxv]_/.test(o.name) ? o.name : (o.parent?.name ?? '');
      const c = new THREE.Mesh(src.geometry);
      c.applyMatrix4(src.matrixWorld);
      if (n[0] === 'o') organs.set(n, mat(ORGAN[n] ?? '#B08A7A', ON.organ));
      meshes.set(n, c);
      holder.add(c);
    });
    return {holder, meshes, organs};
  }, [scene]);
  const goal = useRef({k: 1, c: new THREE.Vector3(), set: false});
  useMemo(() => {
    const set = (x?: string[]) => new Set((x ?? []).map(node));
    const [hl, near, root, done] = [set(model.hl), set(model.near), set(model.root), set(model.done)];
    const show = new Set(model.organs.flatMap((o) => (o === 'o_colon' ? COLON : [o])));
    const focus = model.focus ? node(model.focus) : '';
    const box = new THREE.Box3();
    meshes.forEach((c, n) => {
      const isVein = n[0] === 'v' || n === 'x_intrarenal_v';
      c.visible = n[0] === 'b' || (n[0] === 'o' ? show.has(n) : isVein === vein);
      const e: Est = n === focus ? 'focus' : hl.has(n) ? 'hl' : done.has(n) ? 'done' : root.has(n) ? 'root' : near.has(n) ? 'near' : n[0] === 'b' ? 'bone' : 'far';
      c.material = n[0] === 'o' ? organs.get(n)! : m[e as keyof typeof m];
      c.renderOrder = {focus: 6, hl: 5, done: 4, root: 3, near: 3, far: 1, bone: 0, organ: 1}[n[0] === 'o' ? 'organ' : e];
      // As testiculares descem até o escroto: no meio de outros vasos, não devem afastar a câmera
      const long = n.includes('testicular') && hl.size + done.size > 2;
      if (!long && (e === 'hl' || e === 'focus' || (model.root && (e === 'root' || e === 'done')))) box.union(new THREE.Box3().setFromBufferAttribute(c.geometry.attributes.position as THREE.BufferAttribute).applyMatrix4(c.matrix));
      // Caminho do órgão: enquadra também o órgão
      if (model.root && n[0] === 'o' && show.has(n) && model.organs[0] === n) box.union(new THREE.Box3().setFromBufferAttribute(c.geometry.attributes.position as THREE.BufferAttribute).applyMatrix4(c.matrix));
    });
    const s = box.getSize(new THREE.Vector3());
    // Sem chegar perto demais: sempre dá para ver de onde a artéria sai
    goal.current.k = 3.1 / Math.max(s.x * 1.25, s.y * 1.25, s.z, 0.17);
    box.getCenter(goal.current.c);
  }, [model, meshes, organs, m, vein]);
  // Erro: pisca em branco (vermelho e azul já são as cores dos vasos)
  m.hl.color.set(bad ? '#FFFFFF' : vein ? '#3D8BFF' : '#FF3B30');
  m.hl.emissive.set(bad ? '#FFFFFF' : vein ? '#1F63E0' : '#FF2A1F');
  m.hl.emissiveIntensity = 0.45;
  useFrame((_, dt) => {
    const g = goal.current;
    const q = g.set ? 1 - Math.exp(-dt * 4) : 1;
    g.set = true;
    const k = holder.scale.x + (g.k - holder.scale.x) * q;
    holder.scale.setScalar(k);
    holder.userData.c = (holder.userData.c ?? g.c.clone()).lerp(g.c, q);
    holder.position.copy(holder.userData.c).multiplyScalar(-k);
    const a = 1 - Math.exp(-dt * 6);
    const table = dim ? OFF : ON;
    (Object.keys(m) as (keyof typeof m)[]).forEach((e) => (m[e].opacity += (table[e] - m[e].opacity) * a));
    organs.forEach((x) => (x.opacity += (table.organ - x.opacity) * a));
  });
  return <primitive object={holder} />;
};

class Boundary extends Component<{children: React.ReactNode; resetKey: string}, {err: boolean}> {
  state = {err: false};
  static getDerivedStateFromError() {
    return {err: true};
  }
  componentDidUpdate(p: {resetKey: string}) {
    if (p.resetKey !== this.props.resetKey && this.state.err) this.setState({err: false});
  }
  render() {
    return this.state.err ? null : this.props.children;
  }
}

// 맞혔을 때 터지는 빛 조각
const Burst: React.FC<{at: number}> = ({at}) => {
  const pts = useRef<THREE.Points>(null!);
  const N = 160;
  const {geo, vel} = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const vel = Array.from({length: N}, () => new THREE.Vector3().randomDirection().multiplyScalar(2 + Math.random() * 4));
    return {geo, vel};
  }, []);
  const start = useRef<number | null>(null);
  useFrame((st) => {
    if (start.current === null) start.current = st.clock.elapsedTime;
    const t = st.clock.elapsedTime - start.current;
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < N; i++) p.setXYZ(i, vel[i].x * t, vel[i].y * t - 2 * t * t, vel[i].z * t);
    p.needsUpdate = true;
    (pts.current.material as THREE.PointsMaterial).opacity = Math.max(0, 1 - t / 0.9);
  });
  return (
    <points ref={pts} geometry={geo} key={at}>
      <pointsMaterial color="#FFFFFF" size={0.06} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  );
};

export type StageItem = {key: string; model: ModelRef; slot: Slot};

// 폰: 무대 높이·폭에 맞춰 카메라 거리 조절 (뼈는 최대 3 단위 크기로 맞춰져 있음)
const CameraFit: React.FC = () => {
  const {camera, size} = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    if (size.width >= 700) {
      cam.position.set(0, 0.4, 7);
    } else {
      const S = 3.4; // 화면에 담을 크기
      const t = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
      const aspect = size.width / size.height;
      const z = Math.max(S / t, (S * 1.1) / (t * aspect));
      cam.position.set(0, 0.1, Math.min(z, 9));
    }
    cam.updateProjectionMatrix();
  }, [camera, size]);
  return null;
};


// Escreve os lados do paciente conforme o ângulo atual
const Sides: React.FC<{view: React.RefObject<View>; box: React.RefObject<HTMLDivElement | null>; drawn: boolean}> = ({view, box, drawn}) => {
  useFrame(() => {
    const el = box.current;
    if (!el) return;
    const c = Math.cos(view.current.shown);
    const pt = getUi() === 'pt';
    const [R, L] = pt ? ['D', 'E'] : ['R', 'L'];
    const front = c > 0.35;
    const back = c < -0.35;
    const text = [front ? R : back ? L : '', front ? L : back ? R : '', front ? (pt ? 'vista anterior' : 'anterior view') : back ? (pt ? 'vista posterior' : 'posterior view') : pt ? 'vista lateral' : 'lateral view'];
    if (drawn) text[2] += pt ? ' · trajeto esquemático' : ' · schematic path';
    ['.l', '.r', '.view'].forEach((q, i) => {
      const e = el.querySelector(q)!;
      if (e.textContent !== text[i]) e.textContent = text[i];
    });
  });
  return null;
};

export const BoneStage: React.FC<{items: StageItem[]; bad: boolean; bursts: number[]}> = ({items, bad, bursts}) => {
  const view = useRef<View>({yaw: 0, pitch: 0, held: false, shown: 0});
  const box = useRef<HTMLDivElement>(null);
  const cur = items.find((i) => i.slot === 'cur')?.key;
  useEffect(() => {
    Object.assign(view.current, {yaw: 0, pitch: 0, held: false});
  }, [cur]);
  return (
    <div
      className="stage3d"
      ref={box}
      onPointerDown={(e) => {
        view.current.held = true;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const v = view.current;
        if (!v.held) return;
        v.yaw += e.movementX * 0.01;
        v.pitch = Math.max(-1.1, Math.min(1.1, v.pitch + e.movementY * 0.008));
      }}
      onPointerUp={() => (view.current.held = false)}
      onPointerCancel={() => (view.current.held = false)}
    >
      <Canvas camera={{position: [0, 0.4, 7], fov: 38}} dpr={[1, 2]} gl={{antialias: true}}>
        <CameraFit />
        <color attach="background" args={['#0D0D0D']} />
        <fog attach="fog" args={['#0D0D0D', 9, 18]} />
        <hemisphereLight args={['#FFFFFF', '#1A1A1A', 0.7]} />
        <directionalLight position={[3, 6, 5]} intensity={2.2} color="#FFFFFF" />
        <directionalLight position={[-5, 1, 2]} intensity={0.6} color="#FFFFFF" />
        <directionalLight position={[0, 3, -6]} intensity={1.4} color="#FFFFFF" />
        <Sides view={view} box={box} drawn={!!items.find((i) => i.slot === 'cur')?.model.drawn} />
        {items.map((it) => (
          <Mover key={it.key} slot={it.slot} back={!!it.model.back} view={view} bad={bad && it.slot === 'cur' ? 1 : 0}>
            <Boundary resetKey={it.key}>
              <Suspense fallback={null}>
                <Model model={it.model} bad={bad && it.slot === 'cur'} dim={it.slot !== 'cur'} />
              </Suspense>
            </Boundary>
          </Mover>
        ))}
        {bursts.map((b) => (
          <Burst key={b} at={b} />
        ))}
      </Canvas>
      <span className="side l" />
      <span className="side r" />
      <span className="view" />
    </div>
  );
};

export const preloadModel = () => useGLTF.preload(FILE, false, true);
