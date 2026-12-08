// Builds a walkable, full-height 3D apartment from a traced floor plan.
// Plan data (src/data/walkplans.js) is in pixels of the real floor-plan image, so the
// mini-map and the 3D model line up exactly. ppm = image pixels per metre.
import * as THREE from "three";
import { makeMaterials, F, kindOf, box } from "./build.js";

export const H = 2.9;          // ceiling height (m)
const T = 0.12;                // wall thickness (m)
const DOOR_W = 0.9, DOOR_H = 2.15;
const TOL = 9;                 // px tolerance when matching shared edges
const OUT = new Set(["balcony", "deck", "garden", "pool", "jacuzzi"]);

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

// subtract intervals from [a,b]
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

export function buildWalk(plan) {
  const M = makeMaterials();
  const geo = planGeometry(plan);
  const { rooms, toW, k } = geo;
  const root = new THREE.Group();
  const segs = [];       // collision segments [x1,z1,x2,z2]

  const wallMat = M.wall, glass = M.glass, frame = M.frame;
  const skirting = new THREE.MeshStandardMaterial({ color: "#d9d2c6", roughness: 0.6 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: "#fbfaf7", roughness: 0.95 });
  const downlight = new THREE.MeshStandardMaterial({ color: "#fff6e2", emissive: "#ffe2b0", emissiveIntensity: 2.2 });

  // a wall/glass piece along an axis-aligned segment in plan px
  const piece = (horiz, at, p, q, y0, y1, mat, collide = true, thick = T) => {
    const [ax, az] = horiz ? toW(p, at) : toW(at, p);
    const [bx, bz] = horiz ? toW(q, at) : toW(at, q);
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.02) return;
    const m = box(root, horiz ? len : thick, y1 - y0, horiz ? thick : len, mat, (ax + bx) / 2, y0, (az + bz) / 2, { cast: mat !== glass });
    if (collide) segs.push([ax, az, bx, bz]);
    return m;
  };
  const solid = (horiz, at, p, q) => {
    piece(horiz, at, p, q, 0, H, wallMat);
    piece(horiz, at, p, q, 0, 0.1, skirting, false, T + 0.02);
  };
  const glazing = (horiz, at, p, q, h = H, rail = false) => {
    piece(horiz, at, p, q, 0, h, glass, true, 0.03);
    const len = (q - p) * k, n = Math.max(1, Math.round(len / (rail ? 1.6 : 1.3)));
    for (let i = 0; i <= n; i++) {
      const t = p + ((q - p) * i) / n;
      piece(horiz, at, t - 0.03 / k, t + 0.03 / k, 0, h, frame, false, 0.06);
    }
    piece(horiz, at, p, q, h - 0.05, h, frame, false, 0.07);
    if (!rail) piece(horiz, at, p, q, 0, 0.05, frame, false, 0.07);
  };
  const doorway = (horiz, at, p, q, width = DOOR_W, at01 = 0.5, glassDoor = false) => {
    const len = (q - p) * k, w = Math.min(width, len - 0.15);
    if (w < 0.6) return solid(horiz, at, p, q);
    const mid = p + (q - p) * at01, half = (w / 2) / k;
    const c0 = Math.max(p, Math.min(mid - half, q - 2 * half)), c1 = c0 + 2 * half;
    if (c0 - p > 1) (glassDoor ? glazing(horiz, at, p, c0) : solid(horiz, at, p, c0));
    if (q - c1 > 1) (glassDoor ? glazing(horiz, at, c1, q) : solid(horiz, at, c1, q));
    if (!glassDoor) { piece(horiz, at, c0, c1, DOOR_H, H, wallMat, false); piece(horiz, at, c0, c0 + 0.05 / k, 0, DOOR_H, M.walnut, false, T + 0.03); piece(horiz, at, c1 - 0.05 / k, c1, 0, DOOR_H, M.walnut, false, T + 0.03); }
    else piece(horiz, at, c0, c1, H - 0.05, H, frame, false, 0.07);
  };

  rooms.forEach((r) => {
    const out = OUT.has(r.kind);
    const [x0, z0] = toW(r.x0, r.y0), [x1, z1] = toW(r.x1, r.y1);
    const w = x1 - x0, d = z1 - z0, cxw = (x0 + x1) / 2, czw = (z0 + z1) / 2;

    // floor
    const fm = (r.kind === "bath" || r.kind === "powder" ? M.tile : out ? M.teak : r.kind === "kitchen" || r.kind === "hall" ? M.marble : M.oak).clone();
    if (fm.map) { fm.map = fm.map.clone(); fm.map.needsUpdate = true; fm.map.repeat.set(w / 2.2, d / 2.2); }
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), fm);
    f.position.set(cxw, -0.02, czw); f.receiveShadow = true; root.add(f);

    // ceiling + downlights
    if (!out) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilMat);
      c.rotation.x = Math.PI / 2; c.position.set(cxw, H, czw); root.add(c);
      const nx = Math.max(1, Math.round(w / 1.6)), nz = Math.max(1, Math.round(d / 1.6));
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
        const l = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), downlight);
        l.rotation.x = Math.PI / 2; l.position.set(x0 + (w * (a + 0.5)) / nx, H - 0.005, z0 + (d * (b + 0.5)) / nz); root.add(l);
      }
    } else {
      // soffit overhead outdoors
      const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilMat);
      c.rotation.x = Math.PI / 2; c.position.set(cxw, H + 0.1, czw); root.add(c);
    }

    // edges: T(top y0) B(bottom y1) L(left x0) R(right x1)
    const edges = [
      { s: "T", horiz: true, at: r.y0, span: [r.x0, r.x1] },
      { s: "B", horiz: true, at: r.y1, span: [r.x0, r.x1] },
      { s: "L", horiz: false, at: r.x0, span: [r.y0, r.y1] },
      { s: "R", horiz: false, at: r.x1, span: [r.y0, r.y1] },
    ];
    edges.forEach(({ s, horiz, at, span }) => {
      const shared = [];
      rooms.forEach((o) => {
        if (o === r) return;
        const oAt = s === "T" ? o.y1 : s === "B" ? o.y0 : s === "L" ? o.x1 : o.x0;
        if (Math.abs(oAt - at) > TOL) return;
        const os = horiz ? [o.x0, o.x1] : [o.y0, o.y1];
        const p = Math.max(span[0], os[0]), q = Math.min(span[1], os[1]);
        if (q - p > 4) shared.push({ o, p, q });
      });
      // shared segments: build once (lower index)
      shared.forEach(({ o, p, q }) => {
        if (o.i < r.i) return;
        const l = linkOf(plan, r.name, o.name);
        const type = l ? l[2] : "wall";
        if (type === "open") return;
        if (type === "door") return doorway(horiz, at, p, q, l[4] || DOOR_W, l[3] ?? 0.5);
        if (type === "slide") return doorway(horiz, at, p, q, l[4] || 1.6, l[3] ?? 0.5, true);
        solid(horiz, at, p, q);
      });
      // exterior
      subtract(span, shared.map(({ p, q }) => [p, q])).forEach(([p, q]) => {
        if (out) return glazing(horiz, at, p, q, 1.1, true);
        if (r.glass.includes(s)) return glazing(horiz, at, p, q);
        if (plan.entry && plan.entry[0] === r.name && plan.entry[1] === s) return doorway(horiz, at, p, q, 1.0, plan.entry[2] ?? 0.5);
        solid(horiz, at, p, q);
      });
    });

    // furniture (reuses the dollhouse sets, scaled to the real room)
    const fn = F[r.kind];
    if (fn && w > 0.9 && d > 0.9) {
      const g = new THREE.Group();
      g.position.set(cxw, 0, czw);
      const long = w >= d;
      if (!long) g.rotation.y = Math.PI / 2;
      const lw = (long ? w : d) - 0.2, ld = (long ? d : w) - 0.2;
      try { fn(g, M, lw, ld); } catch (e) { /* tiny rooms */ }
      root.add(g);
    }
  });

  return { root, segs, geo };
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
