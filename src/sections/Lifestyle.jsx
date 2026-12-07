import { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "../lib/smooth.js";
import Img from "../components/Img.jsx";
import { Words } from "../components/Split.jsx";

// 10 — "Above the everyday." Terrace, friends, long afternoons.
export function Above() {
  const root = useRef(null);
  useGSAP(() => {
    gsap.fromTo(".above .img", { scale: 1.25, yPercent: -6 }, { scale: 1, yPercent: 6, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
    gsap.from(".above h2 .w > span", { yPercent: 110, stagger: 0.08, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 45%" } });
    gsap.from(".above .note", { opacity: 0, y: 30, duration: 1.2, scrollTrigger: { trigger: root.current, start: "top 35%" } });
  }, { scope: root });
  return (
    <section className="above pin" ref={root} data-chapter="05|Zanza">
      <div className="fill media"><Img k="poolburj" /></div>
      <div className="fill" style={{ background: "linear-gradient(0deg, rgba(0,0,0,.45), rgba(0,0,0,0) 55%)" }} />
      <h2><Words text={"Burj Khalifa,\n*at* *eye* *level.*"} /></h2>
      <div className="note">Zanza — Le Clubhouse, Levels 89–90.<br /><span className="it">360° over Dubai.</span></div>
    </section>
  );
}

// 11 — "For every generation."
export function Generation() {
  return (
    <section className="gen light" data-chapter="06|Families">
      <div style={{ gridColumn: "1 / 8" }}>
        <div className="eyebrow" style={{ color: "#8a8378" }}>06 — Families</div>
        <h2 style={{ marginTop: "1.4rem" }} data-reveal><Words text={"Room to grow up.\n*Ninety* *floors* *of* *it.*"} /></h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: "2rem", marginTop: "4rem", alignItems: "end" }}>
          <div className="media par" data-speed="0.1" style={{ aspectRatio: ".62" }} data-clip><Img k="arena_kids" className="par-img" /></div>
          <p className="ed-copy" style={{ color: "#6f695f", lineHeight: 1.75, fontSize: ".9rem" }} data-fade>
            <b style={{ display: "block", fontFamily: "var(--serif)", fontWeight: 400, fontStyle: "italic", fontSize: "1.7rem", color: "#1a1916", marginBottom: ".8rem", lineHeight: 1.15 }}>A trampoline park on Level 46.</b>
            A kids' cinema, an arcade, a pet park and a climbing wall at The Arena, and a central garden on The Terraza for slower afternoons.
          </p>
        </div>
      </div>
      <div className="media arch-img par" data-speed="-0.12" style={{ gridColumn: "8 / 13", aspectRatio: ".74", borderRadius: "999px", marginTop: "6rem" }} data-clip><Img k="terraza_outdoor" className="par-img" /></div>
    </section>
  );
}
