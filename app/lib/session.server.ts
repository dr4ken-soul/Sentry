import { getSession } from "./auth.server";

export async function ownerIdFromSession(request: Request): Promise<string | null> {
  const session = await getSession(request);
  return session?.user.id ?? null;
}
