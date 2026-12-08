import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import gsap from "gsap";
import { buildWalk, levelsOf } from "./buildWalk.js";

const EYE = 1.62, R = 0.28, SPEED = 2.4;

// First-person walk-through of a residence, built from its traced floor plan.
// Desktop: WASD / arrow keys to walk, drag to look. Phone: left joystick to walk, drag to look.
export default function Walk3D({ plan, img, title, onClose }) {
  const host = useRef(null);
  const api = useRef({});
  const [room, setRoom] = useState("");
  const [rooms, setRooms] = useState([]);
  const [mini, setMini] = useState(null);
  const [lv, setLv] = useState({ i: 0, n: 1, labels: [] });
  const marker = useRef(null);
  const stick = useRef(null);

  useEffect(() => {
    const el = host.current;
    const W = () => el.clientWidth, Hh = () => el.clientHeight;
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(W(), Hh());
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#8aa3c2");
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.add(new THREE.HemisphereLight("#fff8ee", "#b9a58c", 0.9));
    const sun = new THREE.DirectionalLight("#ffe2b8", 2.2);
    sun.position.set(-14, 18, 12); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    scene.add(sun);

    const plans = levelsOf(plan);
    const built = plans.map((p) => { const b = buildWalk(p); b.root.visible = false; scene.add(b.root); return b; });
    let li = 0, { segs, geo } = built[0];
    built[0].root.visible = true;

    // the view: Dubai at golden hour wrapped around the apartment, seen from ~150 m up
    const tex = new THREE.TextureLoader().load(innerWidth > 1200 ? "/img/dubaidusk-3840.jpg" : "/img/dubaidusk-2400.jpg");
    tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.MirroredRepeatWrapping; tex.repeat.set(3, 1);
    const sky = new THREE.Mesh(new THREE.CylinderGeometry(90, 90, 110, 64, 1, true), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false }));
    sky.position.y = -12; scene.add(sky);
    const below = new THREE.Mesh(new THREE.CircleGeometry(90, 48), new THREE.MeshBasicMaterial({ color: "#6d6153" }));
    below.rotation.x = -Math.PI / 2; below.position.y = -67; scene.add(below);

    const camera = new THREE.PerspectiveCamera(72, W() / Hh(), 0.05, 400);
    const pos = new THREE.Vector3();
    let yaw = 0, pitch = -0.04;

    const roomAt = (x, z) => {
      const [px, py] = geo.toP(x, z);
      return geo.rooms.find((r) => px >= r.x0 && px <= r.x1 && py >= r.y0 && py <= r.y1);
    };
    const centre = (r) => geo.toW((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2);

    // spawn
    const sp = plan.start || [];
    if (sp.length) { const [x, z] = geo.toW(sp[0], sp[1]); pos.set(x, EYE, z); yaw = ((sp[2] || 0) * Math.PI) / 180; }
    else { const [x, z] = centre(geo.rooms[0]); pos.set(x, EYE, z); }

    // collision against wall segments
    const collide = () => {
      for (let it = 0; it < 3; it++) for (const [ax, az, bx, bz] of segs) {
        const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
        let t = ((pos.x - ax) * dx + (pos.z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
        const qx = ax + t * dx, qz = az + t * dz, ex = pos.x - qx, ez = pos.z - qz, dd = Math.hypot(ex, ez);
        if (dd < R && dd > 1e-6) { pos.x = qx + (ex / dd) * R; pos.z = qz + (ez / dd) * R; }
      }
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
      drag.x = e.clientX; drag.y = e.clientY;
    };
    const pu = () => (drag = null);
    cv.addEventListener("pointerdown", pd); cv.addEventListener("pointermove", pm); cv.addEventListener("pointerup", pu); cv.addEventListener("pointercancel", pu);
    // wheel = walk forward/back (trackpads)
    const wh = (e) => { e.preventDefault(); const f = -e.deltaY * 0.004; pos.x -= Math.sin(yaw) * f; pos.z -= Math.cos(yaw) * f; collide(); };
    cv.addEventListener("wheel", wh, { passive: false });

    // joystick (phones)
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

    // glide to a room
    let tw = null;
    api.current.go = (name) => {
      const r = geo.rooms.find((q) => q.name === name); if (!r) return;
      const [x, z] = centre(r);
      const w = (r.x1 - r.x0) * geo.k, d = (r.y1 - r.y0) * geo.k;
      // stand at one end of the room's long axis (the end nearer to you), looking across it
      const long = w >= d, off = (long ? w : d) * 0.3;
      const c1 = long ? [x - off, z] : [x, z - off], c2 = long ? [x + off, z] : [x, z + off];
      const pick = Math.hypot(c1[0] - pos.x, c1[1] - pos.z) <= Math.hypot(c2[0] - pos.x, c2[1] - pos.z) ? c1 : c2;
      const from = new THREE.Vector3(pick[0], EYE, pick[1]);
      const ty = Math.atan2(-(x - from.x), -(z - from.z));
      let dy = ty - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const o = { x: pos.x, z: pos.z, yaw, pitch };
      tw?.kill();
      tw = gsap.to(o, { x: from.x, z: from.z, yaw: yaw + dy, pitch: -0.05, duration: 1.6, ease: "power2.inOut",
        onUpdate: () => { pos.x = o.x; pos.z = o.z; yaw = o.yaw; pitch = o.pitch; } });
    };

    // switch floors (duplexes / villas): arrive at the top or foot of the stairs
    const showLevel = (i) => {
      built[li].root.visible = false; li = i; built[li].root.visible = true;
      ({ segs, geo } = built[li]);
      setRooms(geo.rooms.map((r) => r.name));
      setMini({ bbox: geo.bbox });
      setLv({ i, n: built.length, labels: plans.map((p) => p.label) });
    };
    api.current.level = (i) => {
      if (i === li || !built[i]) return;
      tw?.kill(); showLevel(i);
      const nm = plan.stairs?.[i], r = geo.rooms.find((q) => q.name === nm) || geo.rooms[0];
      const [x, z] = centre(r); pos.set(x, EYE, z); collide();
      curRoom = ""; gsap.fromTo(el, { opacity: 0.2 }, { opacity: 1, duration: 0.6 });
    };
    let curRoom = "";
    showLevel(0);

    let last = performance.now(), raf;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      let f = 0, s = 0;
      if (keys.has("KeyW") || keys.has("ArrowUp")) f += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) f -= 1;
      if (keys.has("KeyA")) s -= 1;
      if (keys.has("KeyD")) s += 1;
      if (keys.has("ArrowLeft") || keys.has("KeyQ")) yaw += 1.8 * dt;
      if (keys.has("ArrowRight") || keys.has("KeyE")) yaw -= 1.8 * dt;
      f += -joy.y; s += joy.x;
      if (f || s) {
        tw?.kill();
        const sp = SPEED * dt * (keys.has("ShiftLeft") ? 1.7 : 1);
        pos.x += (-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp;
        pos.z += (-Math.cos(yaw) * f - Math.sin(yaw) * s) * sp;
        collide();
      }
      camera.position.copy(pos);
      camera.rotation.set(pitch, yaw, 0, "YXZ");
      renderer.render(scene, camera);
      // HUD
      const r = roomAt(pos.x, pos.z), nm = r ? r.name : curRoom;
      if (nm !== curRoom) { curRoom = nm; setRoom(nm); }
      if (marker.current) {
        const [px, py] = geo.toP(pos.x, pos.z);
        marker.current.style.setProperty("--mx", px); marker.current.style.setProperty("--my", py);
        marker.current.style.setProperty("--mr", `${-yaw}rad`);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    // intro: open the door and step in
    gsap.from(el, { opacity: 0, duration: 0.8 });

    const onResize = () => { renderer.setSize(W(), Hh()); camera.aspect = W() / Hh(); camera.updateProjectionMatrix(); };
    const ro = new ResizeObserver(onResize); ro.observe(el);

    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); tw?.kill();
      removeEventListener("keydown", kd); removeEventListener("keyup", ku);
      renderer.dispose(); pmrem.dispose(); tex.dispose();
      scene.traverse((o) => { o.geometry?.dispose?.(); });
      el.innerHTML = "";
    };
  }, [plan]);

  // mini-map: the real floor plan, cropped to the apartment, with a "you are here" marker
  const pad = 30;
  let mm = null;
  if (mini && img) {
    const [x0, y0, x1, y1] = mini.bbox, bw = x1 - x0 + pad * 2, bh = y1 - y0 + pad * 2;
    mm = { bw, bh, x0: x0 - pad, y0: y0 - pad };
  }

  return (
    <div className="walk">
      <div className="walk-gl" ref={host} />
      <div className="walk-top">
        <div className="walk-title"><span>{title}{lv.n > 1 ? ` · ${lv.labels[lv.i]}` : ""}</span><b>{room || "—"}</b></div>
        <button className="pill" onClick={onClose}>Exit walk-through ✕</button>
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
        <span className="d">W A S D / arrows to walk · drag to look · click a room to go there</span>
        <span className="m">Left pad to walk · drag to look</span>
      </div>
    </div>
  );
}
