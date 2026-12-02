import { supabase } from "@/lib/supabase";

import {
  forbidden,
  requireSession,
} from "@/lib/require-auth";

export async function PUT(req: Request) {

  const session =
    await requireSession(req);

  if (session instanceof Response) {
    return session;
  }

  const body = await req.json();

  // A user may edit their own record. Editing another user's
  // record is only allowed for the super-admin (ClientList edit
  // modal in the super-admin dashboard).
  if (
    Number(body.id) !== session.id &&
    session.role !== "super_admin"
  ) {
    return forbidden();
  }

  await supabase
    .from("users")
    .update({
      name: body.name,
      active_template:
        body.template,
    })
    .eq("id", body.id);

  return Response.json({
    success: true,
  });
}
