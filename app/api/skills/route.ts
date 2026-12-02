import { supabase } from "@/lib/supabase";

import {
  requireRowOwner,
  requireSession,
} from "@/lib/require-auth";

export async function GET(req: Request) {

  const { searchParams } =
    new URL(req.url);

  const userId =
    searchParams.get("userId");

  const { data } = await supabase
    .from("skills")
    .select("*")
    .eq("user_id", userId)
    .order("id", {
      ascending: false,
    });

  return Response.json(data);
}

export async function POST(req: Request) {

  const session =
    await requireSession(req);

  if (session instanceof Response) {
    return session;
  }

  const body = await req.json();

  await supabase
    .from("skills")
    .insert({
      name: body.name,
      // The owner always comes from the session, never from the
      // request body, so one user cannot create skills for
      // another user.
      user_id: session.id,
    });

  return Response.json({
    success: true,
  });
}

export async function DELETE(req: Request) {

  const { searchParams } =
    new URL(req.url);

  const id =
    searchParams.get("id");

  const session =
    await requireRowOwner(
      req,
      "skills",
      id
    );

  if (session instanceof Response) {
    return session;
  }

  await supabase
    .from("skills")
    .delete()
    .eq("id", id);

  return Response.json({
    success: true,
  });
}
