"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashPassword, verifyPassword } from "@/modules/server/auth/password";
import {
  createSession,
  destroySession,
  readProfileId,
} from "@/modules/server/auth/session";
import { isUniqueViolation } from "@/modules/server/db/errors";
import {
  findProfile,
  findProfileByEmail,
  insertProfile,
  touchLastLogin,
} from "@/modules/server/db/profiles";
import { loginSchema, registerSchema } from "@/modules/schemas/auth.schema";
import type { SessionUser } from "@/modules/types/session-user";

type AuthField = "email" | "password" | "name";

type AuthResult =
  | { ok: true }
  | { ok: false; message: string; field?: AuthField };

const INVALID_LOGIN = "Invalid email or password";

function fieldFromIssue(path: PropertyKey | undefined): AuthField | undefined {
  if (path === "email" || path === "password" || path === "name") {
    return path;
  }

  return undefined;
}

export async function signUp(
  email: string,
  password: string,
  name: string,
): Promise<AuthResult> {
  const validation = registerSchema.safeParse({ email, password, name });

  if (!validation.success) {
    const issue = validation.error.issues[0];
    return {
      ok: false,
      message: issue.message,
      field: fieldFromIssue(issue.path[0]),
    };
  }

  try {
    const profileId = await insertProfile({
      email: validation.data.email.trim().toLowerCase(),
      passwordHash: await hashPassword(validation.data.password),
      name: validation.data.name.trim(),
    });
    await createSession(profileId);
  } catch (error) {
    if (isUniqueViolation(error)) {
      return {
        ok: false,
        message: "An account with this email already exists",
        field: "email",
      };
    }

    throw error;
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function signIn(
  email: string,
  password: string,
): Promise<AuthResult> {
  const validation = loginSchema.safeParse({ email, password });

  if (!validation.success) {
    const issue = validation.error.issues[0];
    return {
      ok: false,
      message: issue.message,
      field: fieldFromIssue(issue.path[0]),
    };
  }

  const profile = await findProfileByEmail(
    validation.data.email.trim().toLowerCase(),
  );
  const passwordHash = profile ? String(profile.password_hash) : "";
  const passwordMatches =
    passwordHash.length > 0 &&
    (await verifyPassword(validation.data.password, passwordHash));

  if (!profile || !passwordMatches) {
    return { ok: false, message: INVALID_LOGIN, field: "password" };
  }

  await touchLastLogin(String(profile.id));
  await createSession(String(profile.id));
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function signOut() {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function getUser(): Promise<SessionUser | null> {
  const profileId = await readProfileId();

  if (!profileId) {
    return null;
  }

  const profile = await findProfile(profileId);

  if (!profile) {
    return null;
  }

  return {
    id: String(profile.id),
    email: String(profile.email),
    name: String(profile.name),
  };
}
