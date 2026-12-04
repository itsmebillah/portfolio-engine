import { supabase } from "@/lib/supabase";
import { hashPassword } from "@/lib/password";

export async function POST(req: Request) {

  const body = await req.json();

  if (
    !body.name ||
    !body.email ||
    !body.password ||
    !body.username
  ) {
    return Response.json(
      {
        success: false,
        message:
          "Name, email, username and password are required",
      },
      { status: 400 }
    );
  }

  const { data: user } = await supabase
    .from("users")
    .insert({
      name: body.name,
      email: body.email,
      password: await hashPassword(body.password),
      username: body.username,
      active_template: body.template,
    })
    .select("id, username, name, role, active_template")
    .single();

  if (!user) {
    return Response.json(
      {
        success: false,
        message: "Could not create user",
      },
      { status: 400 }
    );
  }

  await supabase
    .from("profile")
    .insert({
      user_id: user.id,
      name: body.name,
      title: "New Portfolio User",
    });

  return Response.json({
    success: true,
    user,
  });
}
