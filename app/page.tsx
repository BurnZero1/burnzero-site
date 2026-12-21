"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// BurnZero • Homepage. All geometry, controls and styles are local to this file.
const demoURL = "/request-demo";
const links = [
  ["#how-it-works", "Cómo funciona"],
  ["#platform", "Plataforma"],
  ["#industries", "Industrias"],
  ["#contact", "Contacto"],
];

type Point = [number, number];
const unit = (v: number) => Math.max(0, Math.min(1, v));

// The relief is sampled once. Each line is a separate vertical cross section.
function makeRelief() {
  const rows = 96,
    cols = 164;
  function mountain(x: number, y: number) {
    const bell = (u: number, v: number, w: number, h: number) =>
      Math.exp(-(((x - u) / w) ** 2 + ((y - v) / h) ** 2));
    const coast = unit((1 - Math.abs(x)) * 5) * unit((1 - Math.abs(y)) * 5);
    const ridge =
      0.72 * bell(-0.25, -0.25, 0.43, 0.45) +
      0.44 * bell(0.32, -0.46, 0.36, 0.32) +
      0.35 * bell(0.55, 0.06, 0.34, 0.44) +
      0.31 * bell(-0.58, 0.22, 0.34, 0.36) +
      0.28 * bell(0.08, 0.57, 0.5, 0.28);
    const r = Math.sin(7 * x + 2 * Math.sin(4 * y) + 2 * y);
    const seam = Math.sin(12 * y + 4 * x + r * 1.5);
    const folds = Math.sin(25 * x + 5 * y + 1.8 * seam);
    const grain = Math.sin(49 * y + 24 * x + 2 * folds);
    return (
      coast *
      (0.02 +
        ridge * (1.05 + 0.18 * r + 0.12 * seam + 0.055 * folds + 0.021 * grain) +
        0.028 * (r + 1) +
        0.015 * (seam + 1) +
        0.007 * (1 + folds))
    );
  }
  return Array.from({ length: rows + 1 }, (_, j) => {
    const y = (j / rows) * 2 - 1;
    const profile = new Float32Array(cols + 1);
    for (let i = 0; i <= cols; i++) profile[i] = mountain((i / cols) * 2 - 1, y);
    return { y, profile };
  });
}

// Orthographic 3D projection. Angles, layer spacing, light and occlusion respond
// to the page and pointer. Nothing is repainted while the model is at rest.
function makeRenderer(ctx: CanvasRenderingContext2D) {
  const relief = makeRelief();
  const { cos, sin } = Math;
  return function draw(yaw: number, pitch: number, gap: number, inspect: number) {
    const scale = 268,
      a = cos(yaw),
      b = sin(yaw),
      h = sin(pitch),
      k = cos(pitch);
    const origin = 525 + gap * 65 + inspect * 34;
    const X: Point = [scale * a, scale * b * h],
      Y: Point = [-scale * b, scale * a * h];
    const project = (x: number, y: number, z: number): Point => [
      450 + X[0] * x + Y[0] * y,
      origin + X[1] * x + Y[1] * y - scale * k * z,
    ];
    ctx.setTransform(ctx.canvas.width / 900, 0, 0, ctx.canvas.height / 840, 0, 0);
    ctx.clearRect(0, 0, 900, 840);
    ctx.lineJoin = "round";
    const path = (points: Point[], close = false) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      if (close) ctx.closePath();
    };
    const line = (points: Point[], color: string, weight = 1) => {
      path(points);
      ctx.lineWidth = weight;
      ctx.strokeStyle = color;
      ctx.stroke();
    };
    const paint = (points: Point[], color: string | CanvasGradient) => {
      path(points, true);
      ctx.fillStyle = color;
      ctx.fill();
    };
    const grad = (from: Point, to: Point, colors: string[]) => {
      const c = ctx.createLinearGradient(...from, ...to);
      colors.forEach((color, i) => c.addColorStop(i / (colors.length - 1), color));
      return c;
    };
    const shadow = (y: number, width: number, height: number, opacity: number) => {
      ctx.save();
      ctx.translate(450, y);
      ctx.scale(width, height);
      const s = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      s.addColorStop(0, "rgba(0,0,0," + opacity + ")");
      s.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = s;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    };
    shadow(origin + 109, 415, 99, 0.87);
    const w = 1.08,
      d = 0.94;
    const face = (z: number, t: number, green: boolean) => {
      const top = (x: number, y: number) => project(x, y, z + t);
      const bot = (x: number, y: number) => project(x, y, z);
      const A = top(-w, -d),
        B = top(w, -d),
        C = top(w, d),
        D = top(-w, d);
      const E = bot(-w, d),
        F = bot(w, d),
        G = bot(w, -d);
      paint(
        [D, C, F, E],
        grad(
          D,
          C,
          green
            ? ["#628d21", "#c8ff5a", "#98d638", "#defe88"]
            : ["#657064", "#252d29", "#1b231f", "#414b41", "#758274"],
        ),
      );
      paint(
        [C, B, G, F],
        grad(
          C,
          B,
          green ? ["#c5fa62", "#6da31f", "#95d633", "#dcff8d"] : ["#353e37", "#151d19", "#101612", "#4a554b"],
        ),
      );
      paint(
        [A, B, C, D],
        grad(
          D,
          B,
          green ? ["#c4f84a", "#719633", "#2a491c", "#a5f238"] : ["#445347", "#26332a", "#16201a", "#405044"],
        ),
      );
      line([D, C, B, A, D], green ? "#edffb9" : "#96a094", 1.4);
      line([E, F, G], green ? "#beff53" : "#677063", 1.05);
      line([C, F], green ? "#efffae" : "#9da899", 1.5);
      if (green) {
        for (let i = 0; i < 44; i++) {
          const v = (i / 43) * 2 - 1;
          line([top(v * w, -d), top(v * w, d)], "rgba(228,255,139,.35)", 0.82);
          line([top(-w, v * d), top(w, v * d)], "rgba(21,50,13,.34)", 0.95);
        }
        line([top(-w, d), top(w, d), top(w, -d)], "#e4ff92", 2.4);
        ctx.save();
        path([D, C, B, A], true);
        ctx.clip();
        shadow(origin - (z + t) * scale * k - 25, 458, 194, 0.77);
        ctx.restore();
      } else {
        for (let i = 0; i < 17; i++) {
          const u = (i / 16) * 2 - 1;
          line([top(w * u, -d), top(w * u, d)], "#809c7c61", 0.85);
          line([top(-w, d * u), top(w, d * u)], "#809c7c61", 0.85);
        }
        for (const x of [-0.92, 0.92])
          for (const y of [-0.8, 0.8]) {
            line([top(x - 0.034, y), top(x + 0.034, y)], "#cad9c6", 1.35);
            line([top(x, y - 0.034), top(x, y + 0.034)], "#cad9c6", 1.35);
          }
        if (z === 0) {
          for (let i = 0; i <= 60; i++) {
            const x = -w + 0.055 + (i * (2 * w - 0.11)) / 60;
            line(
              [project(x, d, t * 0.87), project(x, d, t * (i % 5 === 0 ? 0.5 : 0.7))],
              "#bfcabf",
              i % 5 === 0 ? 1.5 : 0.92,
            );
          }
          ctx.save();
          ctx.transform(a, b * h, 0, k, ...project(-w + 0.07, d, 0.026));
          ctx.fillStyle = "#e1e8df";
          ctx.font = "bold 13px monospace";
          ctx.fillText("BURNZERO   /   CO₂", 0, 0);
          ctx.restore();
          for (let i = 0; i < 46; i++) {
            const y = -d + 0.08 + i * 0.018;
            const mark = project(w, y, t * 0.68);
            line([mark, project(w, y, t * 0.27)], "rgba(209,233,196,.68)", 0.65 + ((i * 7) % 5) * 0.4);
          }
        }
      }
    };
    const base = 0.159;
    const cert = base + 0.021 + gap * 0.246 + inspect * 0.136;
    const lid = cert + 0.079 + gap * 0.26 + inspect * 0.135;
    face(0, base, false);
    face(cert, 0.062, true);
    face(lid, 0.085, false);
    const datum = lid + 0.086;
    // Back-to-front slices hide the surfaces behind each ridge.
    const left = X[0] * 1.038,
      slope = X[1] * 1.038;
    const dz = scale * k * (1.07 - 0.08 * inspect);
    for (let j = 0; j < relief.length; j++) {
      const { y, profile } = relief[j];
      const center = project(0, y * 0.9, datum);
      const x0 = center[0] - left,
        y0 = center[1] - slope;
      const dx = (2 * left) / (profile.length - 1),
        dy = (2 * slope) / (profile.length - 1);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      for (let i = 0; i < profile.length; i++) ctx.lineTo(x0 + i * dx, y0 + i * dy - profile[i] * dz);
      const ink = ctx.createLinearGradient(x0, y0, x0 + left * 2, y0 + slope * 2);
      const edge = ctx.createLinearGradient(x0, y0, x0 + left * 2, y0 + slope * 2);
      for (let index = 0; index <= 16; index++) {
        const f = index / 16;
        const i = Math.round(f * (profile.length - 1));
        const v = profile[i],
          prev = profile[Math.max(0, i - 3)],
          next = profile[Math.min(profile.length - 1, i + 3)];
        const m = unit(0.31 + v * 0.58 + (next - prev) * 1.8 + Math.sin(7 * f + 3 * y) * 0.11);
        ink.addColorStop(
          f,
          "rgb(" +
            Math.round(14 + 61 * m) +
            "," +
            Math.round(25 + 73 * m) +
            "," +
            Math.round(20 + 39 * m) +
            ")",
        );
        edge.addColorStop(
          f,
          "rgb(" +
            Math.round(84 + 157 * m) +
            "," +
            Math.round(126 + 128 * m) +
            "," +
            Math.round(86 + 76 * m) +
            ")",
        );
      }
      ctx.lineTo(x0 + left * 2, y0 + slope * 2 + 1);
      ctx.lineTo(x0, y0 + 1);
      ctx.closePath();
      ctx.fillStyle = ink;
      ctx.fill();
      ctx.beginPath();
      for (let i = 0; i < profile.length; i++) ctx.lineTo(x0 + i * dx, y0 + i * dy - profile[i] * dz);
      ctx.strokeStyle = edge;
      ctx.lineWidth = j % 6 === 0 ? 1.75 : 1.03;
      ctx.stroke();
    }
    // Registration lines on the two front corners of the assembly.
    if (inspect > 0.02) {
      ctx.save();
      ctx.globalAlpha = inspect;
      ctx.setLineDash([3, 6]);
      for (const [x, y] of [
        [-w, d],
        [w, -d],
        [w, d],
      ]) {
        line([project(x, y, base), project(x, y, lid)], "#d5e7ca", 1.1);
      }
      ctx.restore();
    }
  };
}

// Lifecycle is local to this canvas, including cleanup on Next.js route changes.
function Relief() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [joined, setJoined] = useState(false);
  const [failed, setFailed] = useState(false);
  const animate = useRef<(value: boolean) => void>(() => {});
  useEffect(() => {
    const surface = canvas.current;
    const ctx = surface?.getContext("2d");
    if (!surface || !ctx) {
      setFailed(true);
      return;
    }
    const el = surface;
    const panel = el.closest("section") || el;
    const draw = makeRenderer(ctx);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      previous = 0,
      active = true,
      closed = false;
    let x = 0,
      y = 0,
      progress = 0;
    let yaw = 0.94,
      pitch = 0.39,
      spread = 0.08;
    function render(now: number) {
      frame = 0;
      if (!active || document.hidden) return;
      const speed = motion.matches ? 1 : 1 - Math.exp(-Math.min(48, now - previous || 16) / 143);
      previous = now;
      const turn = motion.matches ? 0.64 : 0.64 + x * 0.21 + progress * 0.33 + (closed ? 0.18 : 0);
      const tilt = motion.matches ? 0.46 : 0.46 - y * 0.074 + progress * 0.064;
      const distance = closed ? 0 : motion.matches ? 1 : 1 - progress;
      yaw += (turn - yaw) * speed;
      pitch += (tilt - pitch) * speed;
      spread += (distance - spread) * speed;
      const moving = Math.abs(yaw - turn) + Math.abs(tilt - pitch) + Math.abs(spread - distance) > 0.001;
      if (!moving) {
        yaw = turn;
        pitch = tilt;
        spread = distance;
      }
      draw(yaw, pitch, spread * 0.88, spread * 0.39);
      if (moving) request();
    }
    function request() {
      if (active && !frame && !document.hidden) frame = window.requestAnimationFrame(render);
    }
    function scroll() {
      if (!active) return;
      const r = panel.getBoundingClientRect();
      progress = unit((-r.top - 5) / Math.max(1, r.height * 0.69));
      request();
    }
    function resize() {
      const rect = el.getBoundingClientRect();
      const density = Math.min(2, window.devicePixelRatio || 1);
      const size = Math.max(1, Math.min(1450, Math.ceil(rect.width * density)));
      if (size !== el.width) {
        el.width = size;
        el.height = Math.round((size * 840) / 900);
      }
      scroll();
    }
    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || motion.matches) return;
      const rect = el.getBoundingClientRect();
      x = unit((event.clientX - rect.left) / rect.width) * 2 - 1;
      y = unit((event.clientY - rect.top) / rect.height) * 2 - 1;
      request();
    }
    function rest() {
      x = y = 0;
      request();
    }
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(([entry]) => {
            active = entry.isIntersecting;
            if (active) scroll();
          });
    observer?.observe(el);
    const size = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    size?.observe(el);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", rest);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("visibilitychange", scroll);
    motion.addEventListener("change", rest);
    animate.current = (value) => {
      closed = value;
      request();
    };
    resize();
    return () => {
      observer?.disconnect();
      size?.disconnect();
      window.cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", rest);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("visibilitychange", scroll);
      motion.removeEventListener("change", rest);
      animate.current = () => {};
    };
  }, []);
  return (
    <figure className="bz-figure">
      {failed ? (
        <div className="bz-fallback">
          <Contours />
        </div>
      ) : (
        <canvas
          ref={canvas}
          width="900"
          height="840"
          role="img"
          aria-label="Relieve en 3D sobre un certificado verde y una base de registros de emisiones."
        />
      )}
      {!failed && (
        <figcaption>
          <button
            type="button"
            className="bz-model-action"
            onClick={() => {
              animate.current(!joined);
              setJoined(!joined);
            }}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.45"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path d="M2 8 12 3 22 8 12 13Z" />
              <path d="m2 12 10 5 10-5m-20 4 10 5 10-5" />
            </svg>
            {joined ? "Separar capas" : "Unir capas"}
          </button>
        </figcaption>
      )}
    </figure>
  );
}

function Brand() {
  return (
    <a className="bz-brand" href="#inicio" aria-label="BurnZero, inicio">
      <Image src="/logo.png" alt="" width={40} height={40} priority unoptimized />
      <span>
        Burn<span>Zero</span>
      </span>
    </a>
  );
}
function Navigation() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    function outside(event: Event) {
      const target = event.target;
      if (target instanceof Element && !target.closest(".bz-header")) setOpen(false);
    }
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  return (
    <header
      className="bz-header"
      onClick={(e) => {
        if (e.target instanceof Element && e.target.closest("a")) setOpen(false);
      }}
    >
      <div className="bz-wrap bz-header-inner">
        <Brand />
        <a className="bz-nav-cta" href={demoURL}>
          Solicitar demo
        </a>
        <button
          ref={toggle}
          className="bz-menu"
          type="button"
          aria-expanded={open}
          aria-controls="bz-links"
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          onClick={() => setOpen(!open)}
        >
          <span />
          <span />
        </button>
        <nav
          id="bz-links"
          className={open ? "bz-links is-open" : "bz-links"}
          aria-label="Navegación principal"
        >
          {links.map(([url, text]) => (
            <a key={url} href={url}>
              {text}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}

const steps = [
  {
    title: "Registra las emisiones",
    text: "FleetMagic envía los consumos de combustible. BurnZero registra la deuda de CO₂ de cada empresa en Polygon y la mantiene pendiente hasta que tenga respaldo.",
    state: "Pendiente",
    certificate: "Por recibir",
    amount: "0",
    status: "PENDING",
  },
  {
    title: "Verifica el certificado",
    text: "La IA extrae del PDF el titular, el identificador y las toneladas compensadas. BurnZero compara esos datos con los registros pendientes de la empresa.",
    state: "Certificado verificado",
    certificate: "FONAFIFO",
    amount: "6.930",
    status: "PENDING",
  },
  {
    title: "Concilia y guarda la prueba",
    text: "Cuando coinciden la empresa y las toneladas, cada registro queda vinculado a su certificado. Tu equipo puede consultar la prueba en Polygon para una auditoría.",
    state: "Conciliado",
    certificate: "FONAFIFO",
    amount: "6.930",
    status: "COMPLETED",
  },
];

function Process() {
  const [stage, setStage] = useState(0);
  const item = steps[stage];
  return (
    <section id="how-it-works" className="bz-how bz-section">
      <div className="bz-wrap bz-how-grid">
        <div>
          <p className="bz-kicker">Cómo funciona</p>
          <h2>
            Del consumo <br />
            al certificado.
          </h2>
          <div className="bz-stages">
            {steps.map((step, i) => (
              <div key={step.title} className={i === stage ? "bz-stage is-active" : "bz-stage"}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={i === stage}
                    aria-disabled={i === stage}
                    aria-controls={"bz-step-" + i}
                    onClick={() => setStage(i)}
                  >
                    <span className="bz-number">0{i + 1}</span>
                    {step.title}
                    <span className="bz-plus" aria-hidden="true" />
                  </button>
                </h3>
                <p id={"bz-step-" + i} hidden={i !== stage}>
                  {step.text}
                </p>
              </div>
            ))}
          </div>
        </div>
        <div className="bz-sheet-wrap">
          <div className="bz-sheet">
            <div className="bz-sheet-top">
              <span>Acme Corp</span>
              <span>Ejemplo</span>
            </div>
            <div className="bz-sheet-debt">
              Deuda registrada
              <strong>
                6.930 <small>t CO₂</small>
              </strong>
            </div>
            <div className="bz-bars" data-step={stage} aria-hidden="true">
              {Array.from({ length: 71 }, (_, i) => (
                <span key={i} style={{ transitionDelay: i * 5 + "ms" }} />
              ))}
            </div>
            <dl aria-live="polite" aria-atomic="true">
              <div>
                <dt>Registros conciliados</dt>
                <dd>{stage === 2 ? "142" : "0"} de 142</dd>
              </div>
              <div>
                <dt>Certificado</dt>
                <dd>{item.certificate}</dd>
              </div>
              <div>
                <dt>Compensación verificada</dt>
                <dd>{item.amount} t CO₂</dd>
              </div>
              <div>
                <dt>Estado en Polygon</dt>
                <dd className="bz-mono">{item.status}</dd>
              </div>
            </dl>
            <div className="bz-sheet-footer">
              <span className="bz-state" data-ready={stage === 2}>
                <span aria-hidden="true" />
                {item.state}
              </span>
              <button type="button" onClick={() => setStage((stage + 1) % 3)}>
                {["Verificar PDF", "Conciliar", "Reiniciar"][stage]}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// A family of contour curves echoes the 3D cross sections in the final panel.
function Contours() {
  return (
    <svg
      className="bz-contours"
      viewBox="0 0 800 470"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {Array.from({ length: 62 }, (_, i) => (
        <path
          key={i}
          stroke="currentColor"
          strokeWidth="1"
          d={
            "M-50 " +
            (354 + i * 5) +
            " C 190 " +
            (310 - i * 3) +
            " 158 " +
            (90 + i * 8) +
            " 390 " +
            (118 + i * 5) +
            " S 571 " +
            (-150 + i * 14) +
            " 890 " +
            (-26 + i * 7)
          }
        />
      ))}
    </svg>
  );
}

const audiences = [
  [
    "Distribuidores de combustible",
    "Registra las emisiones de cada cliente a partir de sus consumos y vincula los certificados a la empresa correspondiente.",
  ],
  [
    "Empresas industriales y flotas",
    "Consulta la deuda por operación, tipo de combustible y volumen. Identifica qué consumos todavía necesitan respaldo.",
  ],
  [
    "Equipos de sostenibilidad",
    "Prepara reportes ESG con las emisiones registradas, los certificados de compensación y el saldo pendiente de cada periodo.",
  ],
  [
    "Auditores y consultores",
    "Sigue el recorrido de una compensación desde el registro original hasta el PDF del certificado y la referencia de la transacción en Polygon.",
  ],
];

function Platform() {
  return (
    <section className="bz-platform bz-section" id="platform">
      <div className="bz-wrap">
        <div className="bz-platform-intro">
          <p className="bz-kicker">Plataforma</p>
          <h2>
            Toda la evidencia <em>en un solo lugar.</em>
          </h2>
        </div>
        <div className="bz-features">
          <article>
            <svg width="64" height="50" viewBox="0 0 64 50" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => (
                <path key={i} d={"M3 " + (3 + i * 4) + " l23 13 34 -13"} />
              ))}
            </svg>
            <h3>Deuda por empresa</h3>
            <p>
              Consulta en el panel lo emitido y lo compensado. Revisa el detalle por combustible y volumen sin
              mezclar las cuentas de tus clientes.
            </p>
          </article>
          <article>
            <svg width="64" height="50" viewBox="0 0 64 50" aria-hidden="true">
              {Array.from({ length: 7 }, (_, i) => (
                <ellipse key={i} cx={18 + i * 4.7} cy="25" rx="15" ry="20" />
              ))}
            </svg>
            <h3>Conciliación verificable</h3>
            <p>
              Relaciona los datos extraídos de cada certificado con los registros de CO₂. Consulta qué
              toneladas cubre y la prueba de la operación en Polygon.
            </p>
          </article>
          <article>
            <svg width="64" height="50" viewBox="0 0 64 50" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => (
                <path key={i} d={"M" + (3 + i * 6) + " 45 V" + (27 - i * 2.6) + "l-3 -4"} />
              ))}
            </svg>
            <h3>API y reportes ESG</h3>
            <p>
              Conecta tus sistemas de operación y cumplimiento con BurnZero. Utiliza los registros conciliados
              como respaldo para tus informes de sostenibilidad.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

export default function BurnZeroLandingPage() {
  return (
    <div className="bz-site" lang="es" id="inicio">
      <style>{css}</style>
      <a className="bz-skip" href="#bz-main">
        Saltar al contenido
      </a>
      <Navigation />
      <main id="bz-main">
        <section className="bz-hero">
          <div className="bz-wrap bz-opening">
            <div className="bz-copy">
              <p className="bz-kicker">Conciliación de CO₂</p>
              <h1>
                Cada tonelada,<em>con su respaldo.</em>
              </h1>
              <p className="bz-lede">
                BurnZero vincula tus emisiones de CO₂ con los certificados de compensación y deja una prueba
                en blockchain para cada auditoría.
              </p>
              <div className="bz-actions">
                <a className="bz-button" href={demoURL}>
                  Agendar demo
                </a>
                <a className="bz-link" href="#how-it-works">
                  Cómo funciona
                </a>
              </div>
            </div>
            <Relief />
          </div>
        </section>
        <Process />
        <Platform />
        <section id="industries" className="bz-industries bz-section">
          <div className="bz-wrap bz-industries-inner">
            <div>
              <p className="bz-kicker">Industrias</p>
              <h2>Una misma prueba para cada equipo.</h2>
            </div>
            <div className="bz-audiences">
              {audiences.map(([title, text], i) => (
                <details key={title} open={i === 0}>
                  <summary>
                    {title}
                    <span aria-hidden="true" className="bz-plus" />
                  </summary>
                  <p>{text}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section id="contact" className="bz-contact">
          <div className="bz-wrap">
            <Contours />
            <div className="bz-contact-copy">
              <p className="bz-kicker">Contacto</p>
              <h2>
                Veamos un caso <em>de tu empresa.</em>
              </h2>
              <p className="bz-lede">
                En la demo te mostramos cómo pasar de un registro de consumo a una compensación con evidencia
                verificable.
              </p>
              <div className="bz-actions">
                <a href={demoURL} className="bz-button">
                  Agendar demo
                </a>
                <a className="bz-link" href={demoURL}>
                  Contactar ventas
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="bz-footer">
        <div className="bz-wrap">
          <Brand />
          <a href="mailto:chamorro@burn-zero.com">chamorro@burn-zero.com</a>
          <span>© 2026 BurnZero. Todos los derechos reservados.</span>
        </div>
      </footer>
    </div>
  );
}

const css = `
/* Styles are scoped so the demo route can keep its existing theme. */
.bz-site{
 --bg:#0e1210;--white:#f5f7f1;--lime:#b7ed69;--tone:#bac1bb;
 --line:#ffffff24;--ink:#172219;--soft:#f4f6f0;--edge:#1d331b30;
 --sans:"Helvetica Neue",Helvetica,Arial,sans-serif;
 --serif:Georgia,"Times New Roman",serif;
 --mono:"SFMono-Regular",Consolas,"Liberation Mono",monospace;
 --nav:82px;--gutter:clamp(24px,6.9vw,132px);
 position:relative; isolation:isolate; font:400 1rem/1.5 var(--sans);
 background:var(--bg);color:var(--white);text-align:left;
 -webkit-font-smoothing:antialiased;overflow-wrap:break-word;
}
.bz-site *,.bz-site *:before,.bz-site *:after{box-sizing:border-box}
.bz-site :where(figure,p,h1,h2,h3,dl,dt,dd,button){margin:0;padding:0}
.bz-site :where(h1,h2,h3){color:inherit;font-family:var(--sans);text-wrap:balance}
.bz-site button,.bz-site a,.bz-site summary{font:inherit;color:inherit;letter-spacing:inherit;-webkit-tap-highlight-color:transparent;cursor:pointer;touch-action:manipulation}
.bz-site button{background:none;border:0;text-align:inherit}
.bz-site a{text-decoration:none}
.bz-site svg,.bz-site img,.bz-site canvas{display:block}
.bz-site :focus-visible{outline:3px solid #739ce7;outline-offset:5px}
.bz-site ::selection{background:#c4ec88;color:#0c2518}
.bz-site :is(main,section)[id]{scroll-margin-top:var(--nav)}
.bz-site .bz-skip{position:absolute;z-index:10;padding:12px 24px;left:3%;top:0;transform:translateY(-130%);background:var(--lime);color:var(--bg)}
.bz-site .bz-skip:focus{transform:none}
.bz-wrap{width:calc(100% - var(--gutter) * 2);max-width:1460px;margin-inline:auto}
.bz-header{position:sticky;top:0;z-index:9;background:rgba(14,18,16,.96);border-bottom:1px solid var(--line)}
.bz-header-inner,.bz-links,.bz-site .bz-brand,.bz-actions,.bz-footer .bz-wrap{display:flex;align-items:center}
.bz-header-inner{height:calc(var(--nav) - 1px);justify-content:space-between;gap:20px}
.bz-site .bz-brand{gap:10px;font:600 1.53rem/1 var(--sans);letter-spacing:-.055em;color:var(--lime);width:fit-content;white-space:nowrap}
.bz-brand>span>span{color:var(--white)}
.bz-brand img{width:37px;height:37px;object-fit:contain;border-radius:5px}
.bz-links{gap:clamp(22px,3vw,50px);font-size:.945rem;color:#cdd2cd}
.bz-links a{transition:color .18s}
.bz-links a:hover,.bz-footer a:hover{color:var(--lime)}
.bz-site .bz-nav-cta{order:3;display:inline-flex;align-items:center;justify-content:center;padding:0 23px;height:44px;border:1px solid #c5cfc36b;border-radius:7px;font-size:.94rem;font-weight:500;transition:background .2s,color .2s}
.bz-site .bz-nav-cta:hover{background:var(--white);color:var(--bg)}
.bz-site .bz-menu{display:none}
.bz-hero{overflow:hidden;background:radial-gradient(ellipse 38% 62% at 73% 51%,#1a261a 0%,transparent 91%),var(--bg)}
.bz-opening{display:grid;grid-template-columns:49% 51%;align-items:center;min-height:clamp(630px,calc(94svh - var(--nav)),920px);padding:clamp(44px,4vw,80px) 0 clamp(58px,5.5vw,108px)}
.bz-copy{position:relative;z-index:1}
.bz-site .bz-kicker{display:flex;align-items:center;gap:14px;font:500 .78rem/1.4 var(--mono);text-transform:uppercase;letter-spacing:.125em;color:var(--lime);margin:0 0 clamp(20px,2vw,36px)}
.bz-kicker:before{content:"";width:32px;height:1px;background:currentColor}
.bz-site h1,.bz-site h2{font-weight:500;line-height:1.045;letter-spacing:-.059em}
.bz-site h1{font-size:clamp(3.1rem,6vw,6.6rem)}
.bz-site h1 em,.bz-site h2 em{display:block;color:var(--lime);font:italic 400 1.057em/1.08 var(--serif);letter-spacing:-.054em;margin-left:-.015em}
.bz-site .bz-lede{font-size:clamp(1.08rem,1.39vw,1.32rem);line-height:1.58;letter-spacing:-.012em;color:var(--tone);max-width:26em;margin-top:clamp(22px,2.15vw,40px);text-wrap:pretty}
.bz-actions{flex-wrap:wrap;gap:18px clamp(24px,2.45vw,42px);margin-top:clamp(30px,3vw,50px)}
.bz-site .bz-button,.bz-site .bz-link{display:inline-flex;align-items:center;justify-content:center;font-size:1rem;letter-spacing:-.015em}
.bz-site .bz-button{background:var(--lime);color:#122008;border-radius:7px;padding:0 27px;min-height:54px;font-weight:600;transition:background .2s,transform .2s}
.bz-site .bz-button:hover{background:#cefa8e;transform:translateY(-2px)}
.bz-site .bz-link{min-height:44px;position:relative;font-weight:500}
.bz-link:after{content:"";position:absolute;left:0;right:0;bottom:6px;height:1px;background:#e1f1dc66;transition:background .2s,transform .2s;transform-origin:left}
.bz-link:hover:after{background:var(--lime);transform:scaleX(.82)}
.bz-figure{position:relative;width:110%;margin-left:-4%;justify-self:start}
.bz-figure canvas,.bz-fallback{width:100%;height:auto;aspect-ratio:900/840;touch-action:pan-y pinch-zoom}
.bz-fallback{display:grid;place-content:center;color:var(--lime)}
.bz-figure figcaption{position:absolute;bottom:-13px;left:0;right:0;display:flex;justify-content:center}
.bz-site .bz-model-action{display:flex;align-items:center;gap:9px;font-size:.895rem;color:#c6cfc3;height:44px;padding:0 15px;transition:color .2s}
.bz-model-action svg{color:var(--lime)}
.bz-site .bz-model-action:hover{color:var(--lime)}
.bz-section,.bz-contact{padding-block:clamp(85px,8.5vw,155px)}
.bz-site h2{font-size:clamp(2.6rem,4.65vw,5.25rem)}
.bz-how,.bz-industries{background:var(--soft);color:var(--ink)}
.bz-how .bz-kicker,.bz-industries .bz-kicker{color:#3f6325}
.bz-how-grid,.bz-industries-inner{display:grid;grid-template-columns:43% 49%;justify-content:space-between;align-items:center}
.bz-stages{margin-top:clamp(36px,4vw,68px);border-top:1px solid var(--edge)}
.bz-stage,.bz-audiences details{border-bottom:1px solid var(--edge)}
.bz-stage h3{font-size:clamp(1.1rem,1.52vw,1.6rem);font-weight:500;letter-spacing:-.032em}
.bz-stage h3 button,.bz-audiences summary{width:100%;display:flex;align-items:center;gap:20px;padding:24px 0;line-height:1.27}
.bz-stage h3 button{cursor:pointer}
.bz-stage .bz-number{font:400 .875rem/1.2 var(--mono);letter-spacing:0;color:#586857}
.bz-stage.is-active .bz-number{color:#3f6721}
.bz-stage.is-active button{cursor:default}
.bz-stage p,.bz-audiences p,.bz-features p{color:#526052;font-size:1.025rem;line-height:1.67;text-wrap:pretty}
.bz-stage p{padding:0 22px 26px 37px}
.bz-plus{position:relative;display:block;width:18px;height:18px;flex:0 0 18px;margin-left:auto}
.bz-plus:before,.bz-plus:after{content:"";position:absolute;top:50%;left:0;height:1.5px;background:currentColor;width:100%;transition:transform .23s}
.bz-plus:after{transform:rotate(90deg)}
.is-active .bz-plus:after,.bz-audiences [open] .bz-plus:after{transform:rotate(0deg)}
.bz-sheet-wrap{display:grid;place-items:center;padding:clamp(26px,4.2vw,70px);background-color:#e0e7d9;background-image:radial-gradient(#3d5d392b .9px,transparent 1px);background-size:13px 13px;min-height:100%;border-radius:10px}
.bz-sheet{width:100%;max-width:490px;background:#fff;color:#162419;padding:clamp(24px,2.6vw,44px);box-shadow:0 24px 50px -20px #1c331d38,0 2px 6px #1c331d0a;border:1px solid #d8e1d5;border-radius:4px;font-variant-numeric:tabular-nums}
.bz-sheet-top,.bz-sheet-footer,.bz-sheet dl div{display:flex;align-items:center;justify-content:space-between;gap:12px}
.bz-sheet-top{font-weight:600;font-size:1.12rem;letter-spacing:-.025em;padding-bottom:19px;border-bottom:1px solid var(--edge)}
.bz-sheet-top span+span,.bz-mono{font:500 .79rem/1.4 var(--mono);letter-spacing:.065em;color:#566653;text-transform:uppercase}
.bz-sheet-debt{margin-top:25px;font-size:.94rem;color:#536252}
.bz-sheet-debt strong{display:block;font-size:clamp(2.8rem,4.4vw,5rem);font-weight:500;line-height:1.25;letter-spacing:-.058em;color:var(--ink)}
.bz-sheet-debt small{font-size:.43em;letter-spacing:-.04em}
.bz-bars{margin:18px 0 24px;display:flex;gap:2px;height:40px;align-items:end}
.bz-bars span{flex:1;height:100%;background:#dbe2d7;transition:background .2s, height .3s}
.bz-bars span:nth-child(5n+1){height:79%}
.bz-bars[data-step="1"] span{background:#91b95b}
.bz-bars[data-step="2"] span{background:#446e24;height:100%}
.bz-sheet dl{font-size:.935rem}
.bz-sheet dl div{padding:9px 0}
.bz-sheet dt{color:#526352}
.bz-sheet dd{text-align:right;font-weight:500}
.bz-sheet-footer{margin-top:18px;padding-top:20px;border-top:1px dashed #afbdac;font-size:.92rem;flex-wrap:wrap}
.bz-state{display:flex;align-items:center;gap:7px}
.bz-state>span{width:8px;height:8px;border-radius:50%;background:#d89124}
.bz-state[data-ready="true"]>span{background:#4a801c}
.bz-sheet-footer button{background:#1d301f;color:#f4f7f3;font-size:.89rem;min-height:44px;padding:0 16px;text-align:center;border-radius:5px;transition:background .2s}
.bz-sheet-footer button:hover{background:#345630}
.bz-platform{background:#142019}
.bz-platform-intro{display:grid;grid-template-columns:33% 67%;align-items:start}
.bz-platform .bz-kicker{margin-top:12px}
.bz-features{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5%;margin-top:clamp(50px,6vw,110px);border-top:1px solid #f5fff439;padding-top:clamp(36px,4vw,72px)}
.bz-features svg{stroke:var(--lime);stroke-width:1.15;fill:none;margin-bottom:30px}
.bz-features h3{font-weight:500;font-size:clamp(1.45rem,1.95vw,2rem);line-height:1.25;letter-spacing:-.037em}
.bz-features p{color:#bcc9bf;margin-top:16px}
.bz-industries-inner{align-items:start}
.bz-industries h2{font-size:clamp(2.5rem,4.15vw,4.85rem)}
.bz-audiences{border-top:1px solid var(--edge)}
.bz-audiences summary{font-weight:500;font-size:clamp(1.165rem,1.6vw,1.75rem);letter-spacing:-.027em;list-style:none}
.bz-audiences summary::-webkit-details-marker{display:none}
.bz-audiences p{max-width:50ch;padding:0 26px 28px 0}
.bz-audiences summary:hover,.bz-stage button:hover{color:#466d27}
.bz-contact{position:relative;overflow:hidden}
.bz-contact-copy{position:relative;z-index:1;width:55%}
.bz-contact .bz-contours{color:#bcec7d;opacity:.68;position:absolute;width:67%;height:100%;top:0;right:-6%;mask-image:linear-gradient(90deg,transparent 0%,black 60%);-webkit-mask-image:linear-gradient(90deg,transparent 0%,black 60%)}
.bz-footer{border-top:1px solid var(--line);font-size:.93rem}
.bz-footer .bz-wrap{padding-block:35px;justify-content:space-between;gap:24px}
.bz-footer .bz-wrap>span{font-size:.89rem;color:var(--tone)}
@media(min-width:1600px){
 .bz-figure{max-width:850px}
}
@media(max-width:1080px){
 .bz-site{--gutter:5vw}
 .bz-figure{width:108%;margin-left:-3%}
 .bz-links{font-size:.9rem;gap:18px}
 .bz-how-grid,.bz-industries-inner{grid-template-columns:44% 51%}
 .bz-sheet-wrap{padding:26px}
 .bz-copy .bz-lede{max-width:96%}
}
@media(max-width:900px){
 .bz-site{--nav:72px}
 .bz-header-inner{gap:16px}
 .bz-site .bz-nav-cta{order:initial;margin-left:auto}
 .bz-site .bz-menu{display:grid;gap:6px;align-content:center;justify-content:center;width:44px;height:44px;margin-right:-9px}
 .bz-menu span{display:block;width:23px;height:1.5px;background:currentColor;transition:transform .2s}
 .bz-menu[aria-expanded="true"] span:first-child{transform:translateY(3.75px) rotate(45deg)}
 .bz-menu[aria-expanded="true"] span+span{transform:translateY(-3.75px) rotate(-45deg)}
 .bz-links{position:absolute;top:100%;left:0;right:0;display:none;background:var(--bg);padding:8px var(--gutter) 26px;border-bottom:1px solid var(--line);font-size:1.12rem;max-height:calc(100svh - var(--nav));overflow:auto}
 .bz-links.is-open{display:block}
 .bz-links a{display:block;padding:15px 0;border-top:1px solid var(--line)}
 .bz-opening{min-height:580px}
 .bz-how-grid,.bz-industries-inner{grid-template-columns:minmax(0,1fr);gap:46px}
 .bz-sheet-wrap{padding:52px 28px}
 .bz-sheet{max-width:520px;padding:34px}
 .bz-stages{margin-top:34px}
 .bz-features{grid-template-columns:minmax(0,1fr);gap:36px}
 .bz-features article{display:grid;grid-template-columns:80px 1fr;column-gap:18px}
 .bz-features svg{grid-row:1/3}
 .bz-features p{margin-top:10px}
 .bz-platform-intro{display:block}
 .bz-contact-copy{width:73%}
 .bz-footer .bz-wrap{flex-wrap:wrap}
 .bz-footer .bz-wrap>span{width:100%}
}
@media(max-width:760px){
 .bz-site{--gutter:clamp(20px,6vw,44px);--nav:68px}
 .bz-site .bz-brand{font-size:1.29rem;gap:7px}
 .bz-brand img{width:31px;height:31px}
 .bz-header-inner{gap:10px}
 .bz-site .bz-nav-cta{font-size:.88rem;min-height:40px;height:auto;padding:0 14px}
 .bz-hero{background:radial-gradient(ellipse 76% 34% at 50% 72%,#1b291a 0%,transparent 94%),var(--bg)}
 .bz-opening{grid-template-columns:100%;min-height:auto;padding:clamp(47px,9vw,70px) 0 44px;row-gap:16px}
 .bz-site h1{font-size:clamp(2.5rem,11.75vw,4.95rem)}
 .bz-site h2{font-size:clamp(2.4rem,9.35vw,3.5rem)}
 .bz-site .bz-kicker{font-size:.76rem;gap:11px;margin-bottom:18px;letter-spacing:.105em}
 .bz-kicker:before{width:24px}
 .bz-site .bz-lede{font-size:1.04rem;line-height:1.52;max-width:35em;margin-top:21px}
 .bz-actions{margin-top:25px;gap:7px 23px}
 .bz-site .bz-button,.bz-site .bz-link{font-size:.94rem}
 .bz-site .bz-button{padding:0 21px;min-height:49px}
 .bz-figure{width:105%;margin:0;justify-self:center;max-width:540px}
 .bz-figure figcaption{bottom:-19px}
 .bz-section,.bz-contact{padding-block:70px}
 .bz-stage h3 button,.bz-audiences summary{gap:14px;padding-block:20px}
 .bz-stage p,.bz-audiences p,.bz-features p{font-size:1rem;line-height:1.55}
 .bz-stage p{padding:0 0 23px 31px}
 .bz-audiences p{padding:0 12px 22px 0}
 .bz-how-grid,.bz-industries-inner{gap:34px}
 .bz-platform .bz-kicker{margin-top:0}
 .bz-features{margin-top:33px;padding-top:33px}
 .bz-features article{grid-template-columns:54px 1fr;gap:0 15px}
 .bz-features svg{width:46px;height:37px;margin-bottom:0}
 .bz-features h3{font-size:1.32rem}
 .bz-contact-copy{width:100%}
 .bz-contact{padding-bottom:153px}
 .bz-contact .bz-contours{width:132%;height:200px;right:-14%;top:auto;bottom:-42px;mask-image:linear-gradient(transparent,#000);-webkit-mask-image:linear-gradient(transparent,#000)}
 .bz-footer .bz-wrap{display:grid;justify-content:start;gap:17px;padding-block:30px}
}
@media(max-width:510px){
 .bz-sheet-wrap{padding:20px 12px}
 .bz-sheet{padding:21px 17px}
 .bz-sheet dl{font-size:.875rem}
 .bz-sheet-footer{font-size:.875rem}
 .bz-sheet-footer button{padding:0 13px}
 .bz-sheet-debt strong{font-size:2.75rem}
 .bz-bars{gap:1.5px;height:32px}
}
@media(max-width:380px){
 .bz-site{--gutter:16px}
 .bz-site .bz-brand{font-size:1.16rem;gap:5px}
 .bz-brand img{width:26px;height:26px}
 .bz-header-inner{gap:6px}
 .bz-site .bz-nav-cta{padding:0 11px;font-size:.84rem}
 .bz-site h1{font-size:11.7vw}
 .bz-actions{gap:8px 16px}
 .bz-site .bz-button{padding:0 16px}
 .bz-site .bz-link,.bz-site .bz-button{font-size:.89rem}
 .bz-sheet-wrap{padding:0;background:none}
 .bz-sheet{padding:18px 12px}
}
@media(prefers-reduced-motion:reduce){
 .bz-site *,.bz-site *:after,.bz-site *:before{transition:none!important;animation:none!important}
 .bz-site .bz-button:hover{transform:none}
}
`;
