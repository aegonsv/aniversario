import React from "react";
import { AbsoluteFill, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { loadFont } from "@remotion/fonts";
import { AMAZON_PATH } from "./amazon";

loadFont({ family: "Fredoka", url: staticFile("fredoka-latin-600-normal.woff2"), weight: "600" });
loadFont({ family: "Fredoka", url: staticFile("fredoka-latin-500-normal.woff2"), weight: "500" });

const W = 756;
const H = 1344;
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const CIELOS: Record<number, string> = {
  1: "linear-gradient(#8acae7 0%,#8ecde7 15%,#9fd4e8 30%,#b7dde9 45%,#d2e7e8 60%,#e9e6dc 72%,#f6d9c8 100%)",
  2: "linear-gradient(#85c0d9 0%,#8bc4da 15%,#97cbdd 30%,#a8d4df 45%,#c4dcdc 58%,#f0dccb 72%,#f6d0c0 100%)",
  3: "linear-gradient(#80bdde 0%,#88c2e0 15%,#94cae3 30%,#a5d2e5 45%,#b5dbe8 60%,#c7e5eb 78%,#f3cfc6 100%)",
  4: "linear-gradient(#b3d7e6 0%,#bfdce7 15%,#cee2e7 30%,#e6e6e0 48%,#f5e2d6 65%,#f6cfc6 100%)",
};

/** Imagen colocada en coordenadas del arte original (756×1344). */
const Capa: React.FC<{ src: string; x: number; y: number; w: number; style?: React.CSSProperties }> = ({ src, x, y, w, style }) => (
  <Img src={staticFile(src)} style={{ position: "absolute", left: x, top: y, width: w, ...style }} />
);

/** Banco de nubes inferior: se repite en espejo para poder desplazarse sin costura. */
const Banco: React.FC<{ src: string; y: number; desplazamiento: number; escala?: number; opacidad?: number }> = ({ src, y, desplazamiento, escala = 1, opacidad = 1 }) => {
  const w = W * escala;
  const d = ((desplazamiento % (2 * w)) + 2 * w) % (2 * w);
  return (
    <div style={{ position: "absolute", left: -d, top: y, width: w * 4, display: "flex", opacity: opacidad }}>
      {[0, 1, 2, 3].map((i) => (
        <Img key={i} src={staticFile(src)} style={{ width: w + 1, marginRight: -1, transform: i % 2 ? "scaleX(-1)" : undefined }} />
      ))}
    </div>
  );
};

/** Nube completa a partir de una nube cortada por el borde: se une con su espejo. */
const NubeDoble: React.FC<{ src: string; w: number; cortada: "izq" | "der"; x: number; y: number; escala?: number; opacidad?: number }> = ({ src, w, cortada, x, y, escala = 1, opacidad = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, display: "flex", transform: `scale(${escala})`, transformOrigin: "0 0", opacity: opacidad }}>
    <Img src={staticFile(src)} style={{ width: w, marginRight: -1, transform: cortada === "izq" ? "scaleX(-1)" : undefined }} />
    <Img src={staticFile(src)} style={{ width: w, transform: cortada === "der" ? "scaleX(-1)" : undefined }} />
  </div>
);

const Destello: React.FC<{ x: number; y: number; t: number; fase?: number; color?: string; periodo?: number }> = ({ x, y, t, fase = 0, color = "#f2c35b", periodo = 34 }) => {
  const f = useCurrentFrame();
  const k = 0.5 + 0.5 * Math.sin(((f + fase) / periodo) * Math.PI * 2);
  return (
    <svg viewBox="-10 -10 20 20" style={{ position: "absolute", left: x - t / 2, top: y - t / 2, width: t, height: t, transform: `scale(${0.45 + 0.75 * k}) rotate(${k * 30}deg)`, opacity: 0.35 + 0.65 * k, filter: `drop-shadow(0 0 ${3 * k}px #fff6c9)` }}>
      <path d="M0-10C1.2-3 3-1.2 10 0C3 1.2 1.2 3 0 10C-1.2 3-3 1.2-10 0C-3-1.2-1.2-3 0-10Z" fill={color} />
    </svg>
  );
};

const Corazon: React.FC<{ x: number; y: number; t: number; color?: string; rot?: number; opacidad?: number }> = ({ x, y, t, color = "#ee6d78", rot = 0, opacidad = 1 }) => (
  <svg viewBox="0 0 24 22" style={{ position: "absolute", left: x - t / 2, top: y - t / 2, width: t, transform: `rotate(${rot}deg)`, opacity: opacidad }}>
    <path d="M12 21C5 15 1 11.5 1 6.8C1 3.5 3.5 1 6.6 1C8.8 1 10.9 2.2 12 4.1C13.1 2.2 15.2 1 17.4 1C20.5 1 23 3.5 23 6.8C23 11.5 19 15 12 21Z" fill={color} />
    <path d="M6.5 3.6C4.9 3.8 3.8 5.2 3.8 6.8" stroke="#fff" strokeOpacity=".55" strokeWidth="1.4" fill="none" strokeLinecap="round" />
  </svg>
);

const COLORES_CONFETI = ["#f08a94", "#f6c56b", "#fff3df", "#f7b3b9", "#e9a2c4", "#ffffff"];

const Confeti: React.FC<{ cantidad: number; semilla: string; velocidad?: number }> = ({ cantidad, semilla, velocidad = 1 }) => {
  const f = useCurrentFrame();
  return (
    <>
      {new Array(cantidad).fill(0).map((_, i) => {
        const r = (n: string) => random(`${semilla}-${i}-${n}`);
        const v = (3.2 + r("v") * 4.5) * velocidad;
        const y = ((r("y") * (H + 200) + f * v) % (H + 200)) - 100;
        const x = r("x") * W + Math.sin(f / (14 + r("s") * 12) + r("p") * 6) * 22;
        const w = 7 + r("w") * 9;
        const cinta = r("t") > 0.72;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: cinta ? w * 2.2 : w, height: cinta ? 5 : w * 0.62, borderRadius: cinta ? 3 : 2, background: COLORES_CONFETI[Math.floor(r("c") * COLORES_CONFETI.length)], transform: `rotate(${r("a") * 360 + f * (r("g") * 12 - 6)}deg) scaleY(${Math.cos(f / (5 + r("k") * 6) + i)})`, boxShadow: "0 1px 2px rgba(150,80,70,.18)" }} />
        );
      })}
    </>
  );
};

const Cuerda: React.FC<{ puntos: [number, number, number, number][]; grosor?: number }> = ({ puntos, grosor = 6 }) => (
  <svg style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "visible" }}>
    {puntos.map(([x1, y1, x2, y2], i) => (
      <g key={i}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#b98d62" strokeWidth={grosor} strokeLinecap="round" />
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#e3c79c" strokeWidth={grosor * 0.55} strokeLinecap="round" strokeDasharray={`${grosor} ${grosor * 0.8}`} />
      </g>
    ))}
  </svg>
);

/** Logo de Amazon impreso sobre una cara de la caja. */
const LogoAmazon: React.FC<{ x: number; y: number; w: number; sesgo: number; rot?: number }> = ({ x, y, w, sesgo, rot = 0 }) => (
  <svg viewBox="0 0 24 24" style={{ position: "absolute", left: x - w / 2, top: y - w / 2, width: w, height: w, transform: `rotate(${rot}deg) skewY(${sesgo}deg)`, opacity: 0.92 }}>
    <defs>
      <clipPath id="am-a"><rect x="0" y="0" width="24" height="17.25" /></clipPath>
      <clipPath id="am-s"><rect x="0" y="17.25" width="24" height="6.75" /></clipPath>
    </defs>
    <path d={AMAZON_PATH} fill="#fff8ec" clipPath="url(#am-a)" />
    <path d={AMAZON_PATH} fill="#ff9f1c" clipPath="url(#am-s)" />
  </svg>
);

const Texto: React.CSSProperties = { fontFamily: "Fredoka", position: "absolute", whiteSpace: "nowrap" };

// ───────────────────────── Escena 1 · La bienvenida (0–2 s)
const Escena1: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const titulo = spring({ frame: f - 5, fps, config: { damping: 12, stiffness: 170, mass: 0.7 } });
  const sub = interpolate(f, [26, 42], [0, 1], CL);
  const adorno = (d: number) => spring({ frame: f - d, fps, config: { damping: 9, stiffness: 180 } });
  return (
    <AbsoluteFill style={{ background: CIELOS[1] }}>
      <Capa src="n1_izq.png" x={-f * 0.9} y={110 + Math.sin(f / 22) * 4} w={300} style={{ transform: `scale(${1 + f * 0.0012})`, transformOrigin: "0 50%" }} />
      <Capa src="n1_der.png" x={500 + f * 0.9} y={245 + Math.sin(f / 26 + 1) * 4} w={256} style={{ transform: `scale(${1 + f * 0.0012})`, transformOrigin: "100% 50%" }} />
      <Banco src="b1.png" y={900} desplazamiento={f * 0.8} escala={1.12} opacidad={0.9} />
      <Banco src="b1.png" y={930 + Math.sin(f / 30) * 5} desplazamiento={300 - f * 1.3} escala={1.3} />
      <Confeti cantidad={12} semilla="e1" velocidad={0.45} />
      <Capa src="e1_titulo.png" x={57} y={517} w={641} style={{ transform: `scale(${titulo}) rotate(${(1 - titulo) * -6}deg)`, transformOrigin: "50% 55%" }} />
      <Capa src="e1_estrella.png" x={103} y={588} w={40} style={{ transform: `scale(${adorno(14)}) rotate(${Math.sin(f / 9) * 10}deg)` }} />
      <Capa src="e1_corazon.png" x={601} y={612} w={47} style={{ transform: `scale(${adorno(17) * (1 + Math.sin(f / 5) * 0.07)})` }} />
      <Destello x={447} y={512} t={44} />
      <Destello x={148} y={553} t={24} fase={9} />
      <Destello x={652} y={587} t={24} fase={17} />
      <Destello x={625} y={813} t={34} fase={5} />
      <Destello x={250} y={300} t={20} fase={12} color="#fffbe6" />
      <Destello x={560} y={170} t={16} fase={3} color="#fffbe6" />
      <div style={{ ...Texto, left: 0, width: W, top: 832, textAlign: "center", fontSize: 47, fontWeight: 500, color: "#c8596b", opacity: sub, transform: `translateY(${(1 - sub) * 14}px)` }}>Mira hacia arriba...</div>
      <Capa src="e1_guirnalda.png" x={265} y={913} w={226} style={{ opacity: interpolate(f, [32, 46], [0, 1], CL), transform: `rotate(${Math.sin(f / 12) * 2}deg)`, transformOrigin: "50% 0" }} />
    </AbsoluteFill>
  );
};

// ───────────────────────── Escena 2 · El anuncio en el cielo (2–5 s)
const TIRAS = 26;
const Cartel: React.FC = () => {
  const f = useCurrentFrame();
  const w = 386;
  const tira = w / TIRAS;
  return (
    <div style={{ position: "absolute", left: 40, top: 539, width: w, height: 196 }}>
      {new Array(TIRAS).fill(0).map((_, i) => {
        // el asta queda a la derecha (lado del avión); la cola ondea más
        const lejos = (TIRAS - 1 - i) / (TIRAS - 1);
        const dy = Math.sin(f * 0.32 + i * 0.42) * 8 * lejos;
        return (
          <div key={i} style={{ position: "absolute", left: i * tira, top: 0, width: tira + 0.6, height: 196, overflow: "hidden", transform: `translateY(${dy}px)` }}>
            <div style={{ position: "absolute", left: -i * tira, top: 0, width: w, height: 196 }}>
              <Img src={staticFile("e2_cartel_limpio.png")} style={{ position: "absolute", width: w }} />
              <div style={{ ...Texto, left: 44, top: 44, width: 300, textAlign: "center", fontSize: 37, lineHeight: 1.08, fontWeight: 600, fontStyle: "italic", color: "#c4525a", transform: "rotate(-12.5deg) skewX(-6deg)", transformOrigin: "50% 50%" }}>
                ¿Preparada para<br />tu sorpresa?
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Escena2: React.FC = () => {
  const f = useCurrentFrame();
  const avance = (t: number) => interpolate(t, [0, 40], [-810, -30], { ...CL, easing: Easing.out(Easing.cubic) }) + Math.max(0, t - 40) * 0.9;
  const dx = avance(f);
  const dy = Math.sin(f / 9) * 7;
  return (
    <AbsoluteFill style={{ background: CIELOS[2] }}>
      <Capa src="n2_izq.png" x={-f * 1.1} y={130} w={315} />
      <Capa src="n2_der.png" x={400 - f * 0.7 + 60} y={230} w={356} />
      <Capa src="n2_p1.png" x={520 - f * 1.8} y={790} w={147} />
      <Capa src="n2_p2.png" x={160 - f * 1.4} y={800} w={177} />
      <Banco src="b2.png" y={790} desplazamiento={f * 1.6} escala={1.1} opacidad={0.85} />
      {/* estela mágica: destellos que quedan atrás en la ruta del avión */}
      {new Array(34).fill(0).map((_, i) => {
        const nace = 2 + i * 2.4;
        const edad = f - nace;
        if (edad < 0 || edad > 34) return null;
        const r = (n: string) => random(`estela-${i}-${n}`);
        const x = 60 + avance(nace) + r("x") * 30;
        const y = 640 + Math.sin(nace / 9) * 7 + (r("y") - 0.5) * 110 + edad * 0.5;
        const k = interpolate(edad, [0, 6, 34], [0, 1, 0], CL);
        const t = 10 + r("t") * 20;
        return (
          <svg key={i} viewBox="-10 -10 20 20" style={{ position: "absolute", left: x - t / 2, top: y - t / 2, width: t, height: t, opacity: k, transform: `scale(${0.5 + k}) rotate(${edad * 5}deg)`, filter: "drop-shadow(0 0 4px #fff3b8)" }}>
            <path d="M0-10C1.2-3 3-1.2 10 0C3 1.2 1.2 3 0 10C-1.2 3-3 1.2-10 0C-3-1.2-1.2-3 0-10Z" fill={r("c") > 0.5 ? "#ffe9a3" : "#ffffff"} />
          </svg>
        );
      })}
      <div style={{ position: "absolute", inset: 0, transform: `translate(${dx}px, ${dy}px) rotate(${Math.sin(f / 13) * 1.2}deg)`, transformOrigin: "575px 530px" }}>
        <svg style={{ position: "absolute", left: 0, top: 0, width: W, height: H }}>
          <path d={`M458 580 L420 548 M458 580 L407 ${640 + Math.sin(f * 0.32) * 2}`} stroke="#a58a72" strokeWidth={2.2} fill="none" />
        </svg>
        <Cartel />
        <Capa src="e2_avion.png" x={450} y={438} w={251} />
        {/* hélice girando */}
        <div style={{ position: "absolute", left: 660, top: 462, width: 62, height: 104, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(255,255,255,.55), rgba(255,255,255,.12) 60%, transparent 72%)", opacity: 0.55 + 0.25 * Math.sin(f * 2.1) }} />
      </div>
      <Banco src="b2.png" y={860 + Math.sin(f / 28) * 6} desplazamiento={420 + f * 3} escala={1.3} />
    </AbsoluteFill>
  );
};

// ───────────────────────── Escena 3 · El avión con el regalo (5–8 s)
const NUBES3 = [
  { src: "n3_izq.png", w: 285, c: "izq" as const, y: 90, v: 15, e: 0.9, x0: 500 },
  { src: "n3_med.png", w: 228, c: "der" as const, y: 640, v: 21, e: 0.95, x0: 900 },
  { src: "n3_der.png", w: 271, c: "der" as const, y: 250, v: 11, e: 0.6, x0: 1100 },
  { src: "n3_izq.png", w: 285, c: "izq" as const, y: 830, v: 27, e: 0.75, x0: 1500 },
  { src: "n3_med.png", w: 228, c: "der" as const, y: 20, v: 18, e: 0.55, x0: 1700 },
];

const Escena3: React.FC = () => {
  const f = useCurrentFrame();
  const entra = interpolate(f, [0, 22], [-260, 0], { ...CL, easing: Easing.out(Easing.cubic) });
  const bob = Math.sin(f / 8) * 9;
  const pendulo = Math.sin(f / 6.5) * 5.5;
  const zoom = interpolate(f, [0, 90], [1.02, 1.1]);
  return (
    <AbsoluteFill style={{ background: CIELOS[3] }}>
      {NUBES3.map((n, i) => {
        const ancho = n.w * 2 * n.e;
        const rec = W + ancho + 500;
        const x = W - (((f * n.v + (W - n.x0) + rec * 4) % rec) - 0) + 0;
        return <NubeDoble key={i} src={n.src} w={n.w} cortada={n.c} x={x} y={n.y} escala={n.e} opacidad={0.95} />;
      })}
      <Banco src="b3.png" y={1030} desplazamiento={f * 9} escala={1.15} opacidad={0.8} />
      {/* líneas de velocidad */}
      {new Array(9).fill(0).map((_, i) => {
        const r = (n: string) => random(`vel-${i}-${n}`);
        const largo = 90 + r("l") * 170;
        const rec = W + largo + 300;
        const x = W - ((f * (34 + r("v") * 26) + r("x") * rec) % rec);
        return <div key={i} style={{ position: "absolute", left: x, top: 120 + r("y") * 1000, width: largo, height: 3, borderRadius: 3, background: "linear-gradient(90deg, transparent, rgba(255,255,255,.85), transparent)" }} />;
      })}
      <div style={{ position: "absolute", inset: 0, transform: `scale(${zoom}) translate(${entra}px, ${bob}px)`, transformOrigin: "50% 45%" }}>
        {/* corazones y destellos que deja atrás */}
        {new Array(8).fill(0).map((_, i) => {
          const r = (n: string) => random(`cz-${i}-${n}`);
          const t = ((f + r("o") * 60) % 60) / 60;
          return <Corazon key={i} x={150 - t * 260 + r("x") * 60} y={600 + r("y") * 380 + Math.sin(t * 6 + i) * 14} t={14 + r("t") * 14} rot={r("a") * 40 - 20} opacidad={interpolate(t, [0, 0.15, 1], [0, 0.9, 0])} color={r("c") > 0.5 ? "#f08a94" : "#f7b3b9"} />;
        })}
        <div style={{ position: "absolute", inset: 0, transform: `rotate(${pendulo}deg)`, transformOrigin: "432px 520px" }}>
          <Cuerda puntos={[[402, 505, 372, 835], [462, 580, 384, 835]]} />
          <Capa src="e3_regalo.png" x={209} y={768} w={338} />
          <LogoAmazon x={343} y={1012} w={60} sesgo={17} />
          <Destello x={300} y={690} t={22} fase={4} color="#fff6d0" />
          <Destello x={590} y={905} t={26} fase={15} color="#fff6d0" />
        </div>
        <Capa src="e3_avion.png" x={67} y={330} w={637} style={{ transform: `rotate(${Math.sin(f / 11) * 1.6}deg)`, transformOrigin: "55% 60%" }} />
        <div style={{ position: "absolute", left: 505, top: 330, width: 150, height: 210, borderRadius: "50%", transform: "rotate(18deg)", background: "radial-gradient(ellipse, rgba(255,255,255,.5), rgba(255,255,255,.1) 62%, transparent 72%)", opacity: 0.5 + 0.3 * Math.sin(f * 2.3) }} />
      </div>
      <Banco src="b3.png" y={1090 + Math.sin(f / 20) * 6} desplazamiento={500 + f * 17} escala={1.4} />
    </AbsoluteFill>
  );
};

// ───────────────────────── Escena 4 · El gran mensaje (8–12 s)
const Escena4: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const baja = interpolate(f, [0, 26], [-520, 0], { ...CL, easing: Easing.out(Easing.cubic) });
  const bob = Math.sin(f / 10) * 7;
  const titulo = spring({ frame: f - 20, fps, config: { damping: 8, stiffness: 140, mass: 0.8 } });
  const cinta = spring({ frame: f - 34, fps, config: { damping: 11, stiffness: 150 } });
  const pendulo = Math.sin(f / 9) * 2.2;
  return (
    <AbsoluteFill style={{ background: CIELOS[4] }}>
      <NubeDoble src="n3_izq.png" w={285} cortada="izq" x={-330 + f * 0.5} y={205} escala={0.85} opacidad={0.9} />
      <NubeDoble src="n3_der.png" w={271} cortada="der" x={520 - f * 0.4} y={60} escala={0.8} opacidad={0.9} />
      <NubeDoble src="n3_med.png" w={228} cortada="der" x={560 - f * 0.6} y={360} escala={0.75} opacidad={0.85} />
      <Banco src="b1.png" y={1010} desplazamiento={f * 0.9} escala={1.2} opacidad={0.85} />
      <Banco src="b3.png" y={1130 + Math.sin(f / 26) * 5} desplazamiento={200 + f * 1.6} escala={1.35} />
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${baja + bob}px)` }}>
        <div style={{ position: "absolute", inset: 0, transform: `rotate(${pendulo}deg)`, transformOrigin: "335px 300px" }}>
          <Cuerda puntos={[[322, 300, 240, 960], [345, 300, 505, 890]]} grosor={7} />
          <Capa src="e4_regalo.png" x={189} y={829} w={379} />
          <LogoAmazon x={392} y={1118} w={104} sesgo={-9} />
        </div>
        <Capa src="e4_avion.png" x={105} y={141} w={549} style={{ transform: `rotate(${Math.sin(f / 13) * 1.4}deg)`, transformOrigin: "50% 60%" }} />
        <div style={{ position: "absolute", left: 525, top: 150, width: 120, height: 170, borderRadius: "50%", transform: "rotate(14deg)", background: "radial-gradient(ellipse, rgba(255,255,255,.5), rgba(255,255,255,.1) 62%, transparent 72%)", opacity: 0.5 + 0.3 * Math.sin(f * 2.3) }} />
      </div>
      {/* corazones flotando */}
      {new Array(11).fill(0).map((_, i) => {
        const r = (n: string) => random(`h4-${i}-${n}`);
        const t = ((f / 95 + r("o")) % 1);
        return <Corazon key={i} x={40 + r("x") * 680 + Math.sin(t * 7 + i) * 18} y={1250 - t * 900} t={18 + r("t") * 26} rot={Math.sin(t * 9 + i) * 18} opacidad={interpolate(t, [0, 0.12, 0.8, 1], [0, 0.95, 0.8, 0])} color={["#ee6d78", "#f2a0a8", "#f0c070"][i % 3]} />;
      })}
      <Capa src="e4_titulo.png" x={59} y={490} w={635} style={{ transform: `scale(${titulo}) rotate(${(1 - titulo) * 5}deg)`, transformOrigin: "50% 50%" }} />
      <div style={{ position: "absolute", left: 0, width: W, top: 712, display: "flex", justifyContent: "center", transform: `scale(${cinta}) rotate(-1.5deg)` }}>
        <div style={{ position: "relative", padding: "10px 30px 12px", background: "linear-gradient(#fff3df,#fbe3c8)", borderRadius: 4, boxShadow: "0 5px 10px rgba(170,90,70,.22)", fontFamily: "Fredoka", fontWeight: 500, fontSize: 35, color: "#b4504c", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ position: "absolute", left: -30, top: 12, width: 44, height: "100%", background: "#f3d5b5", clipPath: "polygon(0 0,100% 0,100% 100%,0 100%,38% 50%)", zIndex: -1 }} />
          <div style={{ position: "absolute", right: -30, top: 12, width: 44, height: "100%", background: "#f3d5b5", clipPath: "polygon(0 0,100% 0,62% 50%,100% 100%,0 100%)", zIndex: -1 }} />
          ¡Prepárate para abrirlo!
          <svg viewBox="0 0 24 22" width={34} style={{ transform: `scale(${1 + Math.sin(f / 4.5) * 0.1})` }}><path d="M12 21C5 15 1 11.5 1 6.8C1 3.5 3.5 1 6.6 1C8.8 1 10.9 2.2 12 4.1C13.1 2.2 15.2 1 17.4 1C20.5 1 23 3.5 23 6.8C23 11.5 19 15 12 21Z" fill="#e8504f" /></svg>
        </div>
      </div>
      <Destello x={90} y={570} t={36} fase={3} />
      <Destello x={665} y={545} t={30} fase={14} />
      <Destello x={352} y={820} t={22} fase={8} />
      <Destello x={205} y={805} t={18} fase={20} color="#fff6d0" />
      <Destello x={610} y={420} t={20} fase={11} color="#fff6d0" />
      <Destello x={660} y={1210} t={26} fase={6} />
      <div style={{ position: "absolute", inset: 0, opacity: interpolate(f, [10, 24], [0, 1], CL) }}>
        <Confeti cantidad={46} semilla="e4" />
      </div>
    </AbsoluteFill>
  );
};

// ───────────────────────── Montaje
const ESCENAS: { desde: number; dur: number; C: React.FC }[] = [
  { desde: 0, dur: 60, C: Escena1 },
  { desde: 60, dur: 90, C: Escena2 },
  { desde: 150, dur: 90, C: Escena3 },
  { desde: 240, dur: 120, C: Escena4 },
];
const FUNDIDO = 8;

const Entrada: React.FC<{ children: React.ReactNode; fundir: boolean }> = ({ children, fundir }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: fundir ? interpolate(f, [0, FUNDIDO], [0, 1], CL) : 1 }}>{children}</AbsoluteFill>;
};

export const Aniversario: React.FC = () => {
  const { width } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#8acae7" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", transform: `scale(${width / W})`, transformOrigin: "0 0" }}>
        {ESCENAS.map(({ desde, dur, C }, i) => (
          <Sequence key={i} from={desde} durationInFrames={dur + (i < ESCENAS.length - 1 ? FUNDIDO : 0)} premountFor={30}>
            <Entrada fundir={i > 0}>
              <C />
            </Entrada>
          </Sequence>
        ))}
      </div>
    </AbsoluteFill>
  );
};
