"use client";

import { useRef, useState, type FormEvent } from "react";

export default function DemoRequestForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const lock = useRef(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current) return;
    const data = new FormData(e.currentTarget);
    const read = (field: string) => String(data.get(field) || "").trim();
    const body = {
      name: read("name"),
      company: read("company"),
      email: read("email"),
      phone: read("phone"),
      message: read("message"),
    };
    if (!body.name || !body.company || !body.email) {
      setError("Completa el nombre, la empresa y el correo.");
      return;
    }
    if (
      body.phone &&
      (!/^\+?[0-9 ().-]+$/.test(body.phone) || !/^\d{7,15}$/.test(body.phone.replace(/\D/g, "")))
    ) {
      setError("Revisa tu número de teléfono o deja el campo en blanco.");
      return;
    }
    lock.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/request-demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(
          typeof result?.message === "string"
            ? result.message
            : "Inténtalo de nuevo o escribe a chamorro@burn-zero.com.",
        );
        return;
      }
      setSent(body.email);
    } catch {
      setError("No pudimos confirmar el envío. Revisa tu conexión o escribe a chamorro@burn-zero.com.");
    } finally {
      setPending(false);
      lock.current = false;
    }
  }
  if (sent)
    return (
      <div className="bzd-success" role="status">
        <svg
          viewBox="0 0 48 48"
          width="52"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="24" cy="24" r="22" />
          <path d="M13 24l7 7 15-16" />
        </svg>
        <h2>Solicitud recibida.</h2>
        <p>
          Te escribiremos a <strong>{sent}</strong> para coordinar la demostración.
        </p>
        <a href="/#evidencia">Ver el ejemplo de conciliación</a>
      </div>
    );
  return (
    <form className="bzd-form" method="post" action="/api/request-demo" onSubmit={submit} aria-busy={pending}>
      <h2>Solicitar una demo</h2>
      <noscript>
        Activa JavaScript para enviar el formulario o escribe a{" "}
        <a href="mailto:chamorro@burn-zero.com">chamorro@burn-zero.com</a>.
      </noscript>
      <div className="bzd-pair">
        <label htmlFor="name">
          Nombre completo
          <input autoComplete="name" id="name" name="name" required maxLength={120} placeholder="Tu nombre" />
        </label>
        <label htmlFor="company">
          Empresa
          <input
            autoComplete="organization"
            id="company"
            name="company"
            required
            maxLength={160}
            placeholder="Tu empresa"
          />
        </label>
      </div>
      <label htmlFor="email">
        Correo corporativo
        <input
          id="email"
          type="email"
          inputMode="email"
          name="email"
          required
          autoComplete="email"
          maxLength={254}
          placeholder="nombre@empresa.com"
          autoCapitalize="none"
        />
      </label>
      <label htmlFor="phone">
        Teléfono o WhatsApp <span>(opcional)</span>
        <input
          type="tel"
          id="phone"
          name="phone"
          autoComplete="tel"
          maxLength={32}
          placeholder="Incluye el código de país"
        />
      </label>
      <label htmlFor="message">
        ¿Qué quieres revisar? <span>(opcional)</span>
        <textarea
          id="message"
          name="message"
          rows={3}
          placeholder="Por ejemplo, conciliar el consumo de tu flota con un certificado de FONAFIFO."
          maxLength={2000}
        />
      </label>
      {error && (
        <p className="bzd-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? "Enviando solicitud…" : "Enviar solicitud"}
      </button>
      <p className="bzd-fine">Usaremos tus datos de contacto para coordinar la demo.</p>
    </form>
  );
}
