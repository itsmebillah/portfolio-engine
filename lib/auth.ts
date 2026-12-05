// Client-side session helper. The signed-in user now lives in
// a server-issued HttpOnly cookie, not in localStorage: the old
// getCurrentUser() read a whole user object out of
// localStorage, which anyone could forge or edit in the browser.
// The only source of truth here is GET /api/session, which
// verifies the cookie server-side. The result is cached in
// memory (not storage) for the lifetime of the page, so the
// admin managers can keep calling it without a round-trip
// every time.

export type SessionUser = {
  id: number;
  username: string;
  name: string;
  role: string;
};

let cachedUser: SessionUser | null = null;
let cachedPromise: Promise<SessionUser | null> | null = null;

export async function fetchSessionUser(): Promise<SessionUser | null> {

  if (cachedUser) {
    return cachedUser;
  }

  if (!cachedPromise) {

    cachedPromise = fetch("/api/session", {
      cache: "no-store",
    })
      .then(async (res) => {

        if (!res.ok) {
          return null;
        }

        const data = await res.json();

        cachedUser = data.user ?? null;

        return cachedUser;
      })
      .catch(() => null);
  }

  return cachedPromise;
}

// Signs out: clears the session cookie on the server, drops
// the in-memory user, and returns to the login page.
export async function logout(): Promise<void> {

  cachedUser = null;
  cachedPromise = null;

  await fetch("/api/logout", {
    method: "POST",
  });

  window.location.href = "/login";
}
