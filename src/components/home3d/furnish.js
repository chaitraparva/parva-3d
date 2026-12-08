// Furnishes each traced room with real models (Poly Haven / Khronos glTF) and
// detailed procedural pieces in scanned materials, placed against the right walls.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { planarUV, place } from "./walkAssets.js";

const TW = 0.08; // half wall thickness (inner face offset)

// rounded box with world-scale UVs, y = bottom
function rb(parent, mat, w, h, d, x, y, z, r = 0.02, seg = 3) {
  if (w <= 0 || h <= 0 || d <= 0) return null;
  const rr = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001);
  const g = rr > 0.004 ? new RoundedBoxGeometry(w, h, d, seg, rr) : new THREE.BoxGeometry(w, h, d);
  planarUV(g, x, z);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}
function cyl(parent, mat, r0, r1, h, x, y, z, seg = 32) {
  const g = new THREE.CylinderGeometry(r0, r1, h, seg); planarUV(g);
  const m = new THREE.Mesh(g, mat); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

export async function furnish(rooms, ctx) {
  const { root, M, toW, plan, out, segs, H } = ctx;
  const jobs = [];
  // collision rectangle in a frame's local coords
  const block = (f, u0, v0, u1, v1) => {
    root.updateMatrixWorld(true); f.updateMatrixWorld(true);
    const p = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => new THREE.Vector3(u, 0, v).applyMatrix4(f.matrixWorld));
    for (let i = 0; i < 4; i++) segs.push([p[i].x, p[i].z, p[(i + 1) % 4].x, p[(i + 1) % 4].z]);
  };
  const linkSides = (r) => {
    const s = new Set();
    for (const l of plan.links) {
      if (l[0] !== r.name && l[1] !== r.name) continue;
      const o = rooms.find((q) => q.name === (l[0] === r.name ? l[1] : l[0])); if (!o) continue;
      if (Math.abs(o.y1 - r.y0) < 10) s.add("T"); if (Math.abs(o.y0 - r.y1) < 10) s.add("B");
      if (Math.abs(o.x1 - r.x0) < 10) s.add("L"); if (Math.abs(o.x0 - r.x1) < 10) s.add("R");
    }
    if (plan.entry && plan.entry[0] === r.name) s.add(plan.entry[1]);
    // outdoor neighbours open up with sliders
    for (const o of rooms) if (out.has(o.kind) && o !== r) {
      if (Math.abs(o.y1 - r.y0) < 10 && o.x1 > r.x0 && o.x0 < r.x1) s.add("T"); if (Math.abs(o.y0 - r.y1) < 10 && o.x1 > r.x0 && o.x0 < r.x1) s.add("B");
      if (Math.abs(o.x1 - r.x0) < 10 && o.y1 > r.y0 && o.y0 < r.y1) s.add("L"); if (Math.abs(o.x0 - r.x1) < 10 && o.y1 > r.y0 && o.y0 < r.y1) s.add("R");
    }
    return s;
  };

  for (const r of rooms) {
    const [x0, z0] = toW(r.x0, r.y0), [x1, z1] = toW(r.x1, r.y1);
    const W = x1 - x0, D = z1 - z0;
    if (W < 0.9 || D < 0.9) continue;
    const busy = linkSides(r), glass = new Set(r.glass.split(""));
    const opp = { T: "B", B: "T", L: "R", R: "L" };
    const len = (s) => (s === "T" || s === "B" ? W : D), dep = (s) => (s === "T" || s === "B" ? D : W);
    const free = ["T", "B", "L", "R"].filter((s) => !busy.has(s) && !glass.has(s)).sort((a, b) => len(b) - len(a));
    // frame on side s: group whose +z points into the room, x along the wall, origin at the wall's inner face centre
    const frame = (s) => {
      const g = new THREE.Group();
      const c = { T: [(x0 + x1) / 2, z0 + TW, 0], B: [(x0 + x1) / 2, z1 - TW, Math.PI], L: [x0 + TW, (z0 + z1) / 2, Math.PI / 2], R: [x1 - TW, (z0 + z1) / 2, -Math.PI / 2] }[s];
      g.position.set(c[0], 0, c[1]); g.rotation.y = c[2]; root.add(g);
      g.userData = { L: len(s) - 2 * TW, D: dep(s) - 2 * TW };
      return g;
    };
    const pick = (...pref) => pref.find((s) => s && free.includes(s)) || free[0];
    const glassSide = ["T", "B", "L", "R"].find((s) => glass.has(s));
    const k = r.kind;

    if (k === "bed") {
      const big = Math.min(W, D) > 3.2, s = pick(glassSide && opp[glassSide], ...free);
      if (!s) continue;
      const f = frame(s), { L, D: DD } = f.userData;
      const bw = big ? 1.9 : Math.min(1.6, L - 1.2), bl = Math.min(2.15, DD - 1.0);
      // walnut feature wall behind the bed
      rb(f, M.walnut, Math.min(L, bw + 2.2), H - 0.02, 0.03, 0, 0, 0.015, 0.002);
      rb(f, M.velvet, bw + 0.3, 1.15, 0.1, 0, 0.32, 0.08, 0.04);                    // upholstered headboard
      rb(f, M.walnut, bw + 0.06, 0.24, bl, 0, 0.06, 0.13 + bl / 2, 0.01);          // plinth base
      rb(f, M.black, bw - 0.1, 0.07, bl - 0.1, 0, 0, 0.13 + bl / 2, 0.005);        // shadow gap
      rb(f, M.linen, bw, 0.24, bl - 0.02, 0, 0.3, 0.13 + bl / 2, 0.07);            // mattress + duvet
      rb(f, M.linen, bw + 0.04, 0.06, bl * 0.62, 0, 0.5, 0.13 + bl * 0.64, 0.03);  // folded duvet top
      rb(f, M.velvet, bw + 0.08, 0.05, 0.45, 0, 0.54, 0.13 + bl - 0.33, 0.02);     // throw
      const np = bw > 1.7 ? 2 : 1;
      for (let i = 0; i < np * 2; i++) { const px = (i - (np * 2 - 1) / 2) * (bw / (np * 2)); rb(f, i % 2 ? M.linen : M.white, bw / (np * 2) - 0.04, 0.16, 0.12, px, 0.54, 0.32, 0.06); }
      for (const sx of [-1, 1]) {
        const nx = sx * (bw / 2 + 0.38);
        if (Math.abs(nx) + 0.3 > L / 2) continue;
        rb(f, M.walnut, 0.5, 0.5, 0.42, nx, 0.12, 0.27, 0.01);                      // floating nightstand
        rb(f, M.brass, 0.18, 0.01, 0.01, nx, 0.4, 0.485, 0.002);
        cyl(f, M.porcelain, 0.07, 0.09, 0.32, nx, 0.62, 0.25);                       // lamp
        const shade = cyl(f, M.sheer, 0.16, 0.19, 0.24, nx, 0.92, 0.25); shade.material = M.lampShade || (M.lampShade = new THREE.MeshStandardMaterial({ color: "#f6efe2", emissive: "#ffcf8a", emissiveIntensity: 0.9, roughness: 0.9, side: THREE.DoubleSide }));
      }
      jobs.push(place(f, "standing_picture_frame_01", { x: bw / 2 + 0.38, z: 0.34, y: 0.62, h: 0.24, ry: -0.3 }));
      // rug under the foot of the bed
      if (DD > bl + 1.2) rb(f, M.wool, bw + 1.1, 0.012, 1.9, 0, 0, 0.13 + bl * 0.75, 0.005);
      block(f, -bw / 2 - 0.05, 0, bw / 2 + 0.05, 0.13 + bl);
      // wardrobe / bench on the opposite wall if it is free and the room is deep enough
      if (DD > bl + 2.0 && free.includes(opp[s])) {
        const f2 = frame(opp[s]);
        rb(f2, M.oak, Math.min(2.4, f2.userData.L - 0.8), 0.45, 0.42, 0, 0, 0.21, 0.02);
        jobs.push(place(f2, "potted_plant_02", { x: Math.min(2.4, f2.userData.L - 0.8) / 2 + 0.35, z: 0.35, h: 0.9 }));
      }
      if (big) jobs.push(place(frame(pick(...free.filter((x) => x !== s)) || s), "mid_century_lounge_chair", { x: 0, z: 0.7, h: 0.95, ry: 0 }).catch(() => {}));
    }

    else if (k === "living") {
      const tv = pick(glassSide ? null : null, ...free);
      if (tv) {
        const f = frame(tv), { L, D: DD } = f.userData;
        const pw = Math.min(L, 3.6);
        rb(f, M.walnut, pw, H - 0.02, 0.04, 0, 0, 0.02, 0.002);                      // walnut media wall
        rb(f, M.blackGlass, Math.min(1.65, pw - 0.6), 0.95, 0.03, 0, 1.0, 0.06, 0.004); // 75" TV
        jobs.push(place(f, "modern_wooden_cabinet", { x: 0, z: 0.3, w: Math.min(2.2, pw - 0.2) }));
        const sv = Math.min(DD - 0.6, 3.4);                                         // sofa distance
        const fs = new THREE.Group(); fs.position.set(0, 0, sv); fs.rotation.y = Math.PI; f.add(fs);
        jobs.push(place(fs, "GlamVelvetSofa", { x: 0, z: 0, w: Math.min(2.5, L - 1.4), ry: 0 }));
        rb(f, M.wool, Math.min(3.2, L - 0.6), 0.012, Math.min(2.4, sv - 0.5), 0, 0, sv - Math.min(2.4, sv - 0.5) / 2 - 0.25, 0.005);
        jobs.push(place(f, "coffee_table_round_01", { x: 0, z: sv - 1.25, w: 1.0 }));
        jobs.push(place(f, "GlassVaseFlowers", { x: 0.15, z: sv - 1.25, y: 0.42, h: 0.38 }));
        if (L > 4.2) {
          jobs.push(place(f, "mid_century_lounge_chair", { x: -Math.min(L / 2 - 0.7, 1.9), z: sv - 1.2, h: 0.95, ry: Math.PI / 2 }));
          jobs.push(place(f, "Ottoman_01", { x: Math.min(L / 2 - 0.6, 1.8), z: sv - 1.2, w: 0.7, ry: -Math.PI / 2 }));
        }
        jobs.push(place(f, "potted_plant_01", { x: L / 2 - 0.4, z: 0.45, h: 1.6 }));
        block(f, -1.25, sv - 0.95, 1.25, sv + 0.05);
        // dining zone in open-plan "Living & dining"
        if (/dining/i.test(r.name) && DD > 6.5) dining(f, 0, sv + 2.2, Math.min(2.4, L - 1.6));
      }
    }

    else if (k === "dining") {
      const f = frame(pick(...free) || "T"), { L, D: DD } = f.userData;
      dining(f, 0, DD / 2, Math.min(2.6, L - 1.4, DD - 1.6));
      if (free.length) rb(f, M.walnut, Math.min(2.2, L - 1), 0.8, 0.45, 0, 0, 0.225, 0.01);
    }

    else if (k === "kitchen") {
      const s = pick(...free); if (!s) continue;
      const f = frame(s), { L, D: DD } = f.userData;
      const run = L - 0.04;
      rb(f, M.oak, run, 0.86, 0.6, 0, 0.1, 0.3, 0.004);                             // base units
      rb(f, M.black, run, 0.1, 0.55, 0, 0, 0.27, 0.002);                            // recessed kick
      rb(f, M.marble, run, 0.03, 0.64, 0, 0.96, 0.32, 0.003);                       // marble top
      rb(f, M.marble, run, 0.62, 0.02, 0, 0.99, 0.01, 0.002);                       // marble splashback
      rb(f, M.walnut, run, 0.75, 0.36, 0, 1.75, 0.18, 0.004);                       // wall units
      rb(f, M.led, run - 0.1, 0.01, 0.02, 0, 1.745, 0.33, 0);                        // under-cabinet LED
      for (let i = -2; i <= 2; i++) rb(f, M.brass, 0.25, 0.012, 0.012, (run / 5) * i, 0.88, 0.605, 0.003);
      rb(f, M.blackGlass, 0.75, 0.012, 0.5, -run * 0.2, 0.99, 0.32, 0.004);         // induction hob
      rb(f, M.steel, 0.6, 0.02, 0.4, run * 0.22, 0.975, 0.32, 0.03);                // sink
      cyl(f, M.brass, 0.012, 0.012, 0.32, run * 0.22, 0.99, 0.08);
      if (L > 3.2) { rb(f, M.blackGlass, 0.6, 0.6, 0.02, -run * 0.2, 0.2, 0.605, 0.004); }
      block(f, -run / 2, 0, run / 2, 0.64);
      if (DD > 3.0 && L > 2.8) {                                                    // island with stools
        const iw = Math.min(2.6, L - 1.6), iv = Math.min(DD - 1.1, 1.75);
        rb(f, M.walnut, iw - 0.1, 0.88, 0.8, 0, 0.02, iv, 0.004);
        rb(f, M.marble, iw, 0.04, 1.0, 0, 0.9, iv, 0.004);
        rb(f, M.marble, 0.04, 0.9, 1.0, -iw / 2 + 0.02, 0, iv, 0.002); rb(f, M.marble, 0.04, 0.9, 1.0, iw / 2 - 0.02, 0, iv, 0.002);
        for (let i = 0; i < Math.floor(iw / 0.6); i++) stool(f, -iw / 2 + 0.45 + i * 0.6, iv + 0.75);
        for (const px of [-iw / 4, iw / 4]) pendant(f, px, iv);
        block(f, -iw / 2, iv - 0.5, iw / 2, iv + 0.5);
      }
    }

    else if (k === "bath" || k === "powder") {
      const s = pick(...free); if (!s) continue;
      const f = frame(s), { L, D: DD } = f.userData;
      const vw = Math.min(k === "bath" ? 1.6 : 0.9, L - 0.3);
      rb(f, M.walnut, vw, 0.42, 0.5, 0, 0.45, 0.25, 0.01);                          // floating vanity
      rb(f, M.marble, vw + 0.02, 0.03, 0.54, 0, 0.87, 0.27, 0.004);
      const nb = vw > 1.3 ? 2 : 1;
      for (let i = 0; i < nb; i++) {
        const bx = nb === 1 ? 0 : (i - 0.5) * vw * 0.5;
        cyl(f, M.porcelain, 0.2, 0.15, 0.14, bx, 0.9, 0.28, 40);
        cyl(f, M.brass, 0.012, 0.012, 0.28, bx, 0.9, 0.06);
        rb(f, M.brass, 0.02, 0.02, 0.14, bx, 1.16, 0.13, 0.005);
      }
      rb(f, M.mirror, vw, 0.95, 0.015, 0, 1.15, 0.01, 0.003);                       // backlit mirror
      rb(f, M.led, vw + 0.04, 0.99, 0.004, 0, 1.13, 0.0, 0);
      block(f, -vw / 2, 0, vw / 2, 0.55);
      const o = pick(...free.filter((x) => x !== s));
      if (o) { const f2 = frame(o); wc(f2, f2.userData.L / 2 - 0.45 > 0.4 ? f2.userData.L / 2 - 0.45 : 0); }
      if (k === "bath" && Math.max(W, D) > 2.6 && Math.min(W, D) > 1.6) {
        const tb = frame(opp[s]); if (free.includes(opp[s]) || !busy.has(opp[s])) tub(tb, 0, Math.min(1.75, tb.userData.L - 0.4));
      }
    }

    else if (k === "study") {
      const s = pick(glassSide ? null : null, ...free); if (!s) continue;
      const f = frame(s), { L } = f.userData;
      const dw = Math.min(1.8, L - 0.5);
      rb(f, M.walnut, dw, 0.045, 0.75, 0, 0.72, 0.42, 0.006);
      for (const sx of [-1, 1]) rb(f, M.steel, 0.03, 0.72, 0.7, sx * (dw / 2 - 0.05), 0, 0.42, 0.005);
      jobs.push(place(f, "modern_arm_chair_01", { x: 0, z: 1.15, h: 1.0, ry: Math.PI }));
      rb(f, M.walnut, Math.min(L - 0.2, 2.6), 0.03, 0.32, 0, 1.45, 0.16, 0.004);
      rb(f, M.walnut, Math.min(L - 0.2, 2.6), 0.03, 0.32, 0, 1.85, 0.16, 0.004);
      jobs.push(place(f, "ceramic_vase_03", { x: -dw / 2 + 0.2, z: 0.2, y: 1.48, h: 0.3 }));
      jobs.push(place(f, "hanging_picture_frame_02", { x: dw / 4, z: 0.05, y: 0.95, w: 0.7 }));
    }

    else if (k === "hall") {
      const s = pick(...free);
      if (!s || len(s) < 1.6 || dep(s) < 1.3) continue;
      const f = frame(s), { L } = f.userData;
      const cw = Math.min(1.6, L - 0.4);
      rb(f, M.walnut, cw, 0.08, 0.38, 0, 0.8, 0.19, 0.006);
      for (const sx of [-1, 1]) rb(f, M.brass, 0.03, 0.8, 0.3, sx * (cw / 2 - 0.08), 0, 0.19, 0.004);
      jobs.push(place(f, "ceramic_vase_01", { x: -cw / 4, z: 0.19, y: 0.88, h: 0.42 }));
      const m = cyl(f, M.mirror, 0.42, 0.42, 0.015, 0, 1.35, 0.02, 48); m.rotation.x = Math.PI / 2; m.position.y = 1.75;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.015, 12, 64), M.brass); ring.position.set(0, 1.75, 0.03); f.add(ring);
    }

    else if (k === "closet") {
      if (/W\/D|Laundry/.test(r.name)) {
        const s = pick(...free); if (!s) continue; const f = frame(s);
        for (const [y] of [[0], [0.86]]) { rb(f, M.white, 0.6, 0.84, 0.6, -0.35, y, 0.3, 0.02); const dr = cyl(f, M.blackGlass, 0.2, 0.2, 0.02, -0.35, 0, 0.61, 40); dr.rotation.x = Math.PI / 2; dr.position.y = y + 0.42; }
        rb(f, M.oak, Math.max(0.3, f.userData.L - 1.4), 0.9, 0.6, 0.35 + Math.max(0.3, f.userData.L - 1.4) / 2 - 0.3, 0, 0.3, 0.004);
        continue;
      }
      // dressing / store: floor-to-ceiling wardrobes on the free walls
      for (const s of free.slice(0, 2)) {
        const f = frame(s), L = f.userData.L - 0.1, n = Math.max(1, Math.round(L / 0.6));
        rb(f, M.walnut, L, H - 0.08, 0.6, 0, 0.04, 0.3, 0.003);
        for (let i = 0; i < n; i++) rb(f, M.brass, 0.014, 1.2, 0.014, -L / 2 + (L / n) * (i + 0.5) + (i % 2 ? -0.24 : 0.24) * (L / n / 0.6) * 0.4, 0.8, 0.61, 0.003);
        for (let i = 1; i < n; i++) rb(f, M.black, 0.006, H - 0.1, 0.004, -L / 2 + (L / n) * i, 0.05, 0.602, 0);
        block(f, -L / 2, 0, L / 2, 0.62);
      }
      if (/Dress/.test(r.name) && W > 1.6 && D > 1.6) jobs.push(place(frame(free[0] || "T"), "Ottoman_01", { x: 0, z: Math.min(W, D) / 2, w: 0.7 }));
    }

    else if (k === "balcony" || k === "deck") {
      const s = ["T", "B", "L", "R"].find((x) => busy.has(x)) || "T";
      const f = frame(s), { L, D: DD } = f.userData;
      if (DD < 1.4) continue;
      const n = Math.min(3, Math.floor((L - 1) / 1.1));
      for (let i = 0; i < n; i++) lounger(f, (i - (n - 1) / 2) * 1.1, Math.min(DD / 2 + 0.2, 1.4));
      jobs.push(place(f, "potted_plant_02", { x: L / 2 - 0.5, z: 0.45, h: 1.1 }));
      jobs.push(place(f, "potted_plant_02", { x: -L / 2 + 0.5, z: 0.45, h: 1.1 }));
    }

    else if (k === "garden") {
      const g = new THREE.PlaneGeometry(W - 0.6, D - 0.6); g.rotateX(-Math.PI / 2); planarUV(g);
      const m = new THREE.Mesh(g, M.green); m.position.set((x0 + x1) / 2, 0.01, (z0 + z1) / 2); m.receiveShadow = true; root.add(m);
    }

    // a ceiling pendant over dining tables etc. is added inside the helpers
  }

  function dining(f, u, v, tw) {
    tw = Math.max(1.4, tw);
    rb(f, M.marble, tw, 0.035, 1.0, u, 0.74, v, 0.008);
    rb(f, M.walnut, tw * 0.55, 0.7, 0.24, u, 0.04, v, 0.01);
    rb(f, M.walnut, tw * 0.6, 0.04, 0.6, u, 0, v, 0.01);
    const n = Math.max(2, Math.floor(tw / 0.62));
    for (let i = 0; i < n; i++) {
      const cx = u - tw / 2 + (tw / n) * (i + 0.5);
      jobs.push(place(f, "dining_chair_02", { x: cx, z: v - 0.68, h: 0.97, ry: 0 }));
      jobs.push(place(f, "dining_chair_02", { x: cx, z: v + 0.68, h: 0.97, ry: Math.PI }));
    }
    jobs.push(place(f, "GlassVaseFlowers", { x: u, z: v, y: 0.775, h: 0.4 }));
    pendant(f, u - tw / 4, v); pendant(f, u + tw / 4, v);
    block(f, u - tw / 2 - 0.1, v - 0.55, u + tw / 2 + 0.1, v + 0.55);
  }
  function pendant(f, u, v) {
    jobs.push(place(f, "modern_ceiling_lamp_01", { x: u, z: v, y: H - 1.15, h: 1.15 }).then((g) => {
      if (!g) return;
      g.traverse((o) => { if (o.isMesh && /glass|shade|bulb|globe/i.test(o.material.name + o.name)) { o.material = o.material.clone(); o.material.emissive = new THREE.Color("#ffd7a0"); o.material.emissiveIntensity = 1.4; } });
    }));
  }
  function stool(f, u, v) {
    cyl(f, M.brass, 0.18, 0.2, 0.02, u, 0, v); cyl(f, M.brass, 0.018, 0.018, 0.62, u, 0.02, v);
    rb(f, M.leather, 0.4, 0.08, 0.38, u, 0.64, v, 0.03); rb(f, M.leather, 0.4, 0.22, 0.06, u, 0.72, v + 0.17, 0.025);
  }
  function wc(f, u) {
    rb(f, M.marble, 0.8, H - 0.02, 0.18, u, 0, 0.09, 0.003);                          // marble-clad cistern wall
    rb(f, M.porcelain, 0.38, 0.32, 0.55, u, 0.32, 0.45, 0.12);
    rb(f, M.porcelain, 0.4, 0.03, 0.5, u, 0.64, 0.42, 0.06);
    rb(f, M.brass, 0.2, 0.12, 0.01, u, 1.05, 0.185, 0.005);
  }
  function tub(f, u, L) {
    const w = 0.8, v = 0.48;
    rb(f, M.porcelain, L, 0.06, w, u, 0, v, 0.03);
    rb(f, M.porcelain, L, 0.58, 0.07, u, 0, v - w / 2 + 0.035, 0.03); rb(f, M.porcelain, L, 0.58, 0.07, u, 0, v + w / 2 - 0.035, 0.03);
    rb(f, M.porcelain, 0.07, 0.58, w, u - L / 2 + 0.035, 0, v, 0.03); rb(f, M.porcelain, 0.07, 0.58, w, u + L / 2 - 0.035, 0, v, 0.03);
    const wg = new THREE.PlaneGeometry(L - 0.14, w - 0.14); wg.rotateX(-Math.PI / 2);
    const wm = new THREE.Mesh(wg, M.water); wm.position.set(u, 0.45, v); f.add(wm);
    cyl(f, M.brass, 0.018, 0.018, 0.95, u + L / 2 + 0.12, 0, v);
    rb(f, M.brass, 0.03, 0.03, 0.22, u + L / 2 + 0.12, 0.93, v - 0.1, 0.01);
    block(f, u - L / 2, v - w / 2, u + L / 2, v + w / 2);
  }
  function lounger(f, u, v) {
    rb(f, M.oak, 0.7, 0.3, 1.9, u, 0, v, 0.02);
    rb(f, M.linen, 0.66, 0.08, 1.4, u, 0.3, v + 0.22, 0.04);
    const back = rb(f, M.linen, 0.66, 0.08, 0.6, u, 0.3, v - 0.6, 0.04); if (back) { back.rotation.x = -0.75; back.position.y += 0.22; }
  }

  await Promise.all(jobs.map((j) => j && j.catch(() => null)));
}
