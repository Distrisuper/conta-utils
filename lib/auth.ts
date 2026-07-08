// Sesión por contraseña simple: la cookie guarda un token `${exp}.${hmac}`
// firmado con AUTH_SECRET. No hay base de datos: se verifica recomputando el HMAC.
// Usa Web Crypto para ser compatible con el runtime del proxy (Edge) y con Node.

export const SESSION_COOKIE = "panel_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 días

const encoder = new TextEncoder();

async function importKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Comparación en tiempo (aprox.) constante para evitar timing attacks. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

export async function signSession(
  secret: string,
  ttlSeconds: number = SESSION_TTL_SECONDS,
): Promise<string> {
  const exp = String(Date.now() + ttlSeconds * 1000);
  const key = await importKey(secret);
  const sig = toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(exp)));
  return `${exp}.${sig}`;
}

export async function verifySession(
  token: string | undefined,
  secret: string,
): Promise<boolean> {
  if (!token) return false;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return false;

  const exp = token.slice(0, dot);
  const sig = token.slice(dot + 1);

  const expMs = Number(exp);
  if (!Number.isFinite(expMs) || Date.now() > expMs) return false;

  const key = await importKey(secret);
  const expected = toHex(
    await crypto.subtle.sign("HMAC", key, encoder.encode(exp)),
  );
  return timingSafeEqual(sig, expected);
}
