import { supabase } from "@/lib/supabase";

import {
  requireRowOwner,
} from "@/lib/require-auth";

export async function POST(req: Request) {

  const body = await req.json();

  const session =
    await requireRowOwner(
      req,
      "projects",
      body.id
    );

  if (session instanceof Response) {
    return session;
  }

  await supabase
    .from("projects")
    .delete()
    .eq("id", body.id);

  return Response.json({
    success: true,
  });
}
