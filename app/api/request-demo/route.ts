const RECIPIENT_EMAIL = "chamorro@burn-zero.com";
const fail = (message: string, status = 400) => Response.json({ message }, { status });
const deliveryError =
  "No pudimos enviar tu solicitud. Vuelve a intentarlo o escribe a " + RECIPIENT_EMAIL + ".";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function validEmail(value: string) {
  const [user, domain, ...extra] = value.split("@");
  if (!user || !domain || extra.length || value.length > 254 || user.length > 64) return false;
  if (
    !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(user) ||
    user.startsWith(".") ||
    user.endsWith(".") ||
    user.includes("..")
  )
    return false;
  const labels = domain.split(".");
  return labels.length > 1 && labels.every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label));
}

export async function POST(request: Request) {
  const invalid = "La solicitud no es válida. Revisa los datos.";
  let body: Record<string, unknown>;
  try {
    if (Number(request.headers.get("content-length") || "0") > 24000) return fail(invalid, 413);
    const raw = await request.text();
    if (raw.length > 16000) return fail(invalid, 413);
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return fail(invalid);
    body = value as Record<string, unknown>;
  } catch {
    return fail(invalid);
  }
  const field = (key: string) => {
    const v = body[key];
    return typeof v === "string" ? v.trim() : "";
  };
  const name = field("name"),
    company = field("company"),
    email = field("email");
  const phone = field("phone"),
    message = field("message").replace(/\r\n?/g, "\n");
  if (!name || !email || !company) return fail("Ingresa tu nombre, empresa y correo electrónico.");
  if (
    [name, company, email, phone].some((v) => /[\r\n\u0000]/.test(v)) ||
    name.length > 120 ||
    company.length > 160 ||
    phone.length > 32 ||
    message.length > 2000
  )
    return fail(invalid);
  if (!validEmail(email)) return fail("Ingresa un correo electrónico válido.");
  if (
    (body.phone != null && typeof body.phone !== "string") ||
    (body.message != null && typeof body.message !== "string")
  )
    return fail(invalid);
  if (phone && (!/^\+?[0-9 ().-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, "")))) {
    return fail("Revisa el número de teléfono o deja el campo en blanco.");
  }
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || "Burn Zero <onboarding@resend.dev>";
  if (!apiKey) return fail(deliveryError, 503);
  const fields = [
    ["Nombre", name],
    ["Empresa", company],
    ["Correo", email],
    ["Teléfono / WhatsApp", phone || "Sin indicar"],
    ["Mensaje", message || "Sin mensaje adicional"],
  ];
  const text = ["Nueva solicitud de demo de BurnZero", "", ...fields.map(([k, v]) => k + ": " + v)].join(
    "\n",
  );
  const html =
    "<h1>Nueva solicitud de demo de BurnZero</h1>" +
    fields
      .map(
        ([label, v]) =>
          "<p><strong>" + label + ":</strong> " + escapeHtml(v).replaceAll("\n", "<br />") + "</p>",
      )
      .join("");
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: RECIPIENT_EMAIL,
        reply_to: email,
        subject: "Solicitud de demo de BurnZero – " + company,
        text,
        html,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return fail(deliveryError, 502);
    return Response.json({ message: "Solicitud de demo enviada." });
  } catch {
    return fail(deliveryError, 502);
  }
}
