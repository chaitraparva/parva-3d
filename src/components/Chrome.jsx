import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gsap, ScrollTrigger, scrollToTarget, lockScroll } from "../lib/smooth.js";
import Img from "./Img.jsx";

const LINKS = [
  ["#residences", "The tower", "92 floors, 12 tiers — pick yours", "towerdusk"],
  ["#interiors", "Interiors", "Marble, timber and the skyline", "living"],
  ["#homes", "Homes", "1 – 5 BR, duplexes and sky villas", "dining"],
  ["#amenities", "Amenities", "Five worlds in the sky", "serena_deck"],
  ["#life", "A day at Avior", "Surf at six, dinner at ninety", "zanzadine"],
  ["#location", "Location", "Sheikh Zayed Road", "szrnight"],
  ["#payment", "Payment plans", "60/40 or 80/20", "balcony"],
  ["#contact", "Enquire", "Private presentations by appointment", "poolburj"],
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const go = (e, id) => { e.preventDefault(); setOpen(false); setTimeout(() => scrollToTarget(id), open ? 650 : 0); };
  return (
    <>
      <nav className="nav">
        <a href="#top" className="logo" onClick={(e) => go(e, "#top")}><span className="star">✦</span>Avior<small>by ACUBE · Dubai</small></a>
        <div className="right">
          <a href="#contact" className="pill magnetic" onClick={(e) => go(e, "#contact")}>Enquire <span>→</span></a>
          <button className="menu-btn magnetic" onClick={() => setOpen(true)} aria-label="Open menu"><i /><i /><span>Menu</span></button>
        </div>
      </nav>
      {createPortal(<Menu open={open} onClose={() => setOpen(false)} go={go} />, document.body)}
    </>
  );
}

function Menu({ open, onClose, go }) {
  const el = useRef(null);
  const [hover, setHover] = useState(0);
  useEffect(() => {
    const m = el.current;
    if (open) {
      lockScroll(true);
      gsap.set(m, { visibility: "visible" });
      gsap.timeline()
        .fromTo(m, { clipPath: "circle(0% at 96% 4%)" }, { clipPath: "circle(150% at 96% 4%)", duration: 1.1, ease: "expo.inOut" })
        .fromTo(m.querySelectorAll(".m-link .t"), { yPercent: 110 }, { yPercent: 0, stagger: 0.06, duration: 1, ease: "expo.out" }, 0.45)
        .fromTo(m.querySelectorAll(".m-foot > *, .m-prev"), { opacity: 0, y: 20 }, { opacity: 1, y: 0, stagger: 0.05, duration: 0.8 }, 0.6);
    } else if (m.style.visibility === "visible") {
      gsap.to(m, { clipPath: "circle(0% at 96% 4%)", duration: 0.8, ease: "expo.inOut", onComplete: () => { gsap.set(m, { visibility: "hidden" }); lockScroll(false); } });
    }
  }, [open]);
  useEffect(() => { const k = (e) => open && e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open]);

  return (
    <div className="menu" ref={el} style={{ visibility: "hidden" }} role="dialog" aria-modal="true">
      <button className="menu-close magnetic" onClick={onClose}>Close <span>✕</span></button>
      <ol className="m-links">
        {LINKS.map(([href, label, sub], i) => (
          <li key={href} className={`m-link ${hover === i ? "on" : ""}`} onMouseEnter={() => setHover(i)}>
            <a href={href} onClick={(e) => go(e, href)}>
              <em>{String(i + 1).padStart(2, "0")}</em>
              <span className="mask"><span className="t">{label}</span></span>
              <small>{sub}</small>
            </a>
          </li>
        ))}
      </ol>
      <div className="m-prev">
        {LINKS.map(([, , , img], i) => <div key={i} className={`media ${hover === i ? "on" : ""}`}><Img k={img} sizes="40vw" /></div>)}
      </div>
      <div className="m-foot">
        <span>ACUBE Developments · Dubai</span>
        <span>800 2283 · sales@acube.ae</span>
        <span>Instagram · LinkedIn</span>
      </div>
    </div>
  );
}

export function Progress() {
  const bar = useRef(null);
  useEffect(() => {
    const t = gsap.to(bar.current, { scaleY: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true } });
    return () => { t.scrollTrigger?.kill(); t.kill(); };
  }, []);
  return <div className="progress"><i ref={bar} /></div>;
}

export function Cursor() {
  const el = useRef(null);
  useEffect(() => {
    const c = el.current;
    const xTo = gsap.quickTo(c, "x", { duration: 0.45, ease: "power3" });
    const yTo = gsap.quickTo(c, "y", { duration: 0.45, ease: "power3" });
    let mag = null;
    const move = (e) => {
      xTo(e.clientX); yTo(e.clientY);
      // magnetic buttons
      const t = e.target.closest?.(".magnetic");
      if (t) {
        const r = t.getBoundingClientRect();
        gsap.to(t, { x: (e.clientX - (r.left + r.width / 2)) * 0.3, y: (e.clientY - (r.top + r.height / 2)) * 0.4, duration: 0.5, ease: "power3.out" });
        mag = t;
      } else if (mag) { gsap.to(mag, { x: 0, y: 0, duration: 0.8, ease: "elastic.out(1, .4)" }); mag = null; }
    };
    const over = (e) => {
      const t = e.target.closest?.("[data-cursor]");
      c.classList.toggle("big", !!t);
      c.classList.toggle("link", !t && !!e.target.closest?.("a, button"));
      if (t) c.querySelector("span").textContent = t.dataset.cursor;
    };
    gsap.set(c, { xPercent: -50, yPercent: -50 });
    addEventListener("mousemove", move);
    document.addEventListener("mouseover", over);
    return () => { removeEventListener("mousemove", move); document.removeEventListener("mouseover", over); };
  }, []);
  return <div className="cursor" ref={el} aria-hidden="true"><span>View</span></div>;
}

// Film grain — subtle, cinematic.
export function Grain() { return <div className="grain" aria-hidden="true" />; }

// Endless word strip whose speed and skew follow the scroll velocity.
export function Marquee({ words, tone = "dark" }) {
  const root = useRef(null);
  useEffect(() => {
    const track = root.current.querySelector(".mq-track");
    const loop = gsap.to(track, { xPercent: -50, repeat: -1, duration: 30, ease: "none" });
    const st = ScrollTrigger.create({
      trigger: root.current, start: "top bottom", end: "bottom top",
      onUpdate: (s) => {
        const v = s.getVelocity() / 400;
        const ts = (1 + Math.min(6, Math.abs(v))) * (v < 0 ? -1 : 1);
        gsap.to(loop, { timeScale: ts, duration: 0.3, overwrite: true, onComplete: () => gsap.to(loop, { timeScale: ts < 0 ? -1 : 1, duration: 1.2 }) });
        gsap.to(track, { skewX: gsap.utils.clamp(-8, 8, -v * 1.2), duration: 0.3, overwrite: true, onComplete: () => gsap.to(track, { skewX: 0, duration: 0.8 }) });
      },
    });
    return () => { loop.kill(); st.kill(); };
  }, []);
  const row = words.map((w, i) => <span key={i}>{w}<i>✦</i></span>);
  return (
    <div className={`marquee ${tone}`} ref={root} aria-hidden="true">
      <div className="mq-track">{row}{row}{row}{row}</div>
    </div>
  );
}

// Re-measure ScrollTrigger once fonts are in (layout changes).
export function useFontsRefresh() {
  useEffect(() => { document.fonts?.ready.then(() => ScrollTrigger.refresh()); }, []);
}

// Chapter marker — bottom-left: which part of the story you're in.
export function Chapter() {
  const [ch, setCh] = useState(null);
  useEffect(() => {
    let sts = [];
    const t = setTimeout(() => {
      sts = [...document.querySelectorAll("[data-chapter]")].map((el) => ScrollTrigger.create({
        trigger: el.closest(".pin-spacer") || el, start: "top 55%", end: "bottom 55%",
        onToggle: (s) => s.isActive && setCh(el.dataset.chapter.split("|")),
      }));
    }, 600);
    return () => { clearTimeout(t); sts.forEach((s) => s.kill()); };
  }, []);
  return (
    <div className={`chapter ${ch ? "" : "off"}`} aria-hidden="true">
      <b>{ch?.[0]}</b><i /><span className="nm"><span key={ch?.[1]}>{ch?.[1]}</span></span>
    </div>
  );
}

// Continuous flow — chapters hand over like a film edit: the scene darkens to black while still on screen,
// a title card for the next chapter appears in the dark, and the next scene fades up once it is fully in place.
// Black meets black, so no edge is ever visible. Two light sections in a row just scroll on naturally.
export function FlowStack() {
  useEffect(() => {
    let sts = [];
    const card = document.createElement("div");
    card.className = "ccard"; card.innerHTML = "<em></em><b></b><i></i>";
    document.body.appendChild(card);
    const t = setTimeout(() => {
      const main = document.querySelector("main");
      const items = [...main.children].map((c) => ({ box: c, el: c.classList.contains("pin-spacer") ? c.firstElementChild : c }));
      const lum = (el) => {
        const m = getComputedStyle(el).backgroundColor.match(/\d+(\.\d+)?/g);
        if (!m || (m[3] !== undefined && +m[3] === 0)) return 0;
        return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255;
      };
      const chap = (el) => (el.dataset.chapter || el.querySelector("[data-chapter]")?.dataset.chapter || "").split("|");
      items.forEach(({ el }) => {
        if (getComputedStyle(el).position === "static") el.style.position = "relative";
        const d = document.createElement("div"); d.className = "dip"; el.appendChild(d); el._dip = d; el._in = 0; el._out = 0;
      });
      const paint = (el) => { el._dip.style.opacity = Math.max(el._in, el._out).toFixed(3); };
      for (let i = 1; i < items.length; i++) {
        const prev = items[i - 1], next = items[i];
        const [n, name] = chap(next.el), [pn] = chap(prev.el);
        const titled = n && (n !== pn || name !== chap(prev.el)[1]);
        const bothScenes = prev.box.classList.contains("pin-spacer") && next.box.classList.contains("pin-spacer");
        if (!titled && !bothScenes) continue;                            // same chapter: just scroll on
        next.el._in = 1; paint(next.el);
        // 1 · current scene darkens while still on screen
        sts.push(ScrollTrigger.create({
          trigger: prev.box, start: "bottom 160%", end: "bottom bottom", scrub: true,
          onUpdate: (s) => { prev.el._out = Math.pow(s.progress, 1.3); paint(prev.el); },
          onLeaveBack: () => { prev.el._out = 0; paint(prev.el); },
        }));
        // 2 · in the dark: the next chapter's title card
        sts.push(ScrollTrigger.create({
          trigger: next.box, start: "top bottom", end: "top top", scrub: true,
          onUpdate: (s) => {
            if (true) return;                                      // no chapter words — the film carries the story
            const p = s.progress, o = Math.sin(Math.PI * Math.min(1, Math.max(0, (p - 0.08) / 0.84)));
            card.children[0].textContent = n; card.children[1].textContent = name;
            card.style.opacity = o.toFixed(3); card.style.setProperty("--p", p.toFixed(3));
          },
          onLeave: () => { card.style.opacity = 0; }, onLeaveBack: () => { card.style.opacity = 0; },
        }));
        // 3 · next scene fades up once it is in place
        sts.push(ScrollTrigger.create({
          trigger: next.box, start: "top top", end: "+=45%", scrub: true,
          onUpdate: (s) => { next.el._in = 1 - s.progress; paint(next.el); },
          onLeaveBack: () => { next.el._in = 1; paint(next.el); },
        }));
      }
      ScrollTrigger.refresh();
    }, 900);
    return () => { clearTimeout(t); sts.forEach((s) => s.kill()); card.remove(); };
  }, []);
  return null;
}

// Seamless edges: wherever two neighbouring sections have very different colours (a dark photo scene
// next to a cream section), the upper one melts into the lower one's colour instead of meeting it at a
// hard line. Pinned scenes melt over their last stretch of scroll; normal sections get a soft gradient.
// This only ever ADDS a gradient — it never hides a section, so nothing can get stuck dark.
export function Bleeds() {
  useEffect(() => {
    let sts = [], added = [];
    const t = setTimeout(() => {
      const main = document.querySelector("main");
      const items = [...main.children].map((c) => ({ box: c, el: c.classList.contains("pin-spacer") ? c.firstElementChild : c }));
      const rgb = (el) => {
        let e = el;
        while (e) { const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g); if (m && !(m[3] !== undefined && +m[3] === 0)) return m.slice(0, 3).map(Number); e = e.parentElement; }
        return [242, 237, 228];
      };
      const lum = (c) => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
      const isPhoto = (el) => !!el.querySelector(":scope > .fill.media, :scope > .media.fill, :scope > canvas, :scope > .zoomwrap, :scope > .stack");
      const tone = (el) => (isPhoto(el) ? 0.25 : lum(rgb(el)));
      const toneEnd = (el) => (el.classList.contains("day") ? 0.1 : tone(el));     // Day ends at night
      const NIGHT = "rgb(17,22,46)";
      const add = (el, css) => {
        if (getComputedStyle(el).position === "static") el.style.position = "relative";
        const d = document.createElement("div"); d.className = "bleed"; d.style.cssText = "position:absolute;left:0;right:0;pointer-events:none;z-index:6;" + css;
        el.appendChild(d); added.push(d); return d;
      };
      for (let i = 0; i < items.length - 1; i++) {
        const up = items[i], lo = items[i + 1];
        if (up.el.offsetHeight < innerHeight * 0.8 || lo.el.offsetHeight < innerHeight * 0.8) continue;   // thin strips keep their own edges
        if (Math.abs(toneEnd(up.el) - tone(lo.el)) < 0.3) continue;      // similar colours: nothing to hide
        const lc = `rgb(${rgb(lo.el).join(",")})`, uc = `rgb(${rgb(up.el).join(",")})`;
        if (toneEnd(up.el) < tone(lo.el)) {
          // dark → light: the dark scene melts into the light colour (like walking out into daylight)
          if (up.box.classList.contains("pin-spacer")) {
            const d = add(up.el, `inset:0;background:${lc};opacity:0;`);
            sts.push(ScrollTrigger.create({ trigger: up.box, start: "bottom 165%", end: "bottom bottom", scrub: true, onUpdate: (s) => { d.style.opacity = s.progress.toFixed(3); } }));
          } else add(up.el, `bottom:0;height:38vh;background:linear-gradient(180deg, rgba(0,0,0,0), ${lc});`);
        } else {
          // light → dark: the light section stays clean; the dark one rises out of the light colour
          const d = add(lo.el, `top:0;height:34vh;background:linear-gradient(0deg, rgba(0,0,0,0), ${uc});`);
          if (lo.box.classList.contains("pin-spacer"))   // pinned scene: let the haze lift as it settles
            sts.push(ScrollTrigger.create({ trigger: lo.box, start: "top 60%", end: "top top", scrub: true, onUpdate: (s) => { d.style.opacity = (1 - s.progress).toFixed(3); } }));
        }
      }
      ScrollTrigger.refresh();
    }, 1000);
    return () => { clearTimeout(t); sts.forEach((x) => x.kill()); added.forEach((d) => d.remove()); };
  }, []);
  return null;
}
