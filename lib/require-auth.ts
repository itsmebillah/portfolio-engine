import { supabase } from "@/lib/supabase";

export type SessionUser = {
  id: number;
  role: string;
};

// The admin UI keeps the logged-in user in localStorage (see
// getCurrentUser / authHeaders in lib/auth.ts) and sends that user's
// id as the x-user-id header with every mutation request. There is no
// signed server session yet (that is a separate queue item), so this
// helper resolves the claimed id against the users table: a request
// with no header, or with an id that is not a real user, has no
// session and is rejected with 401.
export async function getSessionUser(
  req: Request
): Promise<SessionUser | null> {

  const rawId =
    req.headers.get("x-user-id");

  if (!rawId) {
    return null;
  }

  const id = Number(rawId);

  if (!Number.isInteger(id)) {
    return null;
  }

  const { data: user } = await supabase
    .from("users")
    .select("id, role")
    .eq("id", id)
    .single();

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    role: user.role,
  };
}

export function unauthorized() {
  return Response.json(
    {
      success: false,
      message: "Login required",
    },
    { status: 401 }
  );
}

export function forbidden() {
  return Response.json(
    {
      success: false,
      message: "Not allowed",
    },
    { status: 403 }
  );
}

// Load the owner of one row (projects, skills, certificates and
// profile all carry user_id). Returns null when the row does not
// exist.
export async function getRowOwner(
  table: string,
  id: number | string
): Promise<number | null> {

  const { data } = await supabase
    .from(table)
    .select("user_id")
    .eq("id", id)
    .single();

  if (!data) {
    return null;
  }

  return data.user_id;
}

// Require a logged-in user. Returns the session user, or the 401
// response the route should return.
export async function requireSession(
  req: Request
): Promise<SessionUser | Response> {

  const session =
    await getSessionUser(req);

  if (!session) {
    return unauthorized();
  }

  return session;
}

// Require a logged-in user who owns the given row. Returns the
// session user, or the 401 / 400 / 404 / 403 response the route
// should return.
export async function requireRowOwner(
  req: Request,
  table: string,
  id: number | string | null | undefined
): Promise<SessionUser | Response> {

  const session =
    await getSessionUser(req);

  if (!session) {
    return unauthorized();
  }

  if (
    id === null ||
    id === undefined ||
    id === ""
  ) {
    return Response.json(
      {
        success: false,
        message: "Missing id",
      },
      { status: 400 }
    );
  }

  const ownerId =
    await getRowOwner(table, id);

  if (ownerId === null) {
    return Response.json(
      {
        success: false,
        message: "Not found",
      },
      { status: 404 }
    );
  }

  if (ownerId !== session.id) {
    return forbidden();
  }

  return session;
}
