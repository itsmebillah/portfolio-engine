import { supabase } from "@/lib/supabase";
import {
  getSessionUser,
  setSessionCookie,
} from "@/lib/session";

// Super-admin "Login As": swaps the current session for the
// target client's session, server-side. This replaces the old
// behaviour where the super-admin page wrote the client's
// whole user object into localStorage and the admin page
// trusted it — anyone could do the same by editing
// localStorage. Only a signed-in super_admin can call this,
// and the target user is re-read from the database, never
// trusted from the request body.
export async function POST(req: Request) {

  const caller = await getSessionUser();

  if (!caller || caller.role !== "super_admin") {
    return Response.json(
      {
        success: false,
        message: "Forbidden",
      },
      { status: 403 }
    );
  }

  const body = await req.json();

  if (!body.userId) {
    return Response.json(
      {
        success: false,
        message: "userId is required",
      },
      { status: 400 }
    );
  }

  const { data: target } = await supabase
    .from("users")
    .select("id, username, name, role")
    .eq("id", body.userId)
    .single();

  if (!target) {
    return Response.json(
      {
        success: false,
        message: "User not found",
      },
      { status: 404 }
    );
  }

  const user = {
    id: target.id,
    username: target.username,
    name: target.name,
    role: target.role,
  };

  await setSessionCookie(user);

  return Response.json({
    success: true,
    user,
  });
}
