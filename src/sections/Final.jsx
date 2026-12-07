import { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "../lib/smooth.js";
import Img from "../components/Img.jsx";
import { Words } from "../components/Split.jsx";
import { PLANS, REACH, BRAND, MIX, PAYMENT, DEVELOPER } from "../data/content.js";

// 13 — Kitchen: "Italian. Intuitive. Open."
export function Kitchen() {
  return (
    <section className="kit light" data-chapter="03|Interiors">
      <div className="sticky">
        <div className="media" style={{ aspectRatio: ".9" }} data-clip><Img k="dining" className="par-img" /></div>
        <p className="small muted" style={{ marginTop: "1rem" }}>Dining, with Sheikh Zayed Road below.</p>
      </div>
      <div className="words">
        <div><h3 data-reveal><Words text={"Crafted"} /></h3><p data-fade>Marble, warm timber and brushed bronze, chosen to age well.</p></div>
        <div><h3 data-reveal><Words text={"*Considered*"} /></h3><p data-fade>Open kitchens, separate maid's rooms in the larger homes, storage everywhere.</p></div>
        <div><h3 data-reveal><Words text={"Connected"} /></h3><p data-fade>Floor-to-ceiling glass and long balconies facing the Gulf or Burj Khalifa.</p></div>
      </div>
    </section>
  );
}

// 14 — Community band + "Everything, within reach."
export function Reach() {
  return (
    <>
      <section className="band" data-chapter="07|Location">
        <div className="serif">On Sheikh Zayed Road.<br /><span className="it">Minutes from everything.</span></div>
        <div data-fade><b>4 min</b><span>Business Bay</span></div>
        <div data-fade><b>6 min</b><span>Burj Khalifa</span></div>
        <div data-fade><b>8 min</b><span>DIFC</span></div>
        <div data-fade><b>15 min</b><span>DXB Airport</span></div>
      </section>
      <section className="reach light" id="location" data-chapter="07|Location">
        <div className="eyebrow" style={{ color: "#8a8378" }}>07 — Location</div>
        <h2 style={{ marginTop: "1.4rem" }} data-reveal><Words text={"The heart\n*of* *Dubai.*"} /></h2>
        <ol>{REACH.map(([n, name, t]) => <li key={n} data-fade><span>{n}</span><b>{name}</b><em>{t}</em></li>)}</ol>
      </section>
    </>
  );
}

// 15 — Configurations: a pinned, scroll-driven run through every home type, real plans crossfading.
const CONF = [
  ["1br-a", MIX[0]], ["2br-b", MIX[1]], ["3br-b", MIX[2]], ["4br", MIX[3]], ["5br-a", MIX[4]], ["dx-4br", MIX[5]], ["villa-a", MIX[6]],
];
export function Tour() {
  const root = useRef(null);
  const [i, setI] = useState(0);
  useGSAP(() => {
    const n = CONF.length;
    const t = gsap.timeline({
      scrollTrigger: { trigger: root.current, start: "top top", end: `+=${n * 70}%`, pin: true, scrub: 0.7, anticipatePin: 1,
        onUpdate: (st) => { const k = Math.min(n - 1, Math.floor(st.progress * n)); setI((v) => (v === k ? v : k)); gsap.set(".tour .bar i b", { scaleX: st.progress }); } },
      defaults: { ease: "none" },
    });
    t.fromTo(".tour .media .img", { scale: 1.15 }, { scale: 1.02, duration: n }, 0);
    CONF.forEach((_, k) => {
      if (k > 0) t.fromTo(`.tour .pl${k}`, { opacity: 0, scale: 1.08, rotateX: 18 }, { opacity: 1, scale: 1, rotateX: 0, duration: 0.35, ease: "power2.out" }, k - 0.2);
      if (k < n - 1) t.to(`.tour .pl${k}`, { opacity: 0, scale: 0.94, duration: 0.3 }, k + 0.75);
    });
  }, { scope: root });

  const [key, [name, count, size]] = CONF[i];
  return (
    <section className="tour pin" ref={root} id="homes" data-chapter="04|Homes">
      <div className="player">
        <div className="media"><Img k="living" /></div>
        <div className="planwrap on">
          {CONF.map(([k], j) => <img key={k} className={`plimg pl${j}`} src={PLANS[k].img} alt={`${PLANS[k].title} floor plan`} style={{ opacity: j === 0 ? 1 : 0 }} />)}
        </div>
        <div className="lbl">{name}<br />{count} homes</div>
        <div className="sub">{size} sq ft · {PLANS[key].type}</div>
        <div className="bar"><span>{String(i + 1).padStart(2, "0")}</span><i><b /></i><span>{String(CONF.length).padStart(2, "0")}</span></div>
      </div>
      <div className="eyebrow" style={{ marginTop: "2.4rem" }}>04 — Configurations</div>
      <h3>870 homes, seven ways to live</h3>
    </section>
  );
}

// Payment plans + the developer
export function Plans() {
  return (
    <section className="pay light" id="payment" data-chapter="07|Payment">
      <div className="eyebrow" style={{ color: "#8a8378" }}>07 — Payment plans</div>
      <h2 style={{ marginTop: "1.4rem" }} data-reveal><Words text={"Two ways\n*to* *own* *a* *star.*"} /></h2>
      <div className="pay-grid">
        {PAYMENT.map((p) => (
          <div className="pay-card" key={p.name} data-fade>
            <div className="pay-name serif">{p.name}</div>
            {p.rows.map(([a, b, c]) => <div className="pay-row" key={a}><span>{a}{c && <em>{c}</em>}</span><b>{b}</b></div>)}
          </div>
        ))}
      </div>
      <p className="small muted" style={{ marginTop: "2rem" }}>Launching 2026 · handover 54 months from launch. Indicative; confirm with the sales team.</p>
    </section>
  );
}

export function Developer() {
  return (
    <section className="dev-sec" id="developer" data-chapter="07|Developer">
      <div className="dev-head">
        <div className="eyebrow" style={{ opacity: 0.7 }}>The developer</div>
        <h2 style={{ marginTop: "1.4rem" }} data-reveal><Words text={"ACUBE\n*Developments*"} /></h2>
        <p className="small" style={{ marginTop: "1.6rem", maxWidth: "28rem", opacity: 0.8 }}>{DEVELOPER.line}</p>
        <div className="dev-stats">{DEVELOPER.stats.map(([n, l]) => <div key={l} data-fade><b>{n}</b><span>{l}</span></div>)}</div>
      </div>
      <ol className="dev-list">
        {DEVELOPER.projects.map((p) => <li key={p.name} data-fade><b className="serif">{p.name}</b><span>{p.where}</span><em>{p.status}</em></li>)}
      </ol>
    </section>
  );
}

// 16 — Finale: giant AVIOR with an arch window that opens onto the tower.
export function Finale() {
  const root = useRef(null);
  useGSAP(() => {
    // the arch window's rectangle (matches the CSS sizes)
    const arch = () => innerWidth <= 900
      ? { l: innerWidth * 0.27, t: innerHeight / 2 - innerWidth * 0.3, w: innerWidth * 0.46, h: innerWidth * 0.7 }
      : { l: innerWidth * 0.39, t: innerHeight / 2 - innerWidth * 0.15, w: innerWidth * 0.22, h: innerWidth * 0.34 };
    gsap.set(".finale .window", { clipPath: () => { const a = arch(); return `inset(${a.t}px ${innerWidth - a.l - a.w}px ${innerHeight - a.t - a.h}px ${a.l}px round ${a.w / 2}px)`; } });
    const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top top", end: "+=200%", scrub: 0.6, pin: true, invalidateOnRefresh: true }, defaults: { ease: "none" } });
    tl.from(".finale .word", { yPercent: 20, opacity: 0, duration: 0.2 }, 0)
      .fromTo(".finale .window", { y: () => innerHeight * 0.35, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2 }, 0.05)
      .fromTo(".finale .window .img", { scale: 1.5 }, { scale: 1, duration: 0.6 }, 0.05)
      .fromTo(".finale .window",
        { clipPath: () => { const a = arch(); return `inset(${a.t}px ${innerWidth - a.l - a.w}px ${innerHeight - a.t - a.h}px ${a.l}px round ${a.w / 2}px)`; } },
        { clipPath: "inset(0px 0px 0px 0px round 0px 0px 0px 0px)", duration: 0.4, ease: "power2.inOut", immediateRender: false }, 0.4)
      .to(".finale .word", { letterSpacing: "0.2em", opacity: 0, duration: 0.3 }, 0.42)
      .to(".finale .tagline", { opacity: 0, duration: 0.1 }, 0.4)
      .to(".finale .endcard", { opacity: 1, duration: 0.15 }, 0.82);
  }, { scope: root });
  return (
    <section className="finale pin" ref={root} data-chapter="08|Enquire">
      <div className="word">Avior</div>
      <div className="window"><div className="media"><Img k="towerdusk" /></div></div>
      <div className="tagline">Live <span className="it">on a star.</span></div>
      <div className="endcard">
        <div><div className="eyebrow" style={{ opacity: 0.8 }}>Now registering</div><h3 style={{ marginTop: ".8rem" }}>Avior<br />Sheikh Zayed Road</h3></div>
        <div className="dev"><span className="eyebrow" style={{ opacity: 0.7 }}>Developed by</span><b>ACUBE</b><span className="eyebrow" style={{ opacity: 0.7 }}>Developments</span></div>
      </div>
    </section>
  );
}

// 17 — Enquiry + footer
export function Contact() {
  const [note, setNote] = useState("");
  return (
    <section className="contact" id="contact" data-chapter="08|Enquire">
      <div className="top">
        <div>
          <div className="eyebrow" style={{ opacity: 0.6 }}>08 — Enquire</div>
          <h2 style={{ marginTop: "1.4rem" }} data-reveal><Words text={"Find your\n*place* *among* *the* *stars.*"} /></h2>
          <p className="small muted" style={{ marginTop: "2rem", maxWidth: "26rem" }}>Book a private presentation with the ACUBE sales team, or get the Avior brochure, floor plans and price list by email.</p>
          <p className="small" style={{ marginTop: "2rem" }}><a href={BRAND.phoneHref}>{BRAND.phone}</a><br /><a href={`mailto:${BRAND.email}`}>{BRAND.email}</a><br /><span className="muted">{BRAND.office}</span></p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setNote("Thank you — we'll be in touch. (Connect this form to your CRM before launch.)"); }}>
          <label>Full name<input required name="name" autoComplete="name" /></label>
          <label>Phone<input required name="phone" type="tel" autoComplete="tel" /></label>
          <label>Email<input required name="email" type="email" autoComplete="email" /></label>
          <label>Interested in<select name="type">{MIX.map(([n]) => <option key={n}>{n}</option>)}</select></label>
          <label className="full">Message<textarea name="msg" rows="3" /></label>
          <div className="actions"><button className="pill" type="submit">Send enquiry <span>→</span></button><span className="small muted">{note}</span></div>
        </form>
      </div>
      <div className="foot">
        <div className="logo">Avior</div>
        <div>{BRAND.developer} · {BRAND.web}</div>
        <div>© {new Date().getFullYear()} {BRAND.developer}</div>
        <div>Renders & plans indicative only</div>
      </div>
    </section>
  );
}
