// Builds a walkable, full-height, photoreal apartment from a traced floor plan.
// Plan data (src/data/walkplans.js) is in pixels of the real floor-plan image, so the
// mini-map and the 3D model line up exactly. ppm = image pixels per metre.
// Architecture is generated in world metres with world-mapped UVs, then merged per
// material, so a whole apartment is a handful of draw calls (and path-traceable).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { kindOf } from "./build.js";
import { surface, planarUV } from "./walkAssets.js";
import { furnish } from "./furnish.js";

export const H = 3.0;          // ceiling height (m)
const T = 0.16;                // wall thickness (m)
const DOOR_W = 0.95, DOOR_H = 2.45;
const TOL = 9;                 // px tolerance when matching shared edges
const OUT = new Set(["balcony", "deck", "garden", "pool", "jacuzzi"]);
const WET = new Set(["bath", "powder"]);
const COVE = new Set(["living", "dining", "bed", "kitchen"]);

export function planGeometry(plan) {
  const rooms = plan.rooms.map(([name, x0, y0, x1, y1, glass = "", kindOverride], i) => ({
    i, name, x0, y0, x1, y1, glass, kind: kindOverride || kindOf(name),
  }));
  const bx0 = Math.min(...rooms.map((r) => r.x0)), by0 = Math.min(...rooms.map((r) => r.y0));
  const bx1 = Math.max(...rooms.map((r) => r.x1)), by1 = Math.max(...rooms.map((r) => r.y1));
  const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2, k = 1 / plan.ppm;
  const toW = (px, py) => [(px - cx) * k, (py - cy) * k];
  const toP = (x, z) => [x / k + cx, z / k + cy];
  return { rooms, bbox: [bx0, by0, bx1, by1], toW, toP, k };
}

function linkOf(plan, a, b) {
  for (const l of plan.links) if ((l[0] === a && l[1] === b) || (l[0] === b && l[1] === a)) return l;
  return null;
}

function subtract([a, b], cuts) {
  let parts = [[a, b]];
  for (const [c, d] of cuts) {
    const next = [];
    for (const [p, q] of parts) {
      if (d <= p || c >= q) { next.push([p, q]); continue; }
      if (c > p) next.push([p, c]);
      if (d < q) next.push([d, q]);
    }
    parts = next;
  }
  return parts.filter(([p, q]) => q - p > 2);
}

// shared material set (created once per walk-through)
export function walkMaterials() {
  const M = {};
  M.paint = surface("plaster", { color: "#ffffff", normalScale: new THREE.Vector2(0.18, 0.18) });
  M.tile = surface("bathtile", { color: "#ffffff" });
  M.walnut = surface("walnut", { color: "#d9c3a8" });
  M.oak = surface("oak", { color: "#efe2d0" });
  M.marble = surface("marble", { physical: true, clearcoat: 0.35, clearcoatRoughness: 0.12, envMapIntensity: 1.1 });
  M.parquet = surface("parquet", { physical: true, clearcoat: 0.12, clearcoatRoughness: 0.4 });
  M.stone = surface("stone", { color: "#f2ede4" });
  M.mosaic = surface("mosaic");
  M.velvet = surface("velvet", { physical: true, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color("#b9a99a") });
  M.linen = surface("linen", { physical: true, sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color("#ffffff") });
  M.wool = surface("wool");
  M.leather = surface("leather", { color: "#e9e1d6", roughness: 0.9 });
  M.ceiling = new THREE.MeshStandardMaterial({ color: "#f6f4f0", roughness: 0.95, emissive: "#fbf7f1", emissiveIntensity: 0.22 });
  M.satin = new THREE.MeshStandardMaterial({ color: "#efebe4", roughness: 0.4 });
  M.frame = new THREE.MeshStandardMaterial({ color: "#2a2a2c", metalness: 0.7, roughness: 0.35 });
  M.brass = new THREE.MeshStandardMaterial({ color: "#c2a06a", metalness: 1, roughness: 0.28 });
  M.steel = new THREE.MeshStandardMaterial({ color: "#d8d8d8", metalness: 1, roughness: 0.2 });
  M.black = new THREE.MeshStandardMaterial({ color: "#121214", roughness: 0.25, metalness: 0.2 });
  M.blackGlass = new THREE.MeshPhysicalMaterial({ color: "#060708", roughness: 0.05, metalness: 0, clearcoat: 1 });
  M.porcelain = new THREE.MeshPhysicalMaterial({ color: "#fbfbfa", roughness: 0.12, clearcoat: 0.6 });
  M.mirror = new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 1, roughness: 0.02 });
  M.glass = new THREE.MeshPhysicalMaterial({ color: "#e9f1f3", roughness: 0.02, metalness: 0, transparent: true, opacity: 0.14, envMapIntensity: 1.4, depthWrite: false });
  M.sheer = new THREE.MeshStandardMaterial({ color: "#fbf8f2", roughness: 0.95, transparent: true, opacity: 0.82, side: THREE.DoubleSide });
  M.led = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#ffd9a6", emissiveIntensity: 3.2 });
  M.down = new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff1dc", emissiveIntensity: 6 });
  M.water = new THREE.MeshPhysicalMaterial({ color: "#2f9fbb", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.88, clearcoat: 1 });
  M.white = new THREE.MeshStandardMaterial({ color: "#f3f1ec", roughness: 0.55 });
  M.green = new THREE.MeshStandardMaterial({ color: "#5d7a4c", roughness: 0.8 });
  return M;
}

export function buildWalk(plan, M) {
  const geo = planGeometry(plan);
  const { rooms, toW, k } = geo;
  const Hh = plan.h || H;
  const root = new THREE.Group();
  const segs = [];
  const bins = new Map();   // material -> [geometries in world space]
  const put = (mat, g) => { if (!bins.has(mat)) bins.set(mat, []); bins.get(mat).push(g.index ? g.toNonIndexed() : g); };

  // axis-aligned world box: x/z centre, y0..y1
  const boxW = (mat, cx, cz, w, d, y0, y1, uv = true) => {
    if (w < 0.005 || d < 0.005 || y1 - y0 < 0.005) return;
    const g = new THREE.BoxGeometry(w, y1 - y0, d); g.translate(cx, (y0 + y1) / 2, cz);
    if (uv) planarUV(g);
    put(mat, g);
  };
  // a piece along a plan edge between plan coords p..q at `at`; side offset (m) perpendicular
  const along = (horiz, at, p, q, y0, y1, mat, thick, off = 0) => {
    const [ax, az] = horiz ? toW(p, at) : toW(at, p);
    const [bx, bz] = horiz ? toW(q, at) : toW(at, q);
    const len = Math.hypot(bx - ax, bz - az);
    const cx = (ax + bx) / 2 + (horiz ? 0 : off), cz = (az + bz) / 2 + (horiz ? off : 0);
    boxW(mat, cx, cz, horiz ? len : thick, horiz ? thick : len, y0, y1);
    return [ax, az, bx, bz];
  };
  const collide = (horiz, at, p, q) => {
    const [ax, az] = horiz ? toW(p, at) : toW(at, p), [bx, bz] = horiz ? toW(q, at) : toW(at, q);
    segs.push([ax, az, bx, bz]);
  };
  // a two-faced wall: matA on the low-coordinate side (top/left), matB on the other
  const wall = (horiz, at, p, q, y0, y1, matA, matB, skA = true, skB = true) => {
    along(horiz, at, p, q, y0, y1, matA, T / 2, -T / 4);
    along(horiz, at, p, q, y0, y1, matB, T / 2, T / 4);
    if (y0 < 0.01) {
      if (skA && matA !== M.tile) along(horiz, at, p, q, 0, 0.09, M.satin, 0.012, -T / 2 - 0.006);
      if (skB && matB !== M.tile) along(horiz, at, p, q, 0, 0.09, M.satin, 0.012, T / 2 + 0.006);
    }
  };
  const solid = (horiz, at, p, q, mA, mB) => { wall(horiz, at, p, q, 0, Hh, mA, mB); collide(horiz, at, p, q); };

  const glazing = (horiz, at, p, q, { h = Hh, rail = false, side = 1, curtains = false } = {}) => {
    const len = (q - p) * k;
    along(horiz, at, p, q, rail ? 0.05 : 0, h - (rail ? 0.04 : 0.06), M.glass, 0.024);
    collide(horiz, at, p, q);
    const n = Math.max(1, Math.round(len / (rail ? 1.8 : 1.5)));
    const mw = 0.05 / k;
    for (let i = 0; i <= n; i++) {
      if (rail && i > 0 && i < n) continue;
      const t = p + ((q - p) * i) / n;
      along(horiz, at, Math.max(p, t - mw / 2), Math.min(q, t + mw / 2), 0, h, M.frame, rail ? 0.05 : 0.11);
    }
    along(horiz, at, p, q, h - (rail ? 0.04 : 0.06), h, rail ? M.steel : M.frame, rail ? 0.06 : 0.12);
    if (!rail) {
      along(horiz, at, p, q, 0, 0.04, M.frame, 0.12);
      // recessed curtain pocket + sheers bunched at both ends
      if (curtains && len > 1.4) {
        along(horiz, at, p, q, Hh - 0.12, Hh, M.ceiling, 0.22, side * 0.2);
        [[p, p + Math.min(0.75, len * 0.22) / k], [q - Math.min(0.75, len * 0.22) / k, q]].forEach(([a, b]) => sheer(horiz, at, a, b, side));
      }
    }
  };
  const sheer = (horiz, at, a, b, side) => {
    const [ax, az] = horiz ? toW(a, at) : toW(at, a), [bx, bz] = horiz ? toW(b, at) : toW(at, b);
    const len = Math.hypot(bx - ax, bz - az), folds = Math.max(4, Math.round(len / 0.09));
    const g = new THREE.PlaneGeometry(len, Hh - 0.16, folds * 4, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) / len) * folds * Math.PI * 2) * 0.045);
    g.computeVertexNormals();
    g.rotateY(horiz ? 0 : Math.PI / 2);
    const off = side * 0.16;
    g.translate((ax + bx) / 2 + (horiz ? 0 : off), (Hh - 0.16) / 2 + 0.02, (az + bz) / 2 + (horiz ? off : 0));
    put(M.sheer, g);
  };

  const doorway = (horiz, at, p, q, mA, mB, { width = DOOR_W, at01 = 0.5, slide = false, leafSide = 1 } = {}) => {
    const len = (q - p) * k, w = Math.min(width, len - 0.2);
    if (w < 0.6) return solid(horiz, at, p, q, mA, mB);
    const mid = p + (q - p) * at01, half = (w / 2) / k;
    const c0 = Math.max(p + 0.05 / k, Math.min(mid - half, q - 0.05 / k - 2 * half)), c1 = c0 + 2 * half;
    if (slide) {
      if (c0 - p > 1) glazing(horiz, at, p, c0, { side: leafSide });
      if (q - c1 > 1) glazing(horiz, at, c1, q, { side: leafSide });
      along(horiz, at, c0, c1, Hh - 0.06, Hh, M.frame, 0.12);
      along(horiz, at, c0, c1, 0, 0.012, M.frame, 0.12);
      return;
    }
    if (c0 - p > 1) solid(horiz, at, p, c0, mA, mB);
    if (q - c1 > 1) solid(horiz, at, c1, q, mA, mB);
    wall(horiz, at, c0, c1, DOOR_H, Hh, mA, mB, false, false);
    // walnut lining + jambs
    const jw = 0.035 / k;
    along(horiz, at, c0 - jw, c0, 0, DOOR_H, M.walnut, T + 0.02);
    along(horiz, at, c1, c1 + jw, 0, DOOR_H, M.walnut, T + 0.02);
    along(horiz, at, c0, c1, DOOR_H, DOOR_H + 0.035, M.walnut, T + 0.02);
    // open door leaf, swung 90° against the wall
    const [hx, hz] = horiz ? toW(c0, at) : toW(at, c0);
    const lw = w - 0.02, s = leafSide * (T / 2 + lw / 2 + 0.01);
    const lc = horiz ? [hx + 0.03, hz + s] : [hx + s, hz + 0.03];
    boxW(M.walnut, lc[0], lc[1], horiz ? 0.045 : lw, horiz ? lw : 0.045, 0.01, DOOR_H - 0.01);
    // brushed brass pull
    const hc = horiz ? [lc[0] + 0.035, lc[1] + leafSide * (lw / 2 - 0.08)] : [lc[0] + leafSide * (lw / 2 - 0.08), lc[1] + 0.035];
    boxW(M.brass, hc[0], hc[1], horiz ? 0.025 : 0.025, horiz ? 0.025 : 0.025, 0.75, 1.35);
    segs.push(horiz ? [hx + 0.03, hz, hx + 0.03, hz + leafSide * (T / 2 + lw)] : [hx, hz + 0.03, hx + leafSide * (T / 2 + lw), hz + 0.03]);
  };

  const finish = (r) => (WET.has(r.kind) ? M.tile : M.paint);
  const floorOf = (r) => (OUT.has(r.kind) ? M.stone : r.kind === "bed" || r.kind === "study" ? M.parquet : M.marble);
  const lights = [];

  rooms.forEach((r) => {
    const out = OUT.has(r.kind);
    const [x0, z0] = toW(r.x0, r.y0), [x1, z1] = toW(r.x1, r.y1);
    const w = x1 - x0, d = z1 - z0, cxw = (x0 + x1) / 2, czw = (z0 + z1) / 2;

    // floor (pool: water in a stone basin)
    if (r.kind === "pool") {
      boxW(M.stone, cxw, czw, w, d, -0.06, -0.02);
      const wg = new THREE.PlaneGeometry(w - 0.3, d - 0.3); wg.rotateX(-Math.PI / 2); wg.translate(cxw, 0.02, czw); planarUV(wg); put(M.water, wg);
      boxW(M.stone, cxw, z0 + 0.075, w, 0.15, 0, 0.06); boxW(M.stone, cxw, z1 - 0.075, w, 0.15, 0, 0.06);
      boxW(M.stone, x0 + 0.075, czw, 0.15, d, 0, 0.06); boxW(M.stone, x1 - 0.075, czw, 0.15, d, 0, 0.06);
    } else boxW(floorOf(r), cxw, czw, w, d, -0.04, 0);

    // ceiling: slab, perimeter bulkhead with a warm LED cove in the main rooms, downlights
    const cg = new THREE.PlaneGeometry(w, d); cg.rotateX(Math.PI / 2); cg.translate(cxw, out ? Hh + 0.15 : Hh, czw); put(M.ceiling, cg);
    let inner = [x0, z0, x1, z1];
    if (!out && COVE.has(r.kind) && w > 2.6 && d > 2.6) {
      const b = 0.42, dr = 0.2;
      boxW(M.ceiling, cxw, z0 + b / 2, w, b, Hh - dr, Hh); boxW(M.ceiling, cxw, z1 - b / 2, w, b, Hh - dr, Hh);
      boxW(M.ceiling, x0 + b / 2, czw, b, d - 2 * b, Hh - dr, Hh); boxW(M.ceiling, x1 - b / 2, czw, b, d - 2 * b, Hh - dr, Hh);
      // LED strip hidden on the bulkhead lip
      boxW(M.led, cxw, z0 + b + 0.01, w - 2 * b, 0.02, Hh - dr, Hh - dr + 0.025, false); boxW(M.led, cxw, z1 - b - 0.01, w - 2 * b, 0.02, Hh - dr, Hh - dr + 0.025, false);
      boxW(M.led, x0 + b + 0.01, czw, 0.02, d - 2 * b, Hh - dr, Hh - dr + 0.025, false); boxW(M.led, x1 - b - 0.01, czw, 0.02, d - 2 * b, Hh - dr, Hh - dr + 0.025, false);
      inner = [x0 + b, z0 + b, x1 - b, z1 - b];
      // downlights in the bulkhead
      const per = (a, bb) => Math.max(1, Math.floor((bb - a) / 1.4));
      for (const [ax, az, bx2, bz2] of [[x0 + 0.6, z0 + b / 2, x1 - 0.6, z0 + b / 2], [x0 + 0.6, z1 - b / 2, x1 - 0.6, z1 - b / 2]]) {
        const n = per(ax, bx2); for (let i = 0; i <= n; i++) dl(ax + ((bx2 - ax) * i) / n, az, Hh - dr);
      }
    } else if (!out) {
      const nx = Math.max(1, Math.round(w / 1.5)), nz = Math.max(1, Math.round(d / 1.5));
      for (let a = 0; a < nx; a++) for (let b2 = 0; b2 < nz; b2++) dl(x0 + (w * (a + 0.5)) / nx, z0 + (d * (b2 + 0.5)) / nz, Hh);
    }
    lights.push({ room: r, x: cxw, z: czw, w, d, inner, out });
    // corner posts close the gaps where two half-thickness walls meet
    if (!out) for (const [cx2, cz2] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) boxW(finish(r), cx2, cz2, T, T, 0, Hh);

    // edges: T(top y0) B(bottom y1) L(left x0) R(right x1)
    const edges = [
      { s: "T", horiz: true, at: r.y0, span: [r.x0, r.x1], rSide: "B" },
      { s: "B", horiz: true, at: r.y1, span: [r.x0, r.x1], rSide: "A" },
      { s: "L", horiz: false, at: r.x0, span: [r.y0, r.y1], rSide: "B" },
      { s: "R", horiz: false, at: r.x1, span: [r.y0, r.y1], rSide: "A" },
    ];
    edges.forEach(({ s, horiz, at, span, rSide }) => {
      const inSide = rSide === "A" ? -1 : 1; // direction from wall into this room
      const shared = [];
      rooms.forEach((o) => {
        if (o === r) return;
        const oAt = s === "T" ? o.y1 : s === "B" ? o.y0 : s === "L" ? o.x1 : o.x0;
        if (Math.abs(oAt - at) > TOL) return;
        const os = horiz ? [o.x0, o.x1] : [o.y0, o.y1];
        const p = Math.max(span[0], os[0]), q = Math.min(span[1], os[1]);
        if (q - p > 4) shared.push({ o, p, q });
      });
      shared.forEach(({ o, p, q }) => {
        if (o.i < r.i) return;
        const l = linkOf(plan, r.name, o.name);
        const type = l ? l[2] : "wall";
        const mR = finish(r), mO = finish(o);
        const [mA, mB] = rSide === "A" ? [mR, mO] : [mO, mR];
        const oOut = OUT.has(o.kind), rOut = OUT.has(r.kind);
        if (type === "open") return;
        // leaf swings into the "private" side (the room being entered)
        const priv = (x) => ["bed", "bath", "powder", "study"].includes(x.kind);
        const leafSide = priv(o) && !priv(r) ? -inSide : inSide;
        if (type === "door") return doorway(horiz, at, p, q, mA, mB, { width: l[4] || DOOR_W, at01: l[3] ?? 0.5, leafSide });
        if (type === "slide" || oOut || rOut) return doorway(horiz, at, p, q, mA, mB, { width: (l && l[4]) || 1.8, at01: (l && l[3]) ?? 0.5, slide: true, leafSide: rOut ? -inSide : inSide });
        solid(horiz, at, p, q, mA, mB);
      });
      subtract(span, shared.map(({ p, q }) => [p, q])).forEach(([p, q]) => {
        if (out) return glazing(horiz, at, p, q, { h: 1.1, rail: true });
        const mR = finish(r), [mA, mB] = rSide === "A" ? [mR, M.paint] : [M.paint, mR];
        if (r.glass.includes(s)) return glazing(horiz, at, p, q, { side: inSide, curtains: r.kind !== "bath" });
        if (plan.entry && plan.entry[0] === r.name && plan.entry[1] === s) return doorway(horiz, at, p, q, mA, mB, { width: 1.1, at01: plan.entry[2] ?? 0.5, leafSide: inSide });
        solid(horiz, at, p, q, mA, mB);
      });
    });
  });

  function dl(x, z, y) {
    const ring = new THREE.CylinderGeometry(0.055, 0.055, 0.012, 24); ring.translate(x, y - 0.006, z); put(M.black, ring);
    const disc = new THREE.CircleGeometry(0.038, 24); disc.rotateX(Math.PI / 2); disc.translate(x, y - 0.013, z); put(M.down, disc);
  }

  // merge everything per material
  for (const [mat, list] of bins) {
    const g = mergeGeometries(list.map((x) => { if (!x.attributes.uv) planarUV(x); return x; }), false);
    if (!g) continue;
    const m = new THREE.Mesh(g, mat);
    const lightish = mat === M.led || mat === M.down || mat === M.glass || mat === M.sheer || mat === M.water;
    m.castShadow = !lightish; m.receiveShadow = !lightish && mat !== M.ceiling;
    root.add(m);
  }

  const ready = furnish(rooms, { root, M, toW, H: Hh, plan, out: OUT, segs });
  return { root, segs, geo, lights, ready };
}

// Duplexes and villas: both floors are drawn side by side on one plan image.
// Rooms whose left edge is at or right of plan.split belong to the upper level.
export function levelsOf(plan) {
  if (!plan.split) return [{ ...plan, label: "" }];
  const names = plan.levels || ["Lower level", "Upper level"];
  return [
    { ...plan, rooms: plan.rooms.filter((r) => r[1] < plan.split), label: names[0] },
    { ...plan, rooms: plan.rooms.filter((r) => r[1] >= plan.split), start: null, entry: null, label: names[1] },
  ];
}
