import { supabase } from "@/lib/supabase";

export async function GET() {

  const { data } = await supabase
    .from("users")
    .select("id, username, name, role, active_template")
    .neq("role", "super_admin")
    .order("id", {
      ascending: false,
    });

  return Response.json(data);
}
