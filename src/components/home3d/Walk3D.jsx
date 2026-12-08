import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { N8AOPass } from "../../vendor/N8AO.js";
import gsap from "gsap";
import { buildWalk, levelsOf, walkMaterials } from "./buildWalk.js";
import { progress, quality } from "./walkAssets.js";

const EYE = 1.62, R = 0.28, SPEED = 2.2;

// First-person walk-through of a residence, built from its traced floor plan.
// Moving: real-time PBR with ambient occlusion. Standing still (desktop): the frame is
// path-traced in the background and fades in as a photoreal render at full resolution.
export default function Walk3D({ plan, img, title, onClose }) {
  const host = useRef(null);
  const api = useRef({});
  const [room, setRoom] = useState("");
  const [rooms, setRooms] = useState([]);
  const [mini, setMini] = useState(null);
  const [lv, setLv] = useState({ i: 0, n: 1, labels: [] });
  const [load, setLoad] = useState(0);
  const [ready, setReady] = useState(false);
  const [pt, setPt] = useState({ on: quality().tier > 0, samples: 0, state: "" });
  const marker = useRef(null);
  const stick = useRef(null);

  useEffect(() => {
    const el = host.current;
    const Q = quality();
    const W = () => el.clientWidth, Hh = () => el.clientHeight;
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(devicePixelRatio, Q.tier === 2 ? 2 : 1.5));
    renderer.setSize(W(), Hh());
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    RectAreaLightUniformsLib.init();

    const onProg = (f) => setLoad(f);
    progress.listeners.add(onProg);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#1c2533");
    scene.environmentIntensity = 0.6;
    import("three/examples/jsm/loaders/RGBELoader.js").then(({ RGBELoader }) => new RGBELoader().load("/walk/hdri/interior_1k.hdr", (t) => {
      t.mapping = THREE.EquirectangularReflectionMapping; scene.environment = t; ptDirty = true;
    }));
    scene.add(new THREE.HemisphereLight("#f3f6ff", "#b5aa9b", 0.45));
    // low golden-hour sun from over the Gulf
    const sun = new THREE.DirectionalLight("#ffd3a1", 2.6);
    sun.position.set(-30, 14, -8); sun.castShadow = true;
    sun.shadow.mapSize.setScalar(Q.tier === 2 ? 4096 : 2048);
    Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 });
    sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02; 
    scene.add(sun);

    const M = walkMaterials();
    const plans = levelsOf(plan);
    const built = plans.map((p) => buildWalk(p, M));
    let li = 0, { segs, geo } = built[0];
    scene.add(built[0].root);

    // soft ceiling light per room (area lights), for the current level only
    const areaLights = new THREE.Group(); scene.add(areaLights);
    const lightLevel = (b) => {
      areaLights.clear();
      b.lights.filter((l) => !l.out && l.w * l.d > 5).sort((a, c) => c.w * c.d - a.w * a.d).slice(0, 14).forEach((l) => {
        const [ix0, iz0, ix1, iz1] = l.inner;
        const ra = new THREE.RectAreaLight("#fffaf3", 3.4, Math.max(0.6, (ix1 - ix0) * 0.7), Math.max(0.6, (iz1 - iz0) * 0.7));
        ra.position.set(l.x, (plan.h || 3) - 0.02, l.z); ra.lookAt(l.x, 0, l.z); areaLights.add(ra);
      });
    };
    lightLevel(built[0]);

    // the view: Dubai at golden hour wrapped around the apartment, at this floor's height
    const tex = new THREE.TextureLoader().load(Q.tier === 2 ? "/img/dubaidusk-3840.jpg" : "/img/dubaidusk-2400.jpg", () => (ptDirty = true));
    tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.MirroredRepeatWrapping; tex.repeat.set(3, 1); tex.anisotropy = 8;
    const sky = new THREE.Mesh(new THREE.CylinderGeometry(90, 90, 110, 96, 1, true),
      new THREE.MeshStandardMaterial({ color: "#000", emissive: "#fff", emissiveMap: tex, emissiveIntensity: 1.25, side: THREE.BackSide, roughness: 1 }));
    sky.position.y = -12; scene.add(sky);
    const below = new THREE.Mesh(new THREE.CircleGeometry(90, 48), new THREE.MeshBasicMaterial({ color: "#3c3530" }));
    below.rotation.x = -Math.PI / 2; below.position.y = -67; scene.add(below);

    const camera = new THREE.PerspectiveCamera(70, W() / Hh(), 0.05, 400);
    const pos = new THREE.Vector3();
    let yaw = 0, pitch = -0.04;

    // post: ambient occlusion + a touch of bloom on the lights
    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: Q.tier ? 4 : 0 }));
    const ao = new N8AOPass(scene, camera, W(), Hh());
    Object.assign(ao.configuration, { aoRadius: 0.9, distanceFalloff: 0.35, intensity: 2.4, aoSamples: Q.tier ? 16 : 8, denoiseSamples: Q.tier ? 8 : 4, halfRes: Q.tier === 0, gammaCorrection: false, screenSpaceRadius: false });
    composer.addPass(ao);
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(W(), Hh()), 0.22, 0.6, 0.92));
    composer.addPass(new OutputPass());
    composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(W(), Hh());

    const roomAt = (x, z) => {
      const [px, py] = geo.toP(x, z);
      return geo.rooms.find((r) => px >= r.x0 && px <= r.x1 && py >= r.y0 && py <= r.y1);
    };
    const centre = (r) => geo.toW((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2);

    const sp = plan.start || [];
    if (sp.length) { const [x, z] = geo.toW(sp[0], sp[1]); pos.set(x, EYE, z); yaw = ((sp[2] || 0) * Math.PI) / 180; }
    else { const [x, z] = centre(geo.rooms[0]); pos.set(x, EYE, z); }

    const collide = () => {
      for (let it = 0; it < 3; it++) for (const [ax, az, bx, bz] of segs) {
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        let t = ((pos.x - ax) * dx + (pos.z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
        const qx = ax + t * dx, qz = az + t * dz, ex = pos.x - qx, ez = pos.z - qz, dd = Math.hypot(ex, ez);
        if (dd < R && dd > 1e-6) { pos.x = qx + (ex / dd) * R; pos.z = qz + (ez / dd) * R; }
      }
    };

    // ---- path tracer (desktop) -------------------------------------------
    let tracer = null, ptDirty = true, ptBuilding = false, lastMove = performance.now(), ptOn = Q.tier > 0 && !/[?&]pt=0/.test(location.search), lastSamples = -1;
    api.current.photoreal = (v) => { ptOn = v; setPt((s) => ({ ...s, on: v, samples: 0 })); lastMove = performance.now(); };
    const ensureTracer = async () => {
      if (tracer || Q.tier === 0) return;
      const { WebGLPathTracer } = await import("three-gpu-pathtracer");
      tracer = new WebGLPathTracer(renderer);
      tracer.tiles.set(2, 2);
      tracer.minSamples = 3; tracer.fadeDuration = 700; tracer.renderDelay = 0;
      tracer.textureSize.set(1024, 1024);
      tracer.filterGlossyFactor = 0.5;
      tracer.renderScale = 1;
      tracer.rasterizeSceneCallback = () => composer.render();
    };
    const buildTracer = async () => {
      if (ptBuilding || !tracer) return;
      ptBuilding = true; ptDirty = false;
      setPt((s) => ({ ...s, state: "preparing" }));
      try { await tracer.setSceneAsync(scene, camera); } catch (e) { console.warn("pathtracer", e); tracer = null; }
      ptBuilding = false;
      setPt((s) => ({ ...s, state: "" }));
    };

    // input
    const keys = new Set();
    const kd = (e) => { if (/^(Arrow|Key[WASDQE])/.test(e.code)) { keys.add(e.code); e.preventDefault(); } if (e.code === "Escape") onClose?.(); };
    const ku = (e) => keys.delete(e.code);
    addEventListener("keydown", kd); addEventListener("keyup", ku);
    let drag = null;
    const cv = renderer.domElement;
    cv.style.touchAction = "none";
    const pd = (e) => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; cv.setPointerCapture(e.pointerId); tw?.kill(); };
    const pm = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const s = e.pointerType === "touch" ? 0.006 : 0.0042;
      yaw += (e.clientX - drag.x) * s; pitch = Math.max(-1.1, Math.min(1.0, pitch + (e.clientY - drag.y) * s));
      drag.x = e.clientX; drag.y = e.clientY; lastMove = performance.now();
    };
    const pu = () => (drag = null);
    cv.addEventListener("pointerdown", pd); cv.addEventListener("pointermove", pm); cv.addEventListener("pointerup", pu); cv.addEventListener("pointercancel", pu);
    const wh = (e) => { e.preventDefault(); const f = -e.deltaY * 0.004; pos.x -= Math.sin(yaw) * f; pos.z -= Math.cos(yaw) * f; collide(); lastMove = performance.now(); };
    cv.addEventListener("wheel", wh, { passive: false });

    const joy = { x: 0, y: 0, id: null };
    const st = stick.current;
    const jd = (e) => { joy.id = e.pointerId; st.setPointerCapture(e.pointerId); jm(e); };
    const jm = (e) => {
      if (joy.id !== e.pointerId) return;
      const r = st.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = r.width / 2;
      const l = Math.min(1, Math.hypot(dx, dy) / m), a = Math.atan2(dy, dx);
      joy.x = Math.cos(a) * l; joy.y = Math.sin(a) * l;
      st.style.setProperty("--jx", `${joy.x * m * 0.6}px`); st.style.setProperty("--jy", `${joy.y * m * 0.6}px`);
    };
    const ju = () => { joy.id = null; joy.x = joy.y = 0; st.style.setProperty("--jx", "0px"); st.style.setProperty("--jy", "0px"); };
    st.addEventListener("pointerdown", jd); st.addEventListener("pointermove", jm); st.addEventListener("pointerup", ju); st.addEventListener("pointercancel", ju);

    let tw = null;
    api.current.go = (name) => {
      const r = geo.rooms.find((q) => q.name === name); if (!r) return;
      const [x, z] = centre(r);
      const w = (r.x1 - r.x0) * geo.k, d = (r.y1 - r.y0) * geo.k;
      const long = w >= d, off = (long ? w : d) * 0.32;
      const c1 = long ? [x - off, z] : [x, z - off], c2 = long ? [x + off, z] : [x, z + off];
      const pick = Math.hypot(c1[0] - pos.x, c1[1] - pos.z) <= Math.hypot(c2[0] - pos.x, c2[1] - pos.z) ? c1 : c2;
      const from = new THREE.Vector3(pick[0], EYE, pick[1]);
      const ty = Math.atan2(-(x - from.x), -(z - from.z));
      let dy = ty - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const o = { x: pos.x, z: pos.z, yaw, pitch };
      tw?.kill();
      tw = gsap.to(o, { x: from.x, z: from.z, yaw: yaw + dy, pitch: -0.05, duration: 1.6, ease: "power2.inOut",
        onUpdate: () => { pos.x = o.x; pos.z = o.z; yaw = o.yaw; pitch = o.pitch; lastMove = performance.now(); } });
    };

    const showLevel = (i) => {
      scene.remove(built[li].root); li = i; scene.add(built[li].root);
      ({ segs, geo } = built[li]);
      lightLevel(built[li]);
      setRooms(geo.rooms.map((r) => r.name));
      setMini({ bbox: geo.bbox });
      setLv({ i, n: built.length, labels: plans.map((p) => p.label) });
      ptDirty = true;
    };
    api.current.level = (i) => {
      if (i === li || !built[i]) return;
      tw?.kill(); showLevel(i);
      const nm = plan.stairs?.[i], r = geo.rooms.find((q) => q.name === nm) || geo.rooms[0];
      const [x, z] = centre(r); pos.set(x, EYE, z); collide();
      curRoom = ""; lastMove = performance.now(); gsap.fromTo(el, { opacity: 0.2 }, { opacity: 1, duration: 0.6 });
    };
    let curRoom = "";
    showLevel(0);

    let alive = true;
    Promise.all(built.map((b) => b.ready)).then(() => {
      if (!alive) return;
      // furniture collision boxes were added to segs during furnishing
      ({ segs } = built[li]);
      setReady(true); ptDirty = true; renderer.shadowMap.needsUpdate = true;
      ensureTracer().then(() => (ptDirty = true));
    });

    let last = performance.now(), raf;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      let f = 0, s = 0;
      if (keys.has("KeyW") || keys.has("ArrowUp")) f += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) f -= 1;
      if (keys.has("KeyA")) s -= 1;
      if (keys.has("KeyD")) s += 1;
      if (keys.has("ArrowLeft") || keys.has("KeyQ")) { yaw += 1.8 * dt; lastMove = now; }
      if (keys.has("ArrowRight") || keys.has("KeyE")) { yaw -= 1.8 * dt; lastMove = now; }
      f += -joy.y; s += joy.x;
      if (f || s) {
        tw?.kill();
        const sp2 = SPEED * dt * (keys.has("ShiftLeft") ? 1.7 : 1);
        pos.x += (-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp2;
        pos.z += (-Math.cos(yaw) * f - Math.sin(yaw) * s) * sp2;
        collide(); lastMove = now;
      }
      camera.position.copy(pos);
      camera.rotation.set(pitch, yaw, 0, "YXZ");
      camera.updateMatrixWorld();

      const still = now - lastMove > 450;
      if (tracer && ptOn && still && ready0()) {
        if (ptDirty && !ptBuilding) buildTracer();
        if (!ptBuilding && !ptDirty) {
          if (lastSamples < 0) { tracer.updateCamera(); lastSamples = 0; }
          tracer.renderSample();
          const sN = Math.floor(tracer.samples);
          if (sN !== lastSamples && (sN % 4 === 0 || sN < 4)) setPt((p2) => ({ ...p2, samples: sN }));
          lastSamples = sN;
        } else composer.render();
      } else {
        if (lastSamples !== -1) { lastSamples = -1; setPt((p2) => (p2.samples ? { ...p2, samples: 0 } : p2)); }
        composer.render();
      }

      const r = roomAt(pos.x, pos.z), nm = r ? r.name : curRoom;
      if (nm !== curRoom) { curRoom = nm; setRoom(nm); }
      if (marker.current) {
        const [px, py] = geo.toP(pos.x, pos.z);
        marker.current.style.setProperty("--mx", px); marker.current.style.setProperty("--my", py);
        marker.current.style.setProperty("--mr", `${-yaw}rad`);
      }
      raf = requestAnimationFrame(tick);
    };
    let isReady = false; const ready0 = () => isReady;
    built.forEach((b) => b.ready.then(() => (isReady = true)));
    raf = requestAnimationFrame(tick);
    gsap.from(el, { opacity: 0, duration: 0.8 });

    const onResize = () => {
      renderer.setSize(W(), Hh()); composer.setSize(W(), Hh()); ao.setSize?.(W(), Hh());
      camera.aspect = W() / Hh(); camera.updateProjectionMatrix(); lastMove = performance.now(); lastSamples = -1;
    };
    const ro = new ResizeObserver(onResize); ro.observe(el);

    return () => {
      alive = false;
      cancelAnimationFrame(raf); ro.disconnect(); tw?.kill();
      progress.listeners.delete(onProg);
      removeEventListener("keydown", kd); removeEventListener("keyup", ku);
      tracer?.dispose?.(); composer.dispose?.(); renderer.dispose(); tex.dispose();
      scene.traverse((o) => { o.geometry?.dispose?.(); });
      el.innerHTML = "";
    };
  }, [plan]);

  const pad = 30;
  let mm = null;
  if (mini && img) {
    const [x0, y0, x1, y1] = mini.bbox, bw = x1 - x0 + pad * 2, bh = y1 - y0 + pad * 2;
    mm = { bw, bh, x0: x0 - pad, y0: y0 - pad };
  }

  return (
    <div className="walk">
      <div className="walk-gl" ref={host} />
      {!ready && (
        <div className="walk-load"><span>Furnishing the residence</span><i style={{ "--p": Math.round(load * 100) + "%" }} /><b>{Math.round(load * 100)}%</b></div>
      )}
      <div className="walk-top">
        <div className="walk-title"><span>{title}{lv.n > 1 ? ` · ${lv.labels[lv.i]}` : ""}</span><b>{room || "—"}</b></div>
        <div className="walk-actions">
          {quality().tier > 0 && (
            <button className={`pill ${pt.on ? "gold" : ""}`} onClick={() => api.current.photoreal?.(!pt.on)} title="Stand still to render the view photoreal">
              {pt.on ? (pt.state === "preparing" ? "Photoreal · preparing…" : pt.samples ? `Photoreal · ${pt.samples} passes` : "Photoreal · on") : "Photoreal · off"}
            </button>
          )}
          <button className="pill" onClick={onClose}>Exit ✕</button>
        </div>
      </div>
      {mm && (
        <div className="walk-map" style={{ aspectRatio: `${mm.bw} / ${mm.bh}` }}>
          <div className="walk-map-in" style={{ "--bw": mm.bw, "--bh": mm.bh, "--x0": mm.x0, "--y0": mm.y0 }}>
            <img src={img} alt="" />
            <i ref={marker} className="walk-me" />
          </div>
        </div>
      )}
      <div className="walk-rooms" data-lenis-prevent>
        {lv.n > 1 && lv.labels.map((l, i) => i !== lv.i && <button key={l} className="lvl" onClick={() => api.current.level?.(i)}>{i > lv.i ? "↑ " : "↓ "}{l}</button>)}
        {rooms.map((n) => <button key={n} className={n === room ? "on" : ""} onClick={() => api.current.go?.(n)}>{n}</button>)}
      </div>
      <div className="walk-stick" ref={stick}><i /></div>
      <div className="walk-hint">
        <span className="d">W A S D to walk · drag to look · stand still for a photoreal render</span>
        <span className="m">Left pad to walk · drag to look</span>
      </div>
    </div>
  );
}
