import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";

// Signed server session, issued at login as an HttpOnly cookie.
// Replaces the old client-side session: the admin UI used to keep
// the whole logged-in user in localStorage ("user"), which anyone
// could forge or edit in the browser. A session token is now an
// HMAC-SHA256 signature over the user payload, so only the server
// can mint one, and the browser never sees or stores the user
// object itself. The client reads the current user from
// GET /api/session instead.
//
// Token format: base64url(JSON payload).base64url(HMAC-SHA256)
// Payload: { id, username, name, role, iat, exp }
// No new dependency: Node's built-in crypto, like lib/password.ts.

export const SESSION_COOKIE = "pe_session";

// Sessions last 7 days; the admin signs in again after that.
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export type SessionUser = {
  id: number;
  username: string;
  name: string;
  role: string;
};

type SessionPayload = SessionUser & {
  iat: number;
  exp: number;
};

let fallbackSecret: string | null = null;

// The signing secret comes from SESSION_SECRET. Without one, a
// production server refuses to issue tokens (fail closed: a
// restart or a second instance must not silently invalidate or
// fork sessions). In development an ephemeral per-process secret
// is generated so login still works locally.
function getSessionSecret(): string {

  const configured =
    process.env.SESSION_SECRET;

  if (configured) {
    return configured;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET is not set"
    );
  }

  if (!fallbackSecret) {

    fallbackSecret =
      randomBytes(32).toString("hex");

    console.warn(
      "[session] SESSION_SECRET is not set; " +
      "using an ephemeral per-process secret. " +
      "Sessions will not survive a restart. " +
      "Set SESSION_SECRET in .env.local."
    );
  }

  return fallbackSecret;
}

function sessionCookieOptions() {

  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    // Plain HTTP in local development cannot set a Secure
    // cookie, so Secure is only on in production.
    secure:
      process.env.NODE_ENV ===
      "production",
  };
}

// Mints a signed token for a user who just proved their
// password at login. The payload carries only the safe fields
// the UI needs (id, username, name, role), never a password.
export function createSessionToken(
  user: SessionUser
): string {

  const now = Math.floor(Date.now() / 1000);

  const payload: SessionPayload = {
    ...user,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };

  const encoded = Buffer.from(
    JSON.stringify(payload),
    "utf8"
  ).toString("base64url");

  const signature = createHmac(
    "sha256",
    getSessionSecret()
  )
    .update(encoded)
    .digest("base64url");

  return `${encoded}.${signature}`;
}

// Verifies a token and returns the session user, or null when
// the token is missing, malformed, forged, or expired. The
// signature comparison is timing-safe.
export function verifySessionToken(
  token: string | null | undefined
): SessionUser | null {

  if (!token) {
    return null;
  }

  const [encoded, signature] =
    token.split(".");

  if (!encoded || !signature) {
    return null;
  }

  const expected = createHmac(
    "sha256",
    getSessionSecret()
  )
    .update(encoded)
    .digest();

  const actual =
    Buffer.from(signature, "base64url");

  if (
    actual.length !== expected.length ||
    !timingSafeEqual(actual, expected)
  ) {
    return null;
  }

  let payload: SessionPayload;

  try {

    payload = JSON.parse(
      Buffer.from(encoded, "base64url")
        .toString("utf8")
    );

  } catch {
    return null;
  }

  if (
    !payload ||
    typeof payload.id !== "number" ||
    typeof payload.username !== "string" ||
    typeof payload.role !== "string" ||
    typeof payload.exp !== "number"
  ) {
    return null;
  }

  if (
    payload.exp <=
    Math.floor(Date.now() / 1000)
  ) {
    return null;
  }

  return {
    id: payload.id,
    username: payload.username,
    name: payload.name ?? "",
    role: payload.role,
  };
}

// Reads the session cookie from the current request and
// returns the signed-in user, or null when there is no valid
// session. Route handlers call this instead of trusting
// anything the client sends in a body or header.
export async function getSessionUser(): Promise<SessionUser | null> {

  const cookieStore = await cookies();

  return verifySessionToken(
    cookieStore.get(SESSION_COOKIE)?.value
  );
}

// Sets the session cookie after a successful login (or a
// super-admin "Login As"). HttpOnly, so client JavaScript
// cannot read the token.
export async function setSessionCookie(
  user: SessionUser
): Promise<void> {

  const cookieStore = await cookies();

  cookieStore.set(
    SESSION_COOKIE,
    createSessionToken(user),
    sessionCookieOptions()
  );
}

// Clears the session cookie on logout.
export async function clearSessionCookie(): Promise<void> {

  const cookieStore = await cookies();

  cookieStore.delete(SESSION_COOKIE);
}
