import { supabase } from "@/lib/supabase";

export async function POST(req: Request) {

  const body = await req.json();

  // Fetch only the fields the client actually needs. The password
  // (and any other user column) must never leave the server.
  const { data: user } = await supabase
    .from("users")
    .select("id, username, name, role")
    .eq("email", body.email)
    .eq("password", body.password)
    .single();

  if (!user) {
    return Response.json({
      success: false,
      message: "Invalid credentials",
    });
  }

  // Build the response explicitly so no extra column can leak
  // through, even if the query above changes later.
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
