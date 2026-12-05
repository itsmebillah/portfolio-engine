import { clearSessionCookie } from "@/lib/session";

// Signs out by clearing the session cookie. The client keeps
// no user state of its own anymore, so there is nothing else
// to clear.
export async function POST() {

  await clearSessionCookie();

  return Response.json({
    success: true,
  });
}
