import { getSessionUser } from "@/lib/session";

// Returns the currently signed-in user, verified from the
// signed session cookie. The client calls this instead of
// reading a user object out of localStorage.
export const dynamic = "force-dynamic";

export async function GET() {

  const user = await getSessionUser();

  if (!user) {
    return Response.json(
      {
        success: false,
        message: "Not signed in",
      },
      { status: 401 }
    );
  }

  return Response.json({
    success: true,
    user,
  });
}
