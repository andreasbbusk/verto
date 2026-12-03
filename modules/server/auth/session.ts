import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getSql } from "@/modules/server/db/client";

export const SESSION_COOKIE = "verto_session";

const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  };
}

export async function createSession(profileId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + MAX_AGE_SECONDS * 1000);

  await getSql()`
    insert into sessions (token_hash, profile_id, expires_at)
    values (${hashToken(token)}, ${profileId}, ${expiresAt})
  `;

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, cookieOptions());
}

export async function profileIdForToken(token: string | undefined) {
  if (!token) {
    return null;
  }

  const [row] = await getSql()`
    select profile_id
    from sessions
    where token_hash = ${hashToken(token)}
      and expires_at > now()
    limit 1
  `;

  return row?.profile_id ? String(row.profile_id) : null;
}

export async function readProfileId() {
  const cookieStore = await cookies();
  return profileIdForToken(cookieStore.get(SESSION_COOKIE)?.value);
}

export async function requireProfileId() {
  const profileId = await readProfileId();

  if (!profileId) {
    throw new Error("Unauthorized");
  }

  return profileId;
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    await getSql()`
      delete from sessions
      where token_hash = ${hashToken(token)}
    `;
  }

  cookieStore.set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
}
