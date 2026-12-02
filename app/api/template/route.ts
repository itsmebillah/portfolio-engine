import { supabase } from "@/lib/supabase";

import {
  requireSession,
} from "@/lib/require-auth";

export async function POST(req: Request) {

  const session =
    await requireSession(req);

  if (session instanceof Response) {
    return session;
  }

  const body = await req.json();

  // Update the caller's own profile row. The old code hardcoded
  // id 1, so every user's template change overwrote the first
  // user's profile instead of their own.
  await supabase
    .from("profile")
    .update({
      active_template: body.template,
    })
    .eq("user_id", session.id);

  return Response.json({
    success: true,
  });
}
