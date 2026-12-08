// Real-world assets for the walk-through: scanned PBR surfaces (Poly Haven, CC0),
// a generated Calacatta marble, and photogrammetry / glTF furniture models.
// Surfaces are mapped in world metres, so every wall and floor shares one material.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const BASE = "/walk";
// key -> metres covered by one tile of the texture
export const SURF = {
  marble: 2.4, stone: 2.0, parquet: 1.4, oakfloor: 2.2, bathtile: 0.9, mosaic: 0.55,
  plaster: 2.6, walnut: 1.8, oak: 1.4, velvet: 0.45, linen: 0.5, wool: 0.9, leather: 0.7,
};

export function quality() {
  const mobile = matchMedia("(pointer:coarse)").matches || innerWidth < 900;
  const big = Math.max(screen.width, screen.height) * (devicePixelRatio || 1) >= 2500;
  return mobile ? { diff: "1k", nor: "1k", rough: "1k", tier: 0 } : big ? { diff: "4k", nor: "2k", rough: "2k", tier: 2 } : { diff: "2k", nor: "2k", rough: "1k", tier: 1 };
}

const texLoader = new THREE.TextureLoader();
const texCache = new Map();
const HAS4K = new Set(["marble", "parquet", "stone", "bathtile", "mosaic", "plaster", "walnut", "velvet", "linen", "oakfloor"]);
function tex(key, map, res, srgb, onLoad) {
  if (res === "4k" && !HAS4K.has(key)) res = "2k";
  const id = `${key}_${map}_${res}`;
  if (texCache.has(id)) { onLoad?.(); return texCache.get(id); }
  const t = texLoader.load(`${BASE}/tex/${id}.webp`, onLoad, undefined, onLoad);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(id, t);
  return t;
}

// Loading tracker so the UI can show progress
export const progress = { total: 0, done: 0, listeners: new Set(), tick() { this.listeners.forEach((f) => f(this.done / Math.max(1, this.total))); } };
const track = () => { progress.total++; progress.tick(); return () => { progress.done++; progress.tick(); }; };

// A PBR surface whose texture repeats once per SURF[key] metres in world-mapped UVs
export function surface(key, opts = {}) {
  const q = quality(), m = SURF[key] || 2;
  const d1 = track(), d2 = track(), d3 = track();
  const map = tex(key, "diff", q.diff, true, d1), normalMap = tex(key, "nor", q.nor, false, d2), roughnessMap = tex(key, "rough", q.rough, false, d3);
  [map, normalMap, roughnessMap].forEach((t) => t.repeat.set(1 / m, 1 / m));
  const { physical, ...rest } = opts;
  const M = physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  return new M({ map, normalMap, roughnessMap, roughness: 1, metalness: 0, normalScale: new THREE.Vector2(0.6, 0.6), ...rest });
}

// World-planar UVs (metres) for a geometry already at its final size/position.
export function planarUV(geo, ox = 0, oz = 0) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i) + ox, y = p.getY(i), z = p.getZ(i) + oz;
    if (ay >= ax && ay >= az) { uv[i * 2] = x; uv[i * 2 + 1] = z; }
    else if (ax >= az) { uv[i * 2] = z; uv[i * 2 + 1] = y; }
    else { uv[i * 2] = x; uv[i * 2 + 1] = y; }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

// ---- models ----------------------------------------------------------------
const gltf = new GLTFLoader();
const modelCache = new Map();
export function model(name) {
  if (!modelCache.has(name)) {
    const done = track();
    modelCache.set(name, gltf.loadAsync(`${BASE}/models/${name}.glb`).then((g) => {
      g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      done(); return g.scene;
    }).catch((e) => { done(); console.warn("model", name, e); return null; }));
  }
  return modelCache.get(name);
}

// Place a model: fit its footprint to (w, d) metres (keeping proportions), standing on the floor.
// `fit`: "w" fit width, "h" fit height, or a number = uniform scale.
export async function place(parent, name, { x = 0, z = 0, y = 0, ry = 0, w, d, h, maxScale = 1.6 } = {}) {
  const src = await model(name);
  if (!src) return null;
  const o = src.clone(true);
  const b = new THREE.Box3().setFromObject(o), s = new THREE.Vector3(); b.getSize(s);
  let k = 1;
  const ks = [];
  if (w) ks.push(w / s.x);
  if (d) ks.push(d / s.z);
  if (h) ks.push(h / s.y);
  if (ks.length) k = Math.min(...ks);
  k = Math.min(k, maxScale);
  o.scale.setScalar(k);
  const c = new THREE.Vector3(); b.getCenter(c);
  const g = new THREE.Group();
  o.position.set(-c.x * k, -b.min.y * k, -c.z * k);
  g.add(o); g.position.set(x, y, z); g.rotation.y = ry;
  parent.add(g);
  return g;
}

// Environment HDR for reflections
export async function envHDR(renderer) {
  const { RGBELoader } = await import("three/examples/jsm/loaders/RGBELoader.js");
  const done = track();
  const t = await new RGBELoader().loadAsync(`${BASE}/hdri/interior_2k.hdr`).catch(() => null);
  done();
  if (!t) return null;
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}
