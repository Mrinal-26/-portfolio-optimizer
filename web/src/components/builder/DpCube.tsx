import { useEffect, useRef, useState } from 'react';
import {
  AmbientLight, BoxGeometry, BufferGeometry, Color, DirectionalLight, InstancedMesh, Line, LineBasicMaterial, LineSegments,
  Matrix4, MeshLambertMaterial, PerspectiveCamera, Raycaster, Scene, SphereGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import type { Material } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { KnapsackTrace } from '../../engine/algorithms/knapsackTrace';
import { ticker } from '../../lib/format';

/**
 * The whole knapsack table dp[i][w][r] as a voxel cube: assets i go up, budget w goes right,
 * risk r goes back. The 2D heatmap shows only the r = R layer; here every risk level is visible,
 * so the backtracking path can be seen stepping down in r as each taken asset uses risk.
 *
 * Loaded lazily (three.js is its own chunk). Renders on demand only: no animation loop.
 * Instances are sorted in fill order, so following the step player only changes `mesh.count`.
 */

const MAX_W = 40; // budget columns drawn (grouped above this)
const MAX_R = 16; // risk columns drawn (grouped above this)
const SPAN = { x: 12, y: 7, z: 6 }; // world-space size of the cube

interface Props {
  trace: KnapsackTrace;
  /** Cells filled so far by the step player, in (i, w) order; row 0 is always filled. */
  filled: number;
  /** Backtracking steps shown so far. */
  pathShown: number;
}

interface Voxel { i: number; w: number; r: number; v: number; key: number }

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export default function DpCube({ trace, filled, pathShown }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<{ setProgress: (filled: number, pathShown: number) => void } | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);
  // Checked once, before the effect runs, so the fallback renders without an extra pass.
  const [failed] = useState(() => {
    try {
      return !document.createElement('canvas').getContext('webgl2');
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host || failed) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return; // context lost between the check and here: the canvas stays empty, the 2D view still works
    }
    const n = trace.items.length;
    const { B, R, dp } = trace;
    const RR = R + 1;
    const layer = (B + 1) * RR;
    const gw = Math.ceil((B + 1) / MAX_W);
    const gr = Math.ceil(RR / MAX_R);
    const cols = Math.ceil((B + 1) / gw);
    const deps = Math.ceil(RR / gr);
    const sx = SPAN.x / cols;
    const sy = SPAN.y / (n + 1);
    const sz = SPAN.z / deps;
    const pos = (i: number, c: number, z: number) =>
      new Vector3((c + 0.5) * sx - SPAN.x / 2, (i + 0.5) * sy - SPAN.y / 2, (z + 0.5) * sz - SPAN.z / 2);

    // One voxel per (i, budget group, risk group), valued at the group's largest cell (dp grows in w and r).
    // Zero cells are left out so the shape shows where profit becomes possible.
    const sliceZ = Math.floor(R / gr);
    const slice: Voxel[] = [];
    const rest: Voxel[] = [];
    for (let i = 0; i <= n; i++) {
      for (let c = 0; c < cols; c++) {
        const w = Math.min(B, c * gw + gw - 1);
        for (let z = 0; z < deps; z++) {
          const r = Math.min(R, z * gr + gr - 1);
          const v = dp[i * layer + w * RR + r];
          if (v <= 0) continue;
          const key = i === 0 ? -1 : (i - 1) * (B + 1) + w; // filled once key < filled
          (z === sliceZ ? slice : rest).push({ i, w: c, r: z, v, key });
        }
      }
    }
    slice.sort((a, b) => a.key - b.key);
    rest.sort((a, b) => a.key - b.key);

    const scene = new Scene();
    const camera = new PerspectiveCamera(32, 1, 0.1, 200);
    camera.position.set(13, 10, 17);
    scene.add(new AmbientLight(0xffffff, 1.6));
    const sun = new DirectionalLight(0xffffff, 1.4);
    sun.position.set(6, 12, 9);
    scene.add(sun);

    const box = new BoxGeometry(sx * 0.82, sy * 0.78, sz * 0.82);
    const sliceMat = new MeshLambertMaterial();
    const restMat = new MeshLambertMaterial({ transparent: true, opacity: 0.22, depthWrite: false });
    const makeMesh = (list: Voxel[], mat: Material) => {
      const mesh = new InstancedMesh(box, mat, Math.max(1, list.length));
      const m = new Matrix4();
      list.forEach((vx, k) => mesh.setMatrixAt(k, m.makeTranslation(pos(vx.i, vx.w, vx.r))));
      // Bounds over every instance (raycasting and culling use them), then start empty.
      mesh.count = list.length;
      mesh.computeBoundingSphere();
      mesh.count = 0;
      scene.add(mesh);
      return mesh;
    };
    const sliceMesh = makeMesh(slice, sliceMat);
    const restMesh = makeMesh(rest, restMat);

    // Backtracking path: spheres (green = take, red = skip) joined by a line.
    const path = trace.path;
    const pathPts = path.map(p => pos(p.i, Math.floor(p.w / gw), Math.floor(p.r / gr)));
    // Drawn on top of the voxels (no depth test): the path runs through the inside of the table.
    const ball = new SphereGeometry(Math.max(0.16, Math.min(sx, sy, sz) * 0.62), 16, 12);
    const ballMat = new MeshLambertMaterial({ depthTest: false });
    const balls = new InstancedMesh(ball, ballMat, Math.max(1, path.length));
    pathPts.forEach((p, k) => balls.setMatrixAt(k, new Matrix4().makeTranslation(p)));
    balls.count = path.length;
    balls.computeBoundingSphere();
    balls.count = 0;
    balls.renderOrder = 2;
    scene.add(balls);
    const lineGeo = new BufferGeometry().setFromPoints(pathPts);
    lineGeo.setDrawRange(0, 0);
    const lineMat = new LineBasicMaterial({ depthTest: false });
    const line = new Line(lineGeo, lineMat);
    line.renderOrder = 1;
    scene.add(line);

    // Three cube edges from the origin corner: budget (x), assets (y), risk (z).
    const o = new Vector3(-SPAN.x / 2, -SPAN.y / 2, -SPAN.z / 2);
    const axisGeo = new BufferGeometry().setFromPoints([
      o, o.clone().setX(SPAN.x / 2), o, o.clone().setY(SPAN.y / 2), o, o.clone().setZ(SPAN.z / 2),
    ]);
    const axisMat = new LineBasicMaterial();
    scene.add(new LineSegments(axisGeo, axisMat));

    // Colours come from the theme tokens and are re-read when the theme changes.
    const paint = () => {
      const card = new Color(css('--card-bg') || '#ffffff');
      const brand = new Color(css('--brand') || '#4F46E5');
      const high = new Color(css('--brand-hover') || '#4338CA');
      const low = card.clone().lerp(brand, 0.2);
      const tint = (list: Voxel[], mesh: InstancedMesh) => {
        const c = new Color();
        list.forEach((vx, k) => {
          const t = trace.maxAll > 0 ? vx.v / trace.maxAll : 0;
          // Sequential ramp: faint brand tint → brand → deeper (light) / brighter (dark) brand.
          if (t < 0.5) c.copy(low).lerp(brand, t * 2);
          else c.copy(brand).lerp(high, (t - 0.5) * 2);
          mesh.setColorAt(k, c);
        });
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      };
      tint(slice, sliceMesh);
      tint(rest, restMesh);
      const ok = new Color(css('--success') || '#10B981');
      const no = new Color(css('--danger') || '#F43F5E');
      path.forEach((p, k) => balls.setColorAt(k, p.take ? ok : no));
      if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
      lineMat.color.set(css('--ink') || '#0F172A');
      axisMat.color.set(css('--ink-3') || '#5B6578');
    };
    paint();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false; // keep the page wheel-scrollable over the canvas
    controls.target.set(0, 0, 0);
    // Vertical swipes still scroll the page on touch; horizontal drags rotate.
    renderer.domElement.style.touchAction = 'pan-y';

    const render = () => renderer.render(scene, camera);
    controls.addEventListener('change', render);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    host.appendChild(renderer.domElement);
    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      render();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    const firstUnfilled = (list: Voxel[], f: number) => {
      let lo = 0, hi = list.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (list[mid].key < f) lo = mid + 1; else hi = mid; }
      return lo;
    };
    apiRef.current = {
      setProgress: (f, p) => {
        sliceMesh.count = firstUnfilled(slice, f);
        restMesh.count = firstUnfilled(rest, f);
        balls.count = Math.min(p, path.length);
        lineGeo.setDrawRange(0, Math.min(p, path.length));
        render();
      },
    };

    // Hover: read the voxel under the pointer.
    const ray = new Raycaster();
    const ndc = new Vector2();
    const onMove = (e: PointerEvent) => {
      if (e.buttons) { setTip(null); return; }
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects([sliceMesh, restMesh], false)[0];
      if (!hit || hit.instanceId == null) { setTip(null); return; }
      const vx = (hit.object === sliceMesh ? slice : rest)[hit.instanceId];
      const w = Math.min(B, vx.w * gw + gw - 1);
      const r = Math.min(R, vx.r * gr + gr - 1);
      const who = vx.i === 0 ? 'no assets' : `first ${vx.i} asset${vx.i > 1 ? 's' : ''} (to ${ticker(trace.items[vx.i - 1].name)})`;
      // Keep the tooltip inside the canvas on narrow screens.
      setTip({ x: Math.max(0, Math.min(e.clientX - rect.left, rect.width - 300)), y: Math.max(56, e.clientY - rect.top), text: `dp[${vx.i}][${w}][${r}] = $${vx.v.toFixed(2)}M · ${who}, cost ≤ ${w}, risk ≤ ${r}` });
    };
    const onLeave = () => setTip(null);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerleave', onLeave);

    const themeObs = new MutationObserver(() => { paint(); render(); });
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      apiRef.current = null;
      themeObs.disconnect();
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerleave', onLeave);
      controls.removeEventListener('change', render);
      controls.dispose();
      for (const g of [box, ball, lineGeo, axisGeo]) g.dispose();
      for (const m of [sliceMat, restMat, ballMat, lineMat, axisMat]) m.dispose();
      for (const m of [sliceMesh, restMesh, balls]) m.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [trace, failed]);

  useEffect(() => {
    apiRef.current?.setProgress(filled, pathShown);
  }, [filled, pathShown, trace]);

  if (failed) {
    return <p className="muted small">3D view needs WebGL, which this browser has turned off. The 2D slice shows the same table at r = R.</p>;
  }

  return (
    <div className="dp-cube">
      <div ref={hostRef} className="dp-cube-canvas" role="img"
        aria-label={`3D knapsack table: ${trace.items.length + 1} asset rows by ${trace.B + 1} budget values by ${trace.R + 1} risk values. Solid layer is r = ${trace.R}; spheres mark the backtracking path.`} />
      {tip && <div className="dp-cube-tip" style={{ left: tip.x, top: tip.y }}>{tip.text}</div>}
      <p className="muted small">
        Up: assets i · right: budget w · back: risk r. The solid layer is r = R = {trace.R} (the 2D slice); the faint voxels are the
        other risk levels. Spheres trace the way back from dp[n][B][R] (green = take, red = skip): r drops each time a risky asset is
        taken. Drag to rotate; hover a voxel to read it.
      </p>
    </div>
  );
}
