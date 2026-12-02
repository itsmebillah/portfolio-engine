export function getCurrentUser() {

  if (typeof window === "undefined") {
    return null;
  }

  const user =
    localStorage.getItem("user");

  if (!user) {
    return null;
  }

  return JSON.parse(user);
}

// Headers every mutation request must send: the id of the logged-in
// user from localStorage. The API resolves it against the users
// table and checks the target row belongs to that user
// (lib/require-auth.ts). Requests without it get a 401.
export function authHeaders(): Record<string, string> {

  const user = getCurrentUser();

  if (!user) {
    return {};
  }

  return {
    "x-user-id": String(user.id),
  };
}