import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useGSAP } from "@gsap/react";
import { gsap } from "../lib/smooth.js";
import { Chars } from "../components/Split.jsx";
import Img from "../components/Img.jsx";
import { TierView, UnitModal } from "./Explore.jsx";
import { TIERS, TOP_FLOOR, FACTS } from "../data/content.js";
import ScrollFilm from "../components/ScrollFilm.jsx";

// 01 — The Rise. One continuous, scroll-driven 3D shot:
// clouds → Dubai from above → the tower is built floor by floor → rooftop → dusk → pick a floor.
// The pin now carries two acts of ONE unbroken shot:
//   act 1 (rise)   0 → K       : clouds → construction → dusk → explorer hold (old 1050% of scroll)
//   act 2 (arrive) K → 1       : the camera drops to the entrance, through the doors, across the lobby,
//                                into the private lift — doors open onto the penthouse
const PIN = 1550;                 // % of viewport (act 1: 1050%, act 2: 500%)
const K = 1050 / PIN;             // where act 1 ends
const SCENE_END = 0.9 * K;        // rise film ends here; the explorer holds until K
const RISE_WIN = [0.35, 0.66]; // where the construction happens in the film (fraction of the film)

const STAGES = [
  [0.0, "Groundwork", "Sheikh Zayed Road. The plot is cleared and the foundations go in."],
  [0.08, "The podium", "Three basements and ten podium levels rise first."],
  [0.3, "The residences", "Lumina, Solara, Luxe — floor after floor of glass."],
  [0.75, "The crown", "Sky villas, duplexes and Zanza, ninety floors up."],
];

export default function Rise({ ready }) {
  const root = useRef(null);
  const film = useRef(null);
  const bandsRef = useRef(null);
  const zoomRef = useRef(null);
  const target = useRef(0);
  const hud = useRef({});
  const [manifest, setManifest] = useState(undefined);   // undefined = loading, null = no film yet
  const [hover, setHover] = useState(null);
  const [tierId, setTierId] = useState(null);
  const [unit, setUnit] = useState(null);
  const [exploring, setExploring] = useState(false);

  // the film: /film/manifest.json written by scripts/make-film.sh
  useEffect(() => {
    fetch("/film/manifest.json").then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((m) => setManifest(m && m.count ? { base: "/film", ...m } : null));
  }, []);

  // drive film / hud / floor bands from scroll
  useEffect(() => {
    let raf;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const p = target.current;
      // act 1 plays frames 0..rise-1, holds on the last during the explorer, act 2 plays the arrival frames
      const n1 = manifest?.acts?.[0] ?? manifest?.count ?? 1, n = manifest?.count ?? 1;
      let f;
      if (p < SCENE_END) f = (p / SCENE_END) * (n1 - 1);
      else if (p < K || n === n1) f = n1 - 1;
      else f = n1 - 1 + ((p - K) / (1 - K)) * (n - n1);
      film.current?.setProgress(f / Math.max(1, n - 1));
      drawHud(Math.min(1, p / SCENE_END));
      // keep the floor bands glued to the tower in the final frame
      const g = manifest?.tower, r = film.current?.frameRect?.(), b = bandsRef.current;
      // zoom origin = the lobby entrance in the final frame
      const gw = manifest?.tower?.iw || 1280;   // tower/lobby points are in 1280-wide frame coordinates
      if (r && zoomRef.current) { const k = r.w / gw; zoomRef.current.style.transformOrigin = `${r.x + 655 * k}px ${r.y + 300 * k}px`; }
      if (g && r && b) {
        b.style.transform = `translate(${r.x}px, ${r.y}px)`;
        b.style.width = `${r.w}px`; b.style.height = `${r.h}px`;
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [manifest]);


  // level counter + stage captions, written straight to the DOM each frame
  const drawHud = (p) => {
    const h = hud.current;
    if (!h.num) return;
    const [a0, a1] = RISE_WIN;
    const b = Math.min(1, Math.max(0, (p - a0) / (a1 - a0)));
    const lvl = Math.min(TOP_FLOOR, Math.floor(b * (TOP_FLOOR + 6)));
    const txt = String(lvl).padStart(2, "0");
    if (h.num.textContent !== txt) h.num.textContent = txt;
    h.bar.style.transform = `scaleY(${b})`;
    let s = STAGES[0]; for (const st of STAGES) if (b >= st[0]) s = st;
    if (h.stage.textContent !== s[1]) { h.stage.textContent = s[1]; h.note.textContent = s[2]; }
  };

  // ---- one long pinned scroll: progress feeds the 3D world; captions ride the same timeline ----
  useGSAP(() => {
    const at = (p) => p * SCENE_END;
    const ac = (p) => K + p * (1 - K);   // position inside act 2
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: root.current, start: "top top", end: `+=${PIN}%`, pin: true, scrub: 0.6, anticipatePin: 1,
        onUpdate: (st) => {
          target.current = st.progress;
          const ex = st.progress > at(0.9) && st.progress < 0.975 * K;
          setExploring((v) => (v === ex ? v : ex));
        },
      },
      defaults: { ease: "none" },
    });
    tl.set({}, {}, 1);
    window.__riseExplore = () => { const st = tl.scrollTrigger; return st.start + (st.end - st.start) * at(0.95); };
    // opening title
    tl.to(".rise .c-hero", { autoAlpha: 0, y: -60, duration: at(0.05) }, at(0.03))
      .to(".rise .cue", { autoAlpha: 0, duration: at(0.02) }, at(0.01))
      // Dubai, from above
      .fromTo(".rise .c-from .c", { yPercent: 110 }, { yPercent: 0, stagger: 0.002, duration: at(0.04), ease: "power3.out" }, at(0.13))
      .fromTo(".rise .c-from p, .rise .c-from .eyebrow", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: at(0.03) }, at(0.15))
      .to(".rise .c-from", { autoAlpha: 0, y: -40, duration: at(0.03) }, at(0.23))
      // Ready to rise
      .fromTo(".rise .c-ready .c", { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, stagger: 0.003, duration: at(0.04), ease: "power3.out" }, at(0.26))
      .to(".rise .c-ready", { autoAlpha: 0, scale: 1.08, duration: at(0.03) }, at(0.33))
      // construction HUD
      .fromTo(".rise .c-build", { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: at(0.03) }, at(0.35))
      .to(".rise .c-build", { autoAlpha: 0, duration: at(0.03) }, at(0.655))
      // rooftop
      .fromTo(".rise .c-roof .c", { yPercent: 110 }, { yPercent: 0, stagger: 0.002, duration: at(0.04), ease: "power3.out" }, at(0.68))
      .fromTo(".rise .c-roof p", { autoAlpha: 0 }, { autoAlpha: 1, duration: at(0.03) }, at(0.7))
      .to(".rise .c-roof", { autoAlpha: 0, duration: at(0.03) }, at(0.76))
      // dusk + numbers
      .fromTo(".rise .c-dusk .c", { yPercent: 110 }, { yPercent: 0, stagger: 0.002, duration: at(0.04), ease: "power3.out" }, at(0.77))
      .fromTo(".rise .c-dusk .stats > div", { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, stagger: at(0.008), duration: at(0.03) }, at(0.79))
      .to(".rise .c-dusk", { autoAlpha: 0, duration: at(0.03) }, at(0.86))
      // explorer
      .fromTo(".rise .c-explore", { autoAlpha: 0 }, { autoAlpha: 1, duration: at(0.03) }, at(0.89))
      .fromTo(".rise .c-explore h2 .c", { yPercent: 110 }, { yPercent: 0, stagger: 0.002, duration: at(0.04), ease: "power3.out" }, at(0.89))
      .fromTo(".rise .rail", { autoAlpha: 0, x: 30 }, { autoAlpha: 1, x: 0, duration: at(0.04) }, at(0.91))
      // explorer UI eases away just before the dissolve into the next chapter
      .to(".rise .c-explore, .rise .rail, .rise .leftshade", { autoAlpha: 0, duration: 0.02 * K }, 0.975 * K)
      // act 2 — arrival, all inside the same shot
      .fromTo(".rise .c-gate .c", { yPercent: 110 }, { yPercent: 0, stagger: 0.002, duration: 0.03, ease: "power3.out" }, ac(0.14))
      .fromTo(".rise .c-gate p, .rise .c-gate .eyebrow", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.025 }, ac(0.17))
      .to(".rise .c-gate", { autoAlpha: 0, y: -30, duration: 0.025 }, ac(0.32))
      .fromTo(".rise .c-lobby .c", { yPercent: 110 }, { yPercent: 0, stagger: 0.002, duration: 0.03, ease: "power3.out" }, ac(0.46))
      .fromTo(".rise .c-lobby p, .rise .c-lobby .eyebrow", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.025 }, ac(0.48))
      .to(".rise .c-lobby", { autoAlpha: 0, y: -30, duration: 0.025 }, ac(0.63))
      .fromTo(".rise .c-home .c", { yPercent: 110 }, { yPercent: 0, stagger: 0.002, duration: 0.03, ease: "power3.out" }, ac(0.76))
      .fromTo(".rise .c-home p, .rise .c-home .eyebrow", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.025 }, ac(0.79));
  }, { scope: root });

  // intro choreography after the loader
  useGSAP(() => {
    if (!ready) return;
    gsap.timeline()
      .from(".rise .c-hero .mark .c", { yPercent: 110, opacity: 0, stagger: 0.06, duration: 1.6, ease: "expo.out" }, 0.1)
      .from(".rise .c-hero .sub > *", { opacity: 0, y: 14, stagger: 0.1, duration: 1 }, 0.8)
      .from(".rise .cue", { opacity: 0, duration: 1 }, 1.2)
      .from(".rise .gl", { opacity: 0, duration: 2.4, ease: "power2.out" }, 0);
  }, { scope: root, dependencies: [ready] });

  // ---- explorer ----
  const railHover = (k) => setHover(k);
  const tier = tierId ? TIERS.find((t) => t.id === tierId) : null;
  const hf = hover ? TIERS.find((t) => t.id === hover) : null;

  return (
    <section className={`rise pin ${exploring ? "is-exploring" : ""} ${hover ? "is-hover" : ""} ${manifest === null ? "no-film" : ""}`} id="top" ref={root} data-chapter="01|The rise">
      <div className="zoomwrap" ref={zoomRef}>
      {manifest ? (
        <ScrollFilm ref={film} manifest={manifest} className="gl" />
      ) : (
        <div className="tower-photo"><Img k="towerrender" eager /></div>
      )}
      </div>
      {manifest?.tower && (
        <svg ref={bandsRef} className="film-bands" viewBox={`0 0 ${manifest.tower.iw} ${manifest.tower.ih}`} preserveAspectRatio="none">
          <Bands geo={manifest.tower} hover={hover} setHover={setHover} enter={setTierId} />
        </svg>
      )}
      <div className="fill vignette" />
      <div className="fill leftshade" />
      <div id="residences" className="anchor" />

      <div className="c-hero">
        <div className="mark"><Chars text={"Avior"} /></div>
        <div className="sub"><span>Sheikh Zayed Road</span><i /><span className="it">Live on a star</span><i /><span>Dubai</span></div>
      </div>
      <div className="cue">Scroll to descend<i /></div>

      <div className="c-from">
        <div className="eyebrow">01 — The address</div>
        <h2><Chars text={"Sheikh Zayed Road,"} /><br /><span className="it"><Chars text={"from above."} /></span></h2>
        <p>Four minutes from Business Bay, six from Burj Khalifa, eight from DIFC. The city's main artery, and a plot right on it.</p>
      </div>

      <div className="c-ready"><h2><Chars text={"Ready"} /><br /><span className="it"><Chars text={"to rise."} /></span></h2></div>

      <div className="c-build">
        <div className="lv"><span className="k">Level</span><b ref={(e) => (hud.current.num = e)}>00</b><span className="of">/ {TOP_FLOOR}</span></div>
        <div className="st"><em ref={(e) => (hud.current.stage = e)}>Groundwork</em><span ref={(e) => (hud.current.note = e)}>Sheikh Zayed Road. The plot is cleared and the foundations go in.</span></div>
        <div className="track"><i ref={(e) => (hud.current.bar = e)} /></div>
      </div>

      <div className="c-roof">
        <h2><Chars text={"Named for a star."} /><br /><span className="it"><Chars text={"Built to be one."} /></span></h2>
        <p>Avior is a bright binary star in Carina. On Sheikh Zayed Road it is a tapered tower with a bronze spine running its full height.</p>
      </div>

      <div className="c-dusk">
        <h2><Chars text={"Lit from"} /><br /><span className="it"><Chars text={"within."} /></span></h2>
        <div className="stats">
          {FACTS.map(([n, l]) => <div key={l}><b>{n}</b><span>{l}</span></div>)}
        </div>
      </div>

      <div className="c-gate">
        <div className="eyebrow">The bronze spine</div>
        <h2><Chars text={"Up, past"} /><br /><span className="it"><Chars text={"every star."} /></span></h2>
        <p>Lumina, Solara, Luxe, the Crown duplexes and the Signature Sky Villas, stacked along a gold slot of light.</p>
      </div>
      <div className="c-lobby">
        <div className="eyebrow">Level 89</div>
        <h2><Chars text={"Ninety floors"} /><br /><span className="it"><Chars text={"above the road."} /></span></h2>
        <p>The Gulf on one side, Burj Khalifa on the other, and nothing in between.</p>
      </div>
      <div className="c-home">
        <div className="eyebrow">Zanza — Le Clubhouse</div>
        <h2><Chars text={"The crown"} /><br /><span className="it"><Chars text={"is yours."} /></span></h2>
        <p>A residents' clubhouse across Levels 89 and 90, with 360° views of Dubai.</p>
      </div>

      <div className="c-explore">
        <div className="eyebrow">02 — The tower</div>
        <h2><Chars text={"Find your"} /><br /><span className="it"><Chars text={"level."} /></span></h2>
        <p className="hint-d">Hover the tower · click a tier to step inside</p>
        <p className="hint-m">Tap a tier on the list</p>
        <div className="hover-info">
          {hf ? (<><b>{hf.name}</b><span>{hf.count}</span></>)
              : (<><b>92 floors · 12 tiers</b><span>1 – 5 BR · Duplexes · Sky villas · 5 amenity worlds</span></>)}
        </div>
      </div>
      <div className="rail" data-lenis-prevent>
        {[...TIERS].reverse().map((t) => (
          <button key={t.id} className={`${hover === t.id ? "on" : ""} k-${t.kind}`} onMouseEnter={() => railHover(t.id)} onMouseLeave={() => railHover(null)} onClick={() => setTierId(t.id)}>
            <span>{t.name.replace(" Residences", "").replace(" — Le Clubhouse", "")}</span>
            <i style={{ background: t.color }} />
          </button>
        ))}
      </div>

      {createPortal(<TierView tier={tier} setTierId={setTierId} onPick={setUnit} unit={unit} />, document.body)}
      {createPortal(<UnitModal unit={unit} onClose={() => setUnit(null)} />, document.body)}
    </section>
  );
}

// tier bands over the tower in the final film frame.
// geo.edges = [[y, xLeft, xRight], ...] traced up the tower (bottom → top); geo.base / geo.top = y of
// floor 0 and of the top of the crown. Tiers are mapped onto that height by floor number.
function edgeAt(edges, y) {
  for (let i = 0; i < edges.length - 1; i++) {
    const [y0, l0, r0] = edges[i], [y1, l1, r1] = edges[i + 1];
    if ((y <= y0 && y >= y1)) { const t = (y0 - y) / (y0 - y1 || 1); return [l0 + (l1 - l0) * t, r0 + (r1 - r0) * t]; }
  }
  const e = y > edges[0][0] ? edges[0] : edges[edges.length - 1];
  return [e[1], e[2]];
}
function Bands({ geo, hover, setHover, enter }) {
  const H = geo.base - geo.top, fy = (f) => geo.base - (f / TOP_FLOOR) * H;
  const ordered = [...TIERS.filter((t) => !t.inside), ...TIERS.filter((t) => t.inside)];
  return ordered.map((t) => {
    let y0 = fy(t.floors[0] - 1), y1 = fy(t.floors[1]);
    if (t.id === "zanza") y1 = geo.top;
    if (y0 - y1 < H * 0.014) { const m = (y0 + y1) / 2; y0 = m + H * 0.007; y1 = m - H * 0.007; }
    const N = 6, L = [], R = [];
    for (let k = 0; k <= N; k++) { const y = y0 + (y1 - y0) * (k / N); const [l, r] = edgeAt(geo.edges, y); L.push([l, y]); R.push([r, y]); }
    const pts = [...L, ...R.reverse()].map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
    return (
      <polygon key={t.id} className={`band k-${t.kind} ${hover === t.id ? "on" : ""}`} points={pts} style={{ "--c": t.color }}
        onMouseEnter={() => setHover(t.id)} onMouseLeave={() => setHover(null)} onClick={() => enter(t.id)} />
    );
  });
}
