import { supabase } from "@/lib/supabase";
import {
  hashPassword,
  isPasswordHash,
  verifyPassword,
} from "@/lib/password";
import { setSessionCookie } from "@/lib/session";

export async function POST(req: Request) {

  const body = await req.json();

  if (!body.email || !body.password) {
    return Response.json(
      {
        success: false,
        message: "Email and password are required",
      },
      { status: 400 }
    );
  }

  const { data: user } = await supabase
    .from("users")
    .select("id, username, name, role, password")
    .eq("email", body.email)
    .single();

  if (
    !user ||
    !(await verifyPassword(
      body.password,
      user.password
    ))
  ) {
    return Response.json(
      {
        success: false,
        message: "Invalid credentials",
      },
      { status: 401 }
    );
  }

  // Transparently upgrade legacy plaintext passwords: a correct
  // plaintext login re-stores the password as a scrypt hash, so
  // old rows migrate without a password reset.
  if (!isPasswordHash(user.password)) {
    await supabase
      .from("users")
      .update({
        password: await hashPassword(
          body.password
        ),
      })
      .eq("id", user.id);
  }

  // Issue the signed server session as an HttpOnly cookie. The
  // client keeps no user object in localStorage anymore; it
  // reads the current user from GET /api/session.
  await setSessionCookie({
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
  });

  return Response.json({
    success: true,
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
    },
  });
}
