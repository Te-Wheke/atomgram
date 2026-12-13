import { useEffect, useRef } from "react";
import { isOuterSub, slaterZeff, subKey, hundOccupancy } from "@/lib/science/config";
import { displayConfiguration } from "@/lib/science/state";
import { hydrogenCloud, isodensityMask } from "@/lib/science/quantum";
import type { AtomicState, Selection } from "@/lib/science/types";
import type { BackdropId } from "@/lib/atom-store";

export type StageModel = {
  atom: AtomicState;
  representation: "bohr" | "orbital" | "nuclear" | "particle";
  style: "cloud" | "isodensity";
  colorMode: "type" | "phase";
  filter: string;
  labels: boolean;
  autoRotate: boolean;
  nodes: boolean;
  valenceRing: boolean;
  backdrop: string;
  selection: Selection;
  resetToken: number;
};

type Props = {
  model: StageModel;
  onPick: (selection: Selection) => void;
  onFail: () => void;
};

const TYPE_COLOR: Record<string, string> = {
  s: "#5ddec0",
  p: "#4cb8ff",
  d: "#e2b15a",
  f: "#c98bff",
};

export function Stage({ model, onPick, onFail }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef(model);
  const onPickRef = useRef(onPick);
  const onFailRef = useRef(onFail);
  modelRef.current = model;
  onPickRef.current = onPick;
  onFailRef.current = onFail;
  const api = useRef<{ sync: (m: StageModel) => void; reset: () => void } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const labelsEl = labelsRef.current;
    if (!canvas || !labelsEl) return;
    let dead = false;
    let teardown = () => {};

    (async () => {
      const THREE = await import("three");
      const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
      if (dead) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        });
      } catch {
        onFailRef.current();
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(modelRef.current.backdrop, 1);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 200);
      camera.position.set(8, 5, 14);

      const controls = new OrbitControls(camera, canvas);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 2.2;
      controls.maxDistance = 80;
      controls.target.set(0, 0, 0);
      controls.autoRotateSpeed = 0.65;
      controls.saveState();

      scene.add(new THREE.AmbientLight(0xffffff, 0.62));
      const key = new THREE.DirectionalLight(0xffffff, 1.25);
      key.position.set(6, 8, 10);
      scene.add(key);
      const fill = new THREE.DirectionalLight(0x9eb6d8, 0.35);
      fill.position.set(-8, -3, -6);
      scene.add(fill);

      const root = new THREE.Group();
      scene.add(root);
      const bin: import("three").BufferGeometry[] = [];
      const mats: import("three").Material[] = [];
      const labelItems: { el: HTMLDivElement; pos: import("three").Vector3 }[] = [];
      let structure = "";
      let lastRep = "";

      const parent = canvas.parentElement ?? canvas;

      function resize() {
        const w = parent.clientWidth;
        const h = parent.clientHeight;
        if (w < 2 || h < 2) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }

      function trash() {
        root.clear();
        for (const g of bin) g.dispose();
        for (const m of mats) m.dispose();
        bin.length = 0;
        mats.length = 0;
        labelsEl.innerHTML = "";
        labelItems.length = 0;
      }

      function track<T extends import("three").BufferGeometry>(g: T): T {
        bin.push(g);
        return g;
      }
      function trackM<T extends import("three").Material>(m: T): T {
        mats.push(m);
        return m;
      }

      function addLabel(text: string, pos: import("three").Vector3) {
        const el = document.createElement("div");
        el.className = "float-label";
        el.textContent = text;
        labelsEl.appendChild(el);
        labelItems.push({ el, pos });
      }

      function sphere(color: string, emissive = "#000000") {
        return trackM(
          new THREE.MeshStandardMaterial({
            color,
            emissive,
            emissiveIntensity: emissive === "#000000" ? 0 : 0.35,
            roughness: 0.42,
            metalness: 0.04,
          }),
        );
      }

      function layoutNucleons(z: number, n: number) {
        const total = z + n;
        const rad = Math.max(0.26, 0.15 * Math.cbrt(Math.max(total, 1)));
        const pts: import("three").Vector3[] = [];
        const golden = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < Math.max(total, 1); i++) {
          if (total <= 1) {
            pts.push(new THREE.Vector3());
            break;
          }
          const y = 1 - (i / (total - 1)) * 2;
          const ring = Math.sqrt(Math.max(0, 1 - y * y));
          const theta = golden * i;
          pts.push(new THREE.Vector3(Math.cos(theta) * ring * rad, y * rad, Math.sin(theta) * ring * rad));
        }
        const kinds = [...Array(z).fill("p"), ...Array(n).fill("n")];
        let seed = (z * 997 + n * 13) >>> 0;
        const rnd = () => {
          seed = (seed + 0x6d2b79f5) >>> 0;
          let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        for (let i = kinds.length - 1; i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1));
          [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
        }
        return { pts, kinds, ball: total > 48 ? 0.085 : total > 12 ? 0.12 : 0.2 };
      }

      function addNucleus(z: number, n: number, scale: number) {
        const group = new THREE.Group();
        group.scale.setScalar(scale);
        const { pts, kinds, ball } = layoutNucleons(z, n);
        const geo = track(new THREE.SphereGeometry(ball, 18, 14));
        const make = (kind: "p" | "n", color: string) => {
          const ids = kinds.map((k, i) => (k === kind ? i : -1)).filter((i) => i >= 0);
          if (!ids.length) return;
          const mesh = new THREE.InstancedMesh(geo, sphere(color), ids.length);
          mesh.userData = { kind: kind === "p" ? "proton" : "neutron" };
          const dummy = new THREE.Object3D();
          ids.forEach((src, slot) => {
            dummy.position.copy(pts[src]);
            dummy.updateMatrix();
            mesh.setMatrixAt(slot, dummy.matrix);
          });
          group.add(mesh);
        };
        make("p", "#ff6b5b");
        make("n", "#c5d0e0");
        const hit = new THREE.Mesh(
          track(new THREE.SphereGeometry(Math.max(0.22, ball * 1.3), 12, 10)),
          trackM(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })),
        );
        hit.userData = { kind: "nucleus" };
        group.add(hit);
        root.add(group);
        return group;
      }

      function rebuild(m: StageModel) {
        trash();
        const conf = displayConfiguration(m.atom);
        const nuclear = m.representation === "nuclear";
        const particle = m.representation === "particle";

        if (particle) {
          const kind =
            m.selection?.kind === "neutron" ? "neutron" : m.selection?.kind === "electron" ? "electron" : "proton";
          const color = kind === "proton" ? "#ff6b5b" : kind === "neutron" ? "#c5d0e0" : "#4cb8ff";
          const mesh = new THREE.Mesh(
            track(new THREE.SphereGeometry(0.72, 40, 28)),
            sphere(color, kind === "electron" ? "#123044" : "#000000"),
          );
          mesh.userData = { kind };
          root.add(mesh);
          if (m.labels) addLabel(kind, new THREE.Vector3(0, 1.05, 0));
          return;
        }

        addNucleus(m.atom.z, m.atom.n, nuclear ? 4.4 : 1);
        if (m.labels) addLabel("nucleus", new THREE.Vector3(0, nuclear ? 1.3 : 0.55, 0));
        if (nuclear) return;

        if (m.representation === "bohr") {
          conf.shells.forEach((count, idx) => {
            if (count <= 0) return;
            const n = idx + 1;
            const radius = 1.2 + n * 1.08;
            const group = new THREE.Group();
            group.rotation.x = (n - 1) * 0.62;
              const valenceN = conf.shells.reduce((best, count, i) => (count > 0 ? i + 1 : best), 1);
              const valence = m.valenceRing && n === valenceN;
            const ringColor = valence ? "#3de0c4" : "#8ea0bf";
            const torus = new THREE.Mesh(
              track(new THREE.TorusGeometry(radius, valence ? 0.02 : 0.012, 8, 96)),
              trackM(
                new THREE.MeshBasicMaterial({
                  color: ringColor,
                  transparent: true,
                  opacity: valence ? 0.85 : 0.38,
                }),
              ),
            );
            torus.userData = { kind: "shell", n };
            group.add(torus);
            const geo = track(new THREE.SphereGeometry(0.16, 16, 12));
            const mesh = new THREE.InstancedMesh(geo, sphere("#4cb8ff", "#0c3a5e"), count);
            mesh.userData = { kind: "electron", n };
            const dummy = new THREE.Object3D();
            for (let i = 0; i < count; i++) {
              const a = (i / count) * Math.PI * 2;
              dummy.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius);
              dummy.updateMatrix();
              mesh.setMatrixAt(i, dummy.matrix);
            }
            group.add(mesh);
            root.add(group);
            if (m.labels) {
              const pos = new THREE.Vector3(radius, 0, 0).applyEuler(group.rotation);
              addLabel(`n=${n} · ${count}e`, pos);
            }
          });
          return;
        }

        const subs = conf.subs.filter((s) => s.e > 0);
        for (const sub of subs) {
          const key = subKey(sub.n, sub.l);
          if (m.filter !== "all" && m.filter !== "valence" && m.filter !== key) continue;
          const outer = isOuterSub(sub, subs);
          const faded = m.filter === "valence" && !outer;
          const zeff = slaterZeff(sub, conf.subs, m.atom.z);
          const occ = hundOccupancy(sub.l, sub.e);
          const selected = m.selection?.kind === "orbital" && m.selection.sub === key;
          occ.forEach((electrons, mi) => {
            if (electrons <= 0) return;
            const cloud = hydrogenCloud(sub.n, sub.l, mi, faded ? 160 : 560);
            const mask = m.style === "isodensity" ? isodensityMask(cloud.density) : null;
            const kept: number[] = [];
            for (let i = 0; i < cloud.signs.length; i++) {
              if (!mask || mask[i]) kept.push(i);
            }
            const use = kept.length > 12 ? kept : [...cloud.signs.keys()];
            const positions = new Float32Array(use.length * 3);
            const colors = new Float32Array(use.length * 3);
            const scale = 2.85 / zeff;
            const base = new THREE.Color(TYPE_COLOR["spdf"[sub.l]] ?? "#ffffff");
            const plus = new THREE.Color("#3de0c4");
            const minus = new THREE.Color("#ff6b5b");
            use.forEach((src, i) => {
              positions[i * 3] = cloud.positions[src * 3] * scale;
              positions[i * 3 + 1] = cloud.positions[src * 3 + 1] * scale;
              positions[i * 3 + 2] = cloud.positions[src * 3 + 2] * scale;
              const color =
                m.colorMode === "phase" && sub.l > 0 ? (cloud.signs[src] > 0 ? plus : minus) : base;
              const dim = faded ? 0.28 : selected || m.selection?.kind !== "orbital" ? 1 : 0.22;
              colors[i * 3] = color.r * dim;
              colors[i * 3 + 1] = color.g * dim;
              colors[i * 3 + 2] = color.b * dim;
            });
            const geo = track(new THREE.BufferGeometry());
            geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
            geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
            const mat = trackM(
              new THREE.PointsMaterial({
                size: m.style === "isodensity" ? 0.16 : 0.075,
                vertexColors: true,
                transparent: true,
                opacity: faded ? 0.35 : 0.92,
                depthWrite: false,
                sizeAttenuation: true,
              }),
            );
            const points = new THREE.Points(geo, mat);
            points.userData = { kind: "orbital", sub: key };
            root.add(points);
          });
          if (m.labels && !faded) addLabel(key, new THREE.Vector3(1.4 + sub.n * 0.35, sub.l * 0.45, 0));
          if (m.nodes && sub.l === 1 && sub.e > 0) {
            const occN = hundOccupancy(1, sub.e);
            occN.forEach((electrons, mi) => {
              if (!electrons) return;
              const disc = new THREE.Mesh(
                track(new THREE.CircleGeometry(3.2, 48)),
                trackM(
                  new THREE.MeshBasicMaterial({
                    color: "#9eb4d4",
                    transparent: true,
                    opacity: 0.08,
                    side: THREE.DoubleSide,
                    depthWrite: false,
                  }),
                ),
              );
              if (mi === 0) disc.rotation.y = Math.PI / 2;
              if (mi === 1) disc.rotation.x = Math.PI / 2;
              root.add(disc);
            });
          }
        }
      }

      function structureKey(m: StageModel): string {
        const s = m.selection;
        const sel = !s ? "" : s.kind === "shell" ? `shell${s.n}` : s.kind === "orbital" ? s.sub : s.kind === "electron" ? `e${s.n}` : s.kind;
        return [
          m.atom.z,
          m.atom.n,
          m.atom.ne,
          m.atom.level ?? "",
          m.representation,
          m.style,
          m.colorMode,
          m.filter,
          m.nodes ? 1 : 0,
          m.valenceRing ? 1 : 0,
          sel,
        ].join("|");
      }

      function sync(m: StageModel) {
        controls.autoRotate = m.autoRotate;
        renderer.setClearColor(m.backdrop, 1);
        labelsEl.style.display = m.labels ? "block" : "none";
        if (m.representation !== lastRep) {
          const dist = m.representation === "nuclear" ? 7 : m.representation === "particle" ? 5.2 : 16;
          camera.position.set(dist * 0.45, dist * 0.28, dist);
          controls.target.set(0, 0, 0);
          controls.update();
          controls.saveState();
          lastRep = m.representation;
        }
        const key = structureKey(m);
        if (key !== structure) {
          structure = key;
          rebuild(m);
        }
      }

      const raycaster = new THREE.Raycaster();
      raycaster.params.Points = { threshold: 0.18 };
      let downX = 0;
      let downY = 0;
      function onDown(ev: PointerEvent) {
        downX = ev.clientX;
        downY = ev.clientY;
      }
      function onUp(ev: PointerEvent) {
        if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 6) return;
        const rect = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((ev.clientX - rect.left) / rect.width) * 2 - 1,
          -((ev.clientY - rect.top) / rect.height) * 2 + 1,
        );
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(root.children, true);
        const hit = hits.find((h) => h.object.userData?.kind);
        if (!hit) {
          onPickRef.current(null);
          return;
        }
        const data = hit.object.userData as { kind: string; n?: number; sub?: string };
        if (data.kind === "proton" || data.kind === "neutron" || data.kind === "nucleus") {
          onPickRef.current({ kind: data.kind });
        } else if (data.kind === "electron" && data.n) onPickRef.current({ kind: "electron", n: data.n });
        else if (data.kind === "shell" && data.n) onPickRef.current({ kind: "shell", n: data.n });
        else if (data.kind === "orbital" && data.sub) onPickRef.current({ kind: "orbital", sub: data.sub });
      }

      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointerup", onUp);
      const lost = (ev: Event) => {
        ev.preventDefault();
        onFailRef.current();
      };
      canvas.addEventListener("webglcontextlost", lost);
      const observer = new ResizeObserver(resize);
      observer.observe(parent);
      resize();
      sync(modelRef.current);

      renderer.setAnimationLoop(() => {
        controls.autoRotate = modelRef.current.autoRotate;
        controls.update();
        const w = parent.clientWidth;
        const h = parent.clientHeight;
        for (const item of labelItems) {
          const v = item.pos.clone().project(camera);
          if (v.z > 1) {
            item.el.style.opacity = "0";
            continue;
          }
          item.el.style.opacity = "1";
          item.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px) translate(-50%, -120%)`;
        }
        renderer.render(scene, camera);
      });

      api.current = {
        sync,
        reset: () => controls.reset(),
      };

      teardown = () => {
        renderer.setAnimationLoop(null);
        observer.disconnect();
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("webglcontextlost", lost);
        trash();
        controls.dispose();
        renderer.dispose();
        api.current = null;
      };
    })();

    return () => {
      dead = true;
      teardown();
    };
  }, []);

  const seenReset = useRef(model.resetToken);

  useEffect(() => {
    if (model.resetToken !== seenReset.current) {
      seenReset.current = model.resetToken;
      api.current?.reset();
    }
    api.current?.sync(model);
  }, [model]);

  return (
    <div className="stage">
      <canvas ref={canvasRef} aria-label="Three-dimensional atom. Drag to orbit, scroll or pinch to zoom, click a part to inspect it." />
      <div ref={labelsRef} className="float-labels" />
    </div>
  );
}

export function stageBackdrop(id: BackdropId, custom: string): string {
  if (id === "slate") return "#070b12";
  if (id === "charcoal") return "#111622";
  if (id === "custom" && /^#[0-9a-fA-F]{6}$/.test(custom)) return custom;
  return "#000000";
}
