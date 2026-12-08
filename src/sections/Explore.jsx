import { useRef, useState, useEffect, lazy, Suspense } from "react";
import { createPortal } from "react-dom";
import { gsap, lockScroll } from "../lib/smooth.js";
import Img from "../components/Img.jsx";
import { PLANS, TIERS } from "../data/content.js";
const Home3D = lazy(() => import("../components/home3d/Home3D.jsx"));
const Walk3D = lazy(() => import("../components/home3d/Walk3D.jsx"));
import { WALK } from "../data/walkplans.js";

// Full-screen tier view: one tier of the tower — its homes (real plans) or its amenity world.
// Up / down walks through the tower tier by tier.
export function TierView({ tier, setTierId, onPick, unit }) {
  const el = useRef(null);
  const shown = useRef(false);
  const [shot, setShot] = useState(0);
  const idx = tier ? TIERS.findIndex((t) => t.id === tier.id) : -1;

  useEffect(() => {
    const m = el.current;
    setShot(0);
    if (tier && !shown.current) {
      shown.current = true; lockScroll(true);
      gsap.set(m, { visibility: "visible" });
      gsap.timeline()
        .fromTo(m, { clipPath: "inset(50% 0% 50% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "expo.inOut" })
        .fromTo(m.querySelectorAll(".tv-main > *"), { opacity: 0, y: 40 }, { opacity: 1, y: 0, stagger: 0.05, duration: 1, ease: "expo.out" }, 0.45)
        .fromTo(m.querySelectorAll(".fv-side > *"), { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: 0.05, duration: 0.8, ease: "power3.out" }, 0.5);
    } else if (tier && shown.current) {
      gsap.fromTo(m.querySelectorAll(".tv-main > *"), { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.05, duration: 0.7, ease: "power3.out" });
      gsap.fromTo(m.querySelector(".fv-num"), { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: "power3.out" });
    } else if (!tier && shown.current) {
      shown.current = false;
      gsap.to(m, { clipPath: "inset(50% 0% 50% 0%)", duration: 0.8, ease: "expo.inOut", onComplete: () => { gsap.set(m, { visibility: "hidden" }); lockScroll(false); } });
    }
  }, [tier?.id]);

  const step = (d) => { const n = idx + d; if (n >= 0 && n < TIERS.length) setTierId(TIERS[n].id); };
  useEffect(() => {
    const k = (e) => {
      if (!tier || unit) return;
      if (e.key === "Escape") setTierId(null);
      if (e.key === "ArrowUp") step(1);
      if (e.key === "ArrowDown") step(-1);
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [tier, unit]);

  return (
    <div className={`floor-view tier-view ${tier ? "k-" + tier.kind : ""}`} ref={el} style={{ visibility: "hidden" }} data-lenis-prevent>
      <div className="fv-side">
        <button className="eyebrow fv-back" onClick={() => setTierId(null)}>← Back to the tower</button>
        <div className="eyebrow muted">{tier?.count}</div>
        <div className="fv-num serif">{tier?.name}</div>
        <p className="tv-line">{tier?.line}</p>
        <div className="fv-step">
          <button onClick={() => step(1)} disabled={idx >= TIERS.length - 1}>↑ Up the tower</button>
          <button onClick={() => step(-1)} disabled={idx <= 0}>↓ Down</button>
        </div>
        {tier?.list && <ul className="tv-list">{tier.list.map((l) => <li key={l}>{l}</li>)}</ul>}
        {tier?.plans && <div className="fv-hover"><b>{tier.plans.length} home types</b><span>Tap a plan to open it</span></div>}
      </div>

      <div className="tv-main">
        {tier?.plans && tier.plans.map((k) => {
          const p = PLANS[k];
          return (
            <button key={k} className="tv-plan" onClick={() => onPick({ id: k, plan: k, tier: tier.id })} data-cursor="Open">
              <span className="pic"><img src={p.img} alt={`${p.title} floor plan`} loading="lazy" /></span>
              <span className="meta"><b>{p.title}</b><em>{p.type} · {p.size.toLocaleString("en-US")} sq ft</em></span>
            </button>
          );
        })}
        {tier?.imgs && (
          <div className="tv-gal">
            <div className="tv-hero media" key={tier.imgs[shot]}><Img k={tier.imgs[shot]} eager /></div>
            <div className="tv-thumbs">
              {tier.imgs.map((k, i) => (
                <button key={k} className={i === shot ? "on" : ""} onClick={() => setShot(i)}><Img k={k} sizes="12vw" /></button>
              ))}
            </div>
          </div>
        )}
        {tier?.kind === "base" && (
          <div className="tv-gal"><div className="tv-hero media"><Img k="szrnight" eager /></div></div>
        )}
      </div>

      <div className="fv-mini">
        {[...TIERS].reverse().map((t) => (
          <button key={t.id} className={t.id === tier?.id ? "on" : ""} onClick={() => setTierId(t.id)} title={t.name} style={{ "--c": t.color }} />
        ))}
      </div>
    </div>
  );
}

export function UnitModal({ unit, onClose }) {
  const el = useRef(null);
  const [is3d, set3d] = useState(false);
  const [walk, setWalk] = useState(false);
  const plan = unit ? PLANS[unit.plan] : null;
  const wp = plan ? WALK[plan.key] : null;
  const tier = unit ? TIERS.find((t) => t.id === unit.tier) : null;

  useEffect(() => {
    const m = el.current;
    if (unit) {
      set3d(false); setWalk(false);
      gsap.set(m, { visibility: "visible" });
      gsap.fromTo(m, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power2.out" });
      gsap.from(m.querySelectorAll(".side > *"), { opacity: 0, y: 24, stagger: 0.06, duration: 0.9, ease: "power3.out", delay: 0.2 });
    } else if (m.style.visibility === "visible") {
      gsap.to(m, { opacity: 0, duration: 0.5, onComplete: () => gsap.set(m, { visibility: "hidden" }) });
    }
  }, [unit]);

  useEffect(() => {
    if (!unit || is3d) return;
    const sheet = el.current.querySelector(".plan-sheet");
    if (sheet) gsap.fromTo(sheet, { rotateX: 40, y: 80, opacity: 0 }, { rotateX: 0, y: 0, opacity: 1, duration: 1.2, ease: "expo.out" });
  }, [is3d, unit]);

  useEffect(() => {
    const k = (e) => unit && !walk && e.key === "Escape" && onClose();
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [unit, onClose, walk]);

  return (
    <div className="unit-modal" ref={el} role="dialog" aria-modal="true" data-lenis-prevent>
      <button className="pill close" onClick={onClose}>Close ✕</button>
      <div className="side">
        <div className="crumb"><button onClick={onClose}>← Back to {tier?.name || "the tower"}</button></div>
        <h3>{plan?.title}</h3>
        <div className="type">{plan?.type}{tier ? ` · ${tier.name}` : ""}</div>
        <div className="specs">{plan?.specs.map(([a, b]) => <div key={a}><span>{a}</span><span>{b}</span></div>)}</div>
        <div className="actions">
          {wp && <button className="pill gold" onClick={() => setWalk(true)}>Walk inside in 3D <span>→</span></button>}
          <button className="pill" onClick={() => set3d((v) => !v)}>{is3d ? "View floor plan" : "3D overview"} <span>↻</span></button>
          <a className="pill" href="#contact" onClick={onClose}>Enquire <span>→</span></a>
        </div>
      </div>
      {walk && wp && createPortal(
        <Suspense fallback={<div className="walk"><div className="h3d-loading">Building your home…</div></div>}>
          <Walk3D plan={wp} img={plan.img} title={`${plan.title} · ${plan.type}`} onClose={() => setWalk(false)} />
        </Suspense>, document.body)}
      <div className="stage">
        {plan && is3d && (
          <div className="view3d">
            <Suspense fallback={<div className="h3d-loading">Building your home…</div>}>
              <Home3D key={unit.id} plan={plan} />
            </Suspense>
            <div className="h3d-hint">Indicative 3D massing · drag to look around</div>
          </div>
        )}
        {plan && !is3d && (
          <div className="plan-sheet">
            <img src={plan.img} alt={`${plan.title} — ${plan.type} floor plan`} />
            <div className="tag">{plan.type} · Floor plan from the AVIOR sales presentation</div>
          </div>
        )}
      </div>
    </div>
  );
}
