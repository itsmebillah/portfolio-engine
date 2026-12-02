import { supabase } from "@/lib/supabase";

import {
  requireSession,
} from "@/lib/require-auth";

export async function GET() {

  const { data } = await supabase
    .from("sections")
    .select("*")
    .order("position");

  return Response.json(data);
}

export async function PUT(req: Request) {

  // Sections are global site config with no owner column, so any
  // logged-in user may toggle them. Anonymous toggling is blocked.
  const session =
    await requireSession(req);

  if (session instanceof Response) {
    return session;
  }

  const body = await req.json();

  await supabase
    .from("sections")
    .update({
      active: body.active,
    })
    .eq("id", body.id);

  return Response.json({
    success: true,
  });
}
