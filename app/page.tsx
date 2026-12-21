"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// BurnZero • Homepage. All geometry, controls and styles are local to this file.
const demoURL = "/request-demo";
const links = [
  ["#como-funciona", "Cómo funciona"],
  ["#platform", "Plataforma"],
  ["#evidencia", "Evidencia"],
  ["#industries", "Industrias"],
  ["#preguntas", "Preguntas"],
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
  const [inspected, setInspected] = useState(false);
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
      inspecting = false,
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
      const distance = closed
        ? 0
        : inspecting
          ? 1.14
          : motion.matches
            ? 1
            : 1 - unit((progress - 0.22) / 0.78);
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
      el.parentElement?.toggleAttribute(
        "data-reveal",
        progress > 0.05 && progress < 0.6 && !motion.matches && !closed,
      );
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
      inspecting = !value;
      closed = value;
      scroll();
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
    <figure className="bz-figure" data-detail={inspected && !joined} data-closed={joined}>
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
          aria-label="Tres capas en 3D. El relieve representa el impacto ambiental, la capa verde es el certificado de compensación y la base es el registro en blockchain."
        />
      )}
      {!failed && (
        <figcaption>
          <div className="bz-labels" aria-hidden="true">
            <span>Impacto ambiental</span>
            <span>Certificado</span>
            <span>Registro en blockchain</span>
          </div>
          <button
            type="button"
            className="bz-model-action"
            onClick={() => {
              if (!inspected) {
                setInspected(true);
                animate.current(false);
                return;
              }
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
            {!inspected ? "Explorar capas" : joined ? "Separar capas" : "Unir capas"}
          </button>
        </figcaption>
      )}
    </figure>
  );
}

function Brand() {
  return (
    <a className="bz-brand" href="#inicio" aria-label="BurnZero, inicio">
      <Image src="/brand-logo.png" alt="" width={53} height={53} priority unoptimized />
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

const pdfUrl = "/BurnZero-ejemplo.pdf";
// This is a separate reference from the former site, not proof of the fictional record below.
const testTxHash = "0x529f6cd24d243b1b5fd1ac73d501ca6222a716ab62f88784606074a4040f309b";
const testTransaction = "https://sepolia.etherscan.io/tx/" + testTxHash;
const lots = [
  ["01–07 sep", 34, 1590],
  ["08–14 sep", 35, 1710],
  ["15–21 sep", 36, 1870],
  ["22–30 sep", 37, 1760],
] as const;
const volume = lots.reduce((sum, lot) => sum + lot[2], 0);
const count = lots.reduce((sum, lot) => sum + lot[1], 0);
const fmt = (v: number) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f");
const tour = [
  {
    name: "Emisiones",
    title: "Registra las emisiones",
    help: "Agrupa el consumo por empresa y periodo. En este ejemplo hay 142 registros pendientes de compensación.",
    status: "Pendiente",
  },
  {
    name: "Certificado",
    title: "Comprueba el certificado",
    help: "BurnZero compara el titular y las toneladas del PDF con los datos de la empresa. También revisa si la transferencia ya se utilizó.",
    status: "Verificado",
  },
  {
    name: "Evidencia",
    title: "Consulta el resultado",
    help: "Cada registro queda vinculado al certificado. Revisa la conciliación y descarga el resumen que compartirías con auditoría.",
    status: "Conciliado",
  },
];

function Process() {
  const [stage, setStage] = useState(0);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = section.current;
    if (!node) return;
    const allowed = window.matchMedia(
      "(min-width: 1024px) and (min-height: 805px) and (prefers-reduced-motion: no-preference)",
    );
    let raf = 0,
      last = -1;
    function read() {
      raf = 0;
      if (!allowed.matches || !node) return;
      const rect = node.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= innerHeight) return;
      const progress = unit((82 - rect.top) / Math.max(1, rect.height - (innerHeight - 82)));
      const next = progress < 0.28 ? 0 : progress < 0.7 ? 1 : 2;
      if (next !== last) {
        last = next;
        setStage(next);
      }
    }
    const update = () => {
      if (!raf && allowed.matches) raf = requestAnimationFrame(read);
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    allowed.addEventListener("change", update);
    update();
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      allowed.removeEventListener("change", update);
      cancelAnimationFrame(raf);
    };
  }, []);
  const step = tour[stage];
  const done = stage === 2;
  return (
    <section id="como-funciona" ref={section} className="bzt-track">
      <span id="how-it-works" className="bz-anchor" />
      <div className="bzt-pin">
        <div className="bz-wrap">
          <div className="bzt-heading">
            <div>
              <p className="bz-kicker">Cómo funciona</p>
              <h2>Del consumo al certificado.</h2>
            </div>
            <div className="bzt-tabs" role="group" aria-label="Etapas de la demostración">
              {tour.map((part, i) => (
                <button type="button" key={part.name} aria-pressed={i === stage} onClick={() => setStage(i)}>
                  <span>0{i + 1}</span>
                  {part.name}
                </button>
              ))}
            </div>
          </div>
          <div className="bzt-window" data-stage={stage}>
            <div className="bzt-bar">
              <span>
                Flota Modelo <small>Septiembre de 2026</small>
              </span>
              <span>Datos simulados</span>
            </div>
            <div className="bzt-split">
              <div className="bzt-data">
                <div className="bzt-summary">
                  <div>
                    Emisiones registradas
                    <strong>
                      {fmt(volume)} <small>t CO₂</small>
                    </strong>
                  </div>
                  <div>
                    Saldo pendiente
                    <strong>
                      {fmt(done ? 0 : volume)} <small>t CO₂</small>
                    </strong>
                  </div>
                </div>
                <div className="bzt-table">
                  <table>
                    <caption>Registros de emisiones de septiembre por periodo</caption>
                    <thead>
                      <tr>
                        <th>Periodo</th>
                        <th>Registros</th>
                        <th>t CO₂</th>
                        <th>Conciliados</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lots.map(([period, n, t], i) => (
                        <tr key={period}>
                          <td>{period}</td>
                          <td>{n}</td>
                          <td>{fmt(t)}</td>
                          <td>
                            <i style={{ transitionDelay: i * 80 + "ms" }} />
                            {done ? n : 0} de {n}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="bzt-progress">
                  <span>
                    {done ? count : 0} de {count} registros conciliados
                  </span>
                  <span>{done ? "100" : "0"} %</span>
                </div>
                <div className="bzt-meter">
                  <span />
                </div>
              </div>
              <div className="bzt-detail" aria-live="polite" aria-atomic="true">
                <div className="bzt-state">
                  <i />
                  {step.status}
                </div>
                <h3>{step.title}</h3>
                <p>{step.help}</p>
                <div className="bzt-mini" key={stage}>
                  {stage === 0 ? (
                    <div className="bzt-rows">
                      <span>Consumo de combustible</span>
                      <strong>142 registros</strong>
                      <svg viewBox="0 0 140 42" aria-hidden="true">
                        {Array.from({ length: 28 }, (_, i) => (
                          <path
                            key={i}
                            style={{ animationDelay: i * 15 + "ms" }}
                            d={"M" + (2 + i * 5) + " 42V" + (3 + ((i * 47) % 32))}
                          />
                        ))}
                      </svg>
                    </div>
                  ) : stage === 1 ? (
                    <div className="bzt-paper">
                      <span className="bzt-fold" aria-hidden="true">
                        PDF
                      </span>
                      <div>
                        <strong>CERT-DEMO-042</strong>
                        <span>Titular y volumen coinciden</span>
                      </div>
                    </div>
                  ) : (
                    <div className="bzt-paper">
                      <svg
                        aria-hidden="true"
                        width="38"
                        height="38"
                        viewBox="0 0 40 40"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <circle cx="20" cy="20" r="17" />
                        <path d="m11 20 6 6 12-13" />
                      </svg>
                      <div>
                        <strong>{fmt(volume)} t CO₂ conciliadas</strong>
                        <span>Saldo pendiente de 0 t CO₂</span>
                      </div>
                    </div>
                  )}
                </div>
                <div className="bzt-controls">
                  {done ? (
                    <>
                      <a href="#evidencia" className="bzt-next">
                        Ver evidencia
                      </a>
                      <a href={demoURL}>Solicitar demo</a>
                      <button type="button" onClick={() => setStage(0)}>
                        Reiniciar
                      </button>
                    </>
                  ) : (
                    <button type="button" className="bzt-next" onClick={() => setStage(stage + 1)}>
                      {stage === 0 ? "Verificar PDF de ejemplo" : "Conciliar registros"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ContextBand() {
  return (
    <section className="bzt-context" id="problema">
      <div className="bz-wrap">
        <h2>¿Qué certificado cubre cada consumo?</h2>
        <p>
          Los consumos están en una hoja de cálculo y los certificados llegan por correo. BurnZero reúne
          ambos, comprueba a quién pertenecen y muestra qué toneladas siguen pendientes.
        </p>
      </div>
    </section>
  );
}

function TransactionReference() {
  const hash = useRef<HTMLElement>(null);
  const [copyState, setCopyState] = useState<"ready" | "copied" | "manual">("ready");

  useEffect(() => {
    if (copyState === "ready") return;
    const timer = window.setTimeout(() => setCopyState("ready"), copyState === "copied" ? 2400 : 6000);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  async function copyHash() {
    try {
      await navigator.clipboard.writeText(testTxHash);
      setCopyState("copied");
    } catch {
      const selection = window.getSelection();
      if (hash.current && selection) {
        const range = document.createRange();
        range.selectNodeContents(hash.current);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      setCopyState("manual");
    }
  }

  return (
    <div className="bzt-tx">
      <div className="bzt-tx-heading">
        <span>Hash de transacción</span>
        <button
          type="button"
          className="bzt-copy-hash"
          onClick={copyHash}
          aria-label={copyState === "copied" ? "Hash copiado" : "Copiar hash de transacción"}
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            {copyState === "copied" ? (
              <path d="m3 10 5 5 9-10" />
            ) : (
              <>
                <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
                <path d="M3 13.5a2 2 0 0 1-1-1.7V4a2 2 0 0 1 2-2h7.8a2 2 0 0 1 1.7 1" />
              </>
            )}
          </svg>
          {copyState === "copied" ? "Copiado" : "Copiar"}
        </button>
      </div>
      <code ref={hash} dir="ltr" className="bzt-hash">
        {testTxHash}
      </code>
      <span role="status" className={copyState === "manual" ? "bzt-copy-help" : "bzt-copy-status"}>
        {copyState === "manual"
          ? "Usa la opción Copiar sobre el hash seleccionado."
          : copyState === "copied"
            ? "Hash copiado."
            : ""}
      </span>
      <a
        className="bzt-explorer"
        href={testTransaction}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="ver en blockchain (Etherscan de Sepolia, se abre en otra pestaña)"
      >
        ver en blockchain
        <svg
          width="17"
          height="17"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 16 16 4M5 4h11v11" />
        </svg>
      </a>
      <p>Transacción de prueba en Sepolia, independiente de este informe.</p>
    </div>
  );
}

function Evidence() {
  return (
    <section className="bzt-proof bz-section" id="evidencia">
      <div className="bz-wrap bzt-proof-inner">
        <div>
          <p className="bz-kicker">Evidencia de ejemplo</p>
          <h2>Abre el informe de conciliación.</h2>
          <p className="bz-lede">
            Revisa cómo se agrupan 142 registros de consumo bajo un mismo certificado. El informe incluye el
            periodo, el volumen por lote y el saldo final.
          </p>
          <div className="bz-actions">
            <a className="bz-button" href={pdfUrl} download="BurnZero-ejemplo.pdf">
              Descargar PDF
            </a>
            <a className="bz-link" href={demoURL}>
              Solicitar una demo
            </a>
          </div>
          <details className="bzt-chain">
            <summary>¿Cómo se consulta la prueba en blockchain?</summary>
            <p>
              La referencia de la operación permite consultar su registro en un explorador. Este enlace abre
              una transacción de prueba en Sepolia, independiente del caso ficticio de Flota Modelo.
            </p>
            <a href={testTransaction + "#eventlog"} rel="noopener noreferrer" target="_blank">
              Ver transacción de prueba en Sepolia
            </a>
          </details>
        </div>
        <div className="bzt-dossier">
          <article className="bzt-page" aria-label="Informe de ejemplo de Flota Modelo">
            <div className="bzt-doc-top">
              <span>BurnZero</span>
              <span>Ejemplo</span>
            </div>
            <span className="bzt-doc-title">Flota Modelo</span>
            <span>Septiembre de 2026</span>
            <div className="bzt-doc-line">
              <span>Certificado simulado</span>
              <strong>CERT-DEMO-042</strong>
            </div>
            <div className="bzt-doc-line">
              <span>Emisiones</span>
              <strong>{fmt(volume)} t CO₂</strong>
            </div>
            <div className="bzt-doc-line">
              <span>Compensación</span>
              <strong>{fmt(volume)} t CO₂</strong>
            </div>
            <div className="bzt-doc-line">
              <span>Saldo pendiente</span>
              <strong>0 t CO₂</strong>
            </div>
            <TransactionReference />
            <div className="bzt-doc-bottom">
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ver PDF de ejemplo en otra pestaña"
              >
                Ver PDF de ejemplo
              </a>
              <svg
                width="78"
                height="60"
                aria-hidden="true"
                viewBox="0 0 84 84"
                stroke="currentColor"
                fill="none"
                strokeWidth=".75"
              >
                {Array.from({ length: 20 }, (_, i) => (
                  <ellipse
                    key={i}
                    cx="42"
                    cy="42"
                    rx="39"
                    ry="20"
                    transform={"rotate(" + 9 * i + " 42 42)"}
                  />
                ))}
                <path d="M30 42l8 8 16-17" strokeWidth="3" />
              </svg>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
const questions = [
  [
    "¿Qué necesito para comenzar?",
    "Los registros de emisiones por empresa y periodo. Si ya tienes certificados de compensación, prepara también los PDF y los datos del titular para revisar cómo se vinculan.",
  ],
  [
    "¿Puedo usar BurnZero si no tengo FleetMagic?",
    "FleetMagic es una vía de entrada de datos. Si utilizas otro sistema, en la demo podemos revisar tus archivos y las opciones de importación o conexión por API.",
  ],
  [
    "¿Cómo se revisa un certificado de FONAFIFO?",
    "BurnZero compara los datos extraídos del PDF, como la cédula jurídica y el volumen, con los registros pendientes. El número de transferencia permite detectar reutilizaciones.",
  ],
  [
    "¿Qué pasa si mi certificado cubre más de lo que emití?",
    "El saldo sobrante puede quedar reservado en fondos UCC para asignarlo a registros posteriores de la misma empresa.",
  ],
  [
    "¿Qué puede revisar un auditor?",
    "Puede consultar la relación entre registros, certificados y toneladas, además del informe en PDF y la referencia de la transacción. El documento original sigue siendo necesario para revisar los datos de origen.",
  ],
  [
    "¿Cómo se protege la información de mi empresa?",
    "Los registros se organizan por empresa. Antes de integrar tus datos, solicita una revisión de los permisos de acceso, las condiciones de almacenamiento y los datos que se incluyen en la referencia pública.",
  ],
  [
    "¿Cuánto cuesta implementar BurnZero?",
    "Solicita una demo e indica el volumen de registros, las empresas y las integraciones que necesitas. Con ese contexto el equipo puede preparar una propuesta para tu operación.",
  ],
];
function FAQ() {
  return (
    <section id="preguntas" className="bz-industries bzt-faq bz-section">
      <div className="bz-wrap bz-industries-inner">
        <div>
          <p className="bz-kicker">Preguntas frecuentes</p>
          <h2>Antes de empezar.</h2>
          <a href="mailto:chamorro@burn-zero.com" className="bz-link">
            Hacer otra pregunta
          </a>
        </div>
        <div className="bz-audiences">
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <span aria-hidden="true" className="bz-plus" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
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
    "Sigue el recorrido de una compensación desde el registro original hasta el PDF del certificado y la referencia de la transacción en blockchain.",
  ],
];

function Platform() {
  return (
    <section className="bz-platform bz-section" id="platform">
      <span className="bz-anchor" id="plataforma" />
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
            <h3>Consumos por empresa</h3>
            <p>
              Consulta los consumos que llegan de FleetMagic por empresa, combustible y volumen. Identifica
              las emisiones que siguen pendientes de compensación.
            </p>
          </article>
          <article>
            <svg width="64" height="50" viewBox="0 0 64 50" aria-hidden="true">
              {Array.from({ length: 7 }, (_, i) => (
                <ellipse key={i} cx={18 + i * 4.7} cy="25" rx="15" ry="20" />
              ))}
            </svg>
            <h3>Certificados de FONAFIFO</h3>
            <p>
              Comprueba a qué empresa corresponde el PDF. El número de transferencia evita que el mismo
              certificado se aplique dos veces.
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
              Conecta tu sistema por API. Prepara tus reportes de sostenibilidad con los registros
              conciliados, el certificado y la referencia en blockchain.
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
                Concilia las emisiones de tu empresa con certificados oficiales de compensación. Identifica
                saldos pendientes y prepara evidencia verificable para tus auditorías ambientales.
              </p>
              <div className="bz-actions">
                <a className="bz-button" href={demoURL}>
                  Solicitar una demo
                </a>
                <a className="bz-link" href="#como-funciona">
                  Ver demostración
                </a>
              </div>
            </div>
            <Relief />
          </div>
        </section>
        <ContextBand />
        <Process />
        <Platform />
        <Evidence />
        <section id="industries" className="bz-industries bz-section">
          <span className="bz-anchor" id="audiencias" />
          <div className="bz-wrap bz-industries-inner">
            <div>
              <p className="bz-kicker">Industrias</p>
              <h2>¿Quién usa BurnZero?</h2>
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
        <FAQ />
        <section id="contact" className="bz-contact">
          <span className="bz-anchor" id="contacto" />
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
                  Solicitar una demo
                </a>
                <a className="bz-link" href="mailto:chamorro@burn-zero.com">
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
          <span>© {new Date().getFullYear()} BurnZero. Todos los derechos reservados.</span>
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
.bz-site .bz-brand{gap:6px;font:600 1.53rem/1 var(--sans);letter-spacing:-.055em;color:var(--lime);width:fit-content;white-space:nowrap}
.bz-brand>span>span{color:var(--white)}
.bz-brand img{width:53px;height:53px;object-fit:contain;border-radius:5px}
.bz-links{gap:clamp(17px,2vw,38px);font-size:.945rem;color:#cdd2cd}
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
.bz-industries{background:var(--soft);color:var(--ink)}
.bz-industries .bz-kicker{color:#3f6325}
.bz-industries-inner{display:grid;grid-template-columns:43% 49%;justify-content:space-between;align-items:center}
.bz-audiences details{border-bottom:1px solid var(--edge)}
.bz-audiences summary{width:100%;display:flex;align-items:center;gap:20px;padding:24px 0;line-height:1.27}
.bz-audiences p,.bz-features p{color:#526052;font-size:1.025rem;line-height:1.67;text-wrap:pretty}
.bz-plus{position:relative;display:block;width:18px;height:18px;flex:0 0 18px;margin-left:auto}
.bz-plus:before,.bz-plus:after{content:"";position:absolute;top:50%;left:0;height:1.5px;background:currentColor;width:100%;transition:transform .23s}
.bz-plus:after{transform:rotate(90deg)}
.bz-audiences [open] .bz-plus:after{transform:rotate(0deg)}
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
.bz-audiences summary:hover{color:#466d27}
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
 .bz-links{font-size:.89rem;gap:15px}
 .bz-industries-inner{grid-template-columns:44% 51%}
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
 .bz-industries-inner{grid-template-columns:minmax(0,1fr);gap:46px}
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
 .bz-brand img{width:41px;height:41px}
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
 .bz-audiences summary{gap:14px;padding-block:20px}
 .bz-audiences p,.bz-features p{font-size:1rem;line-height:1.55}
 .bz-audiences p{padding:0 12px 22px 0}
 .bz-industries-inner{gap:34px}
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
@media(max-width:380px){
 .bz-site{--gutter:16px}
 .bz-site .bz-brand{font-size:1.16rem;gap:5px}
 .bz-brand img{width:32px;height:32px}
 .bz-header-inner{gap:6px}
 .bz-site .bz-nav-cta{padding:0 11px;font-size:.84rem}
 .bz-site h1{font-size:11.7vw}
 .bz-actions{gap:8px 16px}
 .bz-site .bz-button{padding:0 16px}
 .bz-site .bz-link,.bz-site .bz-button{font-size:.89rem}
}
@media(prefers-reduced-motion:reduce){
 .bz-site *,.bz-site *:after,.bz-site *:before{transition:none!important;animation:none!important}
 .bz-site .bz-button:hover{transform:none}
}

/* The figure opens as the visitor scrolls. The button works independently. */
.bz-site section{position:relative}
.bz-anchor{position:absolute;top:0;left:0;scroll-margin-top:var(--nav)}
.bz-figure figcaption{inset:0 0 -13px;align-items:end;pointer-events:none}
.bz-figure button{pointer-events:auto}
.bz-labels span{position:absolute;background:#111d15f5;padding:7px 12px;color:var(--white);border:1px solid #cbeca848;border-radius:4px;font:400 clamp(.69rem,1vw,.88rem)/1.25 var(--mono);opacity:0;transform:translateY(6px);transition:opacity .32s,transform .35s}
.bz-labels span:after,.bz-labels span:before{position:absolute;content:"";top:50%;right:100%;width:38px;height:1px;background:var(--lime)}
.bz-labels span:before{width:6px;height:6px;border-radius:50%;margin:-2px 38px 0 0}
.bz-labels span:first-child{top:20%;right:6%}
.bz-labels span:nth-child(2){top:57%;left:1%}
.bz-labels span:nth-child(2):before,.bz-labels span:nth-child(2):after{left:100%;right:auto}
.bz-labels span:nth-child(2):before{margin-left:38px}
.bz-labels span:last-child{top:76%;right:2%}
.bz-figure:is([data-detail=true],[data-reveal]):not([data-closed=true]) .bz-labels span{opacity:1;transform:none}
.bz-figure .bz-labels span:nth-child(2){transition-delay:.05s}
.bz-figure .bz-labels span:nth-child(3){transition-delay:.11s}
.bzt-context{border-top:1px solid var(--line);padding-block:clamp(45px,5.6vw,100px);background:#19271e}
.bzt-context .bz-wrap,.bzt-proof-inner{display:grid;grid-template-columns:44% 49%;align-items:center;justify-content:space-between}
.bz-site .bzt-context h2{font-size:clamp(2rem,3.35vw,4rem);line-height:1.12}
.bzt-context p{color:#d1ddce;max-width:51ch;font-size:clamp(1.05rem,1.39vw,1.36rem);line-height:1.6;text-wrap:pretty}
.bzt-track{background:linear-gradient(#e5ebdf,#f4f6f0 24%,#f4f6f0 75%,#e9eee4);color:var(--ink)}
.bzt-pin{padding-block:clamp(60px,7vw,114px);display:flex;align-items:center}
.bzt-heading,.bzt-bar,.bzt-progress,.bzt-state,.bzt-controls,.bzt-paper,.bzt-doc-line,.bzt-doc-top,.bzt-doc-bottom{display:flex;align-items:center;justify-content:space-between;gap:14px}
.bzt-heading{margin-bottom:clamp(26px,3vw,45px);align-items:end}
.bz-site .bzt-heading h2{font-size:clamp(2.1rem,3.42vw,3.9rem);letter-spacing:-.05em}
.bzt-heading .bz-kicker,.bzt-proof .bz-kicker{color:#426427;margin-bottom:16px}
.bzt-tabs{display:flex;gap:6px}
.bz-site .bzt-tabs button{padding:0 clamp(9px,1.1vw,18px);min-height:44px;border-radius:6px;font-weight:500;font-size:.94rem;text-align:center;white-space:nowrap;transition:background .22s,color .22s}
.bzt-tabs button span{font:400 .82rem var(--mono);margin-right:8px;color:#5b694f}
.bzt-tabs button:hover{background:#e5eadf}
.bzt-tabs button[aria-pressed=true]{color:#fff;background:#213a27}
.bzt-tabs button[aria-pressed=true] span{color:var(--lime)}
.bzt-window{background:white;box-shadow:0 24px 65px -36px #1f341e5c,0 1px 4px #1f341e0a;border-radius:13px;border:1px solid #ced8c9;overflow:hidden;font-variant-numeric:tabular-nums;--in:clamp(25px,3.05vw,52px)}
.bzt-bar{border-bottom:1px solid #dce2d8;padding:18px var(--in);background:#fcfdfb;line-height:1.35;font-weight:600}
.bzt-bar small{margin-left:5px;font-size:.94rem;color:#57624e;font-weight:400}
.bzt-bar>span+span,.bzt-state{font:500 .78rem/1.45 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:#536250}
.bzt-split{display:grid;grid-template-columns:minmax(0,55fr) minmax(0,45fr)}
.bzt-data,.bzt-detail{padding:var(--in);display:flex;flex-direction:column}
.bzt-summary{display:grid;grid-template-columns:1fr 1fr;gap:12px;color:#4f6052;font-size:1rem}
.bzt-summary strong{display:block;color:#1d2a1f;font-size:clamp(2.35rem,3.32vw,3.8rem);letter-spacing:-.05em;line-height:1.2;margin-top:7px;font-weight:500}
.bzt-summary small{font-size:.48em;letter-spacing:-.04em}
.bzt-table{margin:clamp(17px,2.2vw,36px) 0;flex:1}
.bzt-table table{width:100%;border-collapse:collapse;text-align:right;font-size:.93rem}
.bzt-table caption{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
.bzt-table th,.bzt-table td{padding:10px 0;border-bottom:1px solid #1d331b1c;color:#2e3a2d;text-align:right}
.bzt-table th{font-size:.86rem;color:#5b6759;font-weight:500}
.bzt-table :is(th,td):first-child{text-align:left}
.bzt-table i,.bzt-state i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#c4cfc0;margin:0 7px 1px 0;transition:background .32s}
.bzt-progress{font-size:.9rem;color:#41553e}
.bzt-meter{height:6px;background:#e5ecdf;border-radius:5px;margin-top:11px;overflow:hidden}
.bzt-meter span{display:block;background:#5d872b;transform:scaleX(0);height:100%;transform-origin:left;transition:transform .8s cubic-bezier(.2,.55,.17,1)}
[data-stage="2"] .bzt-meter span{transform:scaleX(1)}
[data-stage="2"] .bzt-table i{background:#669531}
[data-stage="2"] .bzt-summary>div+div strong{color:#537721}
.bzt-detail{background:#15261c;color:#fbfdf8;justify-content:center}
.bzt-state{color:var(--lime);justify-content:start;gap:9px}
.bzt-state i{margin:0;background:currentColor}
[data-stage="0"] .bzt-state{color:#ffd28e}
.bzt-detail h3{font-weight:500;font-size:clamp(1.8rem,2.35vw,2.7rem);letter-spacing:-.046em;line-height:1.12;margin:19px 0 12px}
.bzt-detail p{font-size:clamp(1rem,1.22vw,1.17rem);line-height:1.55;color:#ced9ca;text-wrap:pretty;min-height:4.65em}
.bzt-mini{padding-block:22px;margin:22px 0;border-block:1px solid #ffffff30}
.bzt-rows{position:relative;min-height:49px;display:flex;flex-direction:column;justify-content:center}
.bzt-rows span,.bzt-paper span{color:#c6d3c3;font-size:.91rem;display:block}
.bzt-rows strong,.bzt-paper strong{display:block;font-weight:500;font-size:1.1rem}
.bzt-rows svg{position:absolute;height:100%;max-width:34%;right:0;bottom:0;stroke-width:3;stroke:var(--lime)}
.bzt-paper{justify-content:start;min-height:49px}
.bzt-paper svg{color:var(--lime);flex:none}
.bzt-paper .bzt-fold{color:var(--lime);padding:17px 6px 5px;border:1px solid currentColor;border-radius:3px;font:.85rem var(--mono)}
.bzt-controls{justify-content:flex-start;flex-wrap:wrap;font-size:.9rem;gap:9px 16px}
.bzt-controls a,.bzt-controls button{display:inline-flex;align-items:center;justify-content:center;min-height:45px}
.bzt-controls :is(a,button):hover{text-decoration:underline;text-underline-offset:4px}
.bzt-controls .bzt-next{background:var(--lime);color:#122008;padding:0 17px;border-radius:6px;font-weight:600;letter-spacing:-.01em;gap:12px}
.bzt-next:after{content:"→";font:1.32rem/1 var(--sans);transition:transform .2s}
.bzt-controls .bzt-next:hover{background:#d1fb99;text-decoration:none}
.bzt-next:hover:after{transform:translateX(3px)}
@media (min-width:1024px) and (min-height:805px) and (prefers-reduced-motion:no-preference){
 .bzt-track{min-height:calc(200svh - var(--nav))}
 .bzt-pin{position:sticky;top:var(--nav);min-height:calc(100svh - var(--nav));padding-block:32px}
 .bzt-pin>.bz-wrap{max-width:1350px}
}
.bzt-proof{background:#edf2e9;color:var(--ink);border-bottom:1px solid var(--edge)}
.bz-site .bzt-proof .bz-lede{color:#485747;font-size:clamp(1.02rem,1.3vw,1.24rem)}
.bzt-proof .bz-link:after,.bzt-faq .bz-link:after{background:#587145}
.bzt-proof .bz-button{background:var(--ink);color:white}
.bzt-proof .bz-button:hover{background:#365839}
.bzt-chain{margin-top:32px;border-top:1px solid var(--edge);padding-top:17px;max-width:50ch}
.bzt-chain summary{font-weight:500;font-size:1rem;padding-block:8px}
.bzt-chain p{color:#46563f;margin:9px 0}
.bzt-chain a{text-decoration:underline;text-underline-offset:4px;color:#355922}
.bzt-dossier{display:grid;place-items:center;padding:clamp(32px,4.5vw,80px) 24px;background-color:#dbe5d4;background-image:radial-gradient(#48653d37 .9px,transparent 1px);background-size:14px 14px;border-radius:10px;perspective:1100px}
.bzt-page{width:min(95%,398px);padding:clamp(23px,2.55vw,43px);background:#fff;box-shadow:0 24px 54px -16px #364d3763,0 0 0 1px #0e211416;transform:rotateY(-8deg) rotateZ(3deg);transition:transform .55s ease;border-radius:2px;color:#536053;font-size:.91rem}
.bzt-dossier:is(:hover,:focus-within) .bzt-page{transform:rotateY(0) rotateZ(0) translateZ(23px)}
.bzt-doc-top{font-weight:600;color:var(--ink);font-size:1.15rem;letter-spacing:-.04em;border-bottom:1px solid var(--ink);padding-bottom:15px}
.bzt-doc-top span+span{font:500 .77rem var(--mono);letter-spacing:.1em;text-transform:uppercase;color:#516c35}
.bzt-doc-title{display:block;margin-top:26px;font-size:1.85rem;letter-spacing:-.05em;color:var(--ink);line-height:1.18}
.bzt-doc-line{border-bottom:1px solid var(--edge);padding-block:10px;gap:6px}
.bzt-doc-title+span{margin-bottom:18px;display:block}
.bzt-doc-line strong{font-weight:500;color:var(--ink);text-align:right}
.bzt-doc-bottom{padding-top:18px;color:#426223}
.bzt-page{position:relative;min-width:0}
.bzt-doc-bottom a{border-bottom:1px solid currentColor}
.bzt-doc-bottom a:after{content:"";position:absolute;inset:0}
.bzt-doc-bottom a:hover{color:#243f10}
.bzt-tx{position:relative;z-index:1;border-bottom:1px solid var(--edge);padding:4px 0 15px}
.bzt-tx-heading{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0 5px;min-height:44px}
.bzt-tx .bzt-copy-hash{display:inline-flex;align-items:center;justify-content:center;gap:5px;color:#416623;min-height:44px;font-size:.8rem;font-weight:500}
.bzt-tx .bzt-copy-hash:hover{color:#172e0e;text-decoration:underline;text-underline-offset:3px}
.bzt-tx .bzt-hash{display:block;width:min(34ch,100%);font:400 .82rem/1.52 var(--mono);color:var(--ink);background:none;padding:0;border:0;letter-spacing:0;word-break:break-all;white-space:normal;user-select:all;-webkit-user-select:all}
.bzt-tx .bzt-explorer{display:flex;align-items:center;justify-content:center;gap:10px;border-radius:6px;min-height:45px;width:100%;margin-top:15px;background:#183420;color:#fff;font-size:.94rem;font-weight:500;line-height:1.2;transition:background .2s}
.bzt-explorer svg{color:var(--lime);transition:transform .2s}
.bzt-tx .bzt-explorer:hover{background:#2c522f}
.bzt-explorer:hover svg{transform:translate(1px,-1px)}
.bzt-tx p,.bzt-copy-help{display:block;font-size:.78rem;line-height:1.4;margin-top:10px;color:#526151;text-wrap:pretty}
.bzt-copy-status{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
@media(max-width:525px){
 .bzt-tx-heading{font-size:.8rem}
 .bzt-tx .bzt-hash{font-size:clamp(.75rem,3.3vw,.82rem)}
 .bzt-tx .bzt-copy-hash{font-size:.77rem}
}
.bzt-faq{border-top:1px solid var(--edge);background:#e8eee3}
.bzt-faq .bz-link{margin-top:18px}
@media (prefers-reduced-motion:no-preference){
 html:has(.bz-site){scroll-behavior:smooth}
 .bzt-mini{animation:bzt-arrive .38s ease both}
 .bzt-rows path{transform-origin:bottom;animation:bzt-rise .44s ease backwards}
 .bz-features svg{transition:transform .42s}
 .bz-features article:hover svg{transform:translateY(-5px) rotateY(-22deg)}
 @supports (animation-timeline:view()){
  .bzt-window{animation:bzt-camera linear backwards;animation-timeline:view();animation-range:entry 0% entry 72%}
  .bz-features svg{animation:bzt-icon linear backwards;animation-timeline:view();animation-range:entry 0% cover 25%}
 }
}
@keyframes bzt-arrive{from{opacity:.5;transform:translateY(5px)}}
@keyframes bzt-rise{from{transform:scaleY(.1)}}
@keyframes bzt-camera{from{transform:perspective(1250px) rotateX(6deg) scale(.955)}}
@keyframes bzt-icon{from{transform:translateY(24px) rotateY(-50deg)}}
@media (prefers-reduced-motion:reduce){
 html:has(.bz-site){scroll-behavior:auto}
 .bzt-dossier .bzt-page,.bzt-dossier:is(:hover,:focus-within) .bzt-page,.bzt-explorer:hover svg{transform:none}
}
@media(max-width:1210px){
 .bzt-heading{display:block}
 .bzt-tabs{margin-top:20px}
 .bzt-split{grid-template-columns:1fr 1fr}
 .bzt-window{--in:25px}
 .bzt-controls{gap:4px 11px;font-size:.875rem}
 .bzt-controls .bzt-next{padding:0 14px;gap:8px}
}
@media(min-width:901px) and (max-width:990px){
 .bz-links{gap:12px;font-size:.835rem}
 .bz-site .bz-nav-cta{padding-inline:16px}
 .bz-site .bz-brand{font-size:1.33rem}
 .bz-header-inner{gap:10px}
}
@media(max-width:1000px){
 .bzt-table table,.bzt-table th{font-size:.823rem}
 .bzt-progress,.bzt-summary{font-size:.88rem}
 .bzt-rows svg{width:29%}
 .bzt-proof-inner{grid-template-columns:45% 50%}
 .bzt-page{font-size:.82rem}
 .bzt-context .bz-wrap{grid-template-columns:42% 52%}
 .bzt-rows span{font-size:.85rem}
}
@media(max-width:900px){
 .bzt-split{grid-template-columns:100%}
 .bzt-table{display:none}
 .bzt-data,.bzt-detail{padding:24px 30px}
 .bzt-progress{margin-top:17px}
 .bzt-detail p{min-height:0;max-width:53ch}
 .bzt-detail h3{margin:12px 0 8px}
 .bzt-mini{margin-block:17px;padding-block:16px}
 .bzt-proof-inner,.bzt-context .bz-wrap{grid-template-columns:100%;gap:27px}
 .bzt-context p{max-width:57ch}
 .bzt-page{font-size:1rem}
 .bzt-dossier{padding-block:45px}
 .bz-site .bzt-proof .bz-lede{max-width:47ch}
 .bzt-chain{max-width:56ch}
 .bz-site .bzt-tabs button{padding-inline:18px}
 .bz-site .bz-button{padding-inline:20px}
}
@media(max-width:760px){
 .bz-figure figcaption{bottom:-19px}
 .bz-labels span{padding:5px 7px;font-size:.66rem}
 .bz-labels span:nth-child(2){top:54%}
 .bz-labels span:last-child{right:0;top:73%}
 .bz-site .bzt-heading h2{font-size:clamp(2.05rem,8.6vw,3.6rem)}
 .bzt-heading{margin-bottom:18px}
 .bzt-tabs{gap:0;justify-content:space-between}
 .bz-site .bzt-tabs button{flex:1;display:flex;gap:4px;align-items:center;justify-content:center;font-size:.91rem;padding:0 6px}
 .bzt-tabs button span{margin-right:3px}
 .bzt-bar{font-size:.9rem;padding:13px 23px}
 .bzt-bar small{font-size:.85rem}
 .bzt-bar>span+span,.bzt-state{font-size:.73rem}
 .bzt-controls{gap:3px 16px}
 .bzt-doc-line{font-size:.89rem}
 .bzt-table{display:none}
 .bzt-data,.bzt-detail{padding:23px}
 .bzt-page{width:min(100%,385px)}
 .bzt-doc-bottom svg{height:49px;width:49px}
 .bzt-dossier{padding:32px 27px}
 .bzt-context{padding-block:44px}
 .bzt-context .bz-wrap{gap:16px}
 .bzt-detail h3{font-size:1.63rem}
 .bzt-rows span,.bzt-paper span{font-size:.84rem}
 .bzt-detail p{font-size:.97rem;line-height:1.48}
 .bzt-paper strong,.bzt-rows strong{font-size:1rem}
 .bz-site .bz-button{padding-inline:18px}
}
@media(max-width:525px){
 .bzt-bar small{margin-left:0;display:block;font-size:.8rem}
 .bzt-bar>span+span{max-width:12ch;text-align:right;font-size:.68rem}
 .bzt-tabs button span{display:none}
 .bz-site .bzt-tabs button{font-size:.855rem}
 .bzt-summary{grid-template-columns:1.15fr 1fr;gap:4px;font-size:.81rem}
 .bzt-summary strong{font-size:1.84rem;margin-top:4px}
 .bzt-progress{font-size:.81rem;margin-top:15px}
 .bzt-data,.bzt-detail{padding:19px}
 .bzt-bar{padding:12px 19px}
 .bzt-doc-line{font-size:.795rem}
 .bzt-page{padding:20px}
 .bzt-controls .bzt-next{width:100%;font-size:.95rem}
 .bzt-controls{justify-content:space-between}
 .bzt-detail:has(.bzt-controls a){padding-bottom:8px}
 .bzt-doc-bottom{font-size:.88rem}
 .bzt-mini{padding-block:12px;margin-block:14px}
 .bz-site .bz-actions{gap:6px 15px}
 .bz-site .bz-button{padding-inline:14px}
}
@media(max-width:380px){
 .bz-site .bz-actions{gap:4px 13px}
 .bz-site .bz-actions :is(.bz-link,.bz-button){font-size:.86rem}
 .bz-site .bz-button{padding-inline:12px}
 .bz-site .bzt-tabs button{padding:0 5px;font-size:.8rem}
 .bzt-page{padding:16px}
 .bzt-doc-line{font-size:.73rem}
 .bzt-dossier{padding:24px 16px}
 .bzt-data,.bzt-detail{padding:17px 15px}
 .bzt-rows svg{width:22%}
 .bzt-rows span{font-size:.79rem}
 .bzt-progress,.bzt-summary{font-size:.75rem}
 .bzt-bar{padding:10px 15px}
 .bzt-paper span{font-size:.805rem}
 .bz-labels span{font-size:.6rem}
 .bz-labels span:last-child{top:71%}
}

`;
