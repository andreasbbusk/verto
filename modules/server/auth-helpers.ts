import { readProfileId } from "@/modules/server/auth/session";
import { findProfile } from "@/modules/server/db/profiles";
import { mapProfile } from "@/modules/server/mappers/profile";
import type { Profile } from "@/modules/types/types";

export async function authenticateRequest(): Promise<
  { success: true; user: Profile } | { success: false; error: string }
> {
  const profileId = await readProfileId();

  if (!profileId) {
    return { success: false, error: "Unauthorized" };
  }

  const profile = await findProfile(profileId);

  if (!profile) {
    return { success: false, error: "User profile not found" };
  }

  return { success: true, user: mapProfile(profile) };
}
