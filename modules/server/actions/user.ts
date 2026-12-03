"use server";

import { revalidatePath } from "next/cache";
import { destroySession } from "@/modules/server/auth/session";
import { authenticateRequest } from "@/modules/server/auth-helpers";
import {
  deleteProfile as deleteProfileRow,
  updateProfile as updateProfileRow,
  updateProfileStats as updateProfileStatsRow,
} from "@/modules/server/db/profiles";
import { getDemoProfile } from "@/modules/server/demo/data";
import { isDemoSession } from "@/modules/server/demo/session";
import { mapProfile } from "@/modules/server/mappers/profile";
import type {
  Profile,
  UpdateProfileData,
  UpdateProfileStatsData,
} from "@/modules/types/types";

export async function getMe(): Promise<Profile> {
  if (await isDemoSession()) {
    return getDemoProfile();
  }

  const authResult = await authenticateRequest();

  if (!authResult.success) {
    throw new Error(authResult.error);
  }

  return authResult.user;
}

export async function updateProfile(data: UpdateProfileData): Promise<Profile> {
  if (await isDemoSession()) {
    return getDemoProfile({
      ...(data.name !== undefined ? { name: data.name.trim() } : {}),
      ...(data.studyGoal !== undefined ? { studyGoal: data.studyGoal } : {}),
      ...(data.theme !== undefined ? { theme: data.theme } : {}),
      ...(data.notifications !== undefined
        ? { notifications: data.notifications }
        : {}),
      ...(data.lastLogin !== undefined ? { lastLogin: data.lastLogin } : {}),
    });
  }

  const authResult = await authenticateRequest();

  if (!authResult.success) {
    throw new Error(authResult.error);
  }

  const updated = await updateProfileRow(authResult.user.id, {
    name: data.name?.trim(),
    studyGoal: data.studyGoal,
    theme: data.theme,
    notifications: data.notifications,
    lastLogin: data.lastLogin,
  });

  if (!updated) {
    throw new Error("Failed to update profile");
  }

  return mapProfile(updated);
}

export async function updateProfileStats(
  data: UpdateProfileStatsData,
): Promise<Profile> {
  if (await isDemoSession()) {
    const baseProfile = getDemoProfile();

    return getDemoProfile({
      stats: {
        totalStudySessions:
          data.totalStudySessions ?? baseProfile.stats?.totalStudySessions ?? 0,
        currentStreak:
          data.currentStreak ?? baseProfile.stats?.currentStreak ?? 0,
        longestStreak:
          data.longestStreak ?? baseProfile.stats?.longestStreak ?? 0,
        totalCardsStudied:
          data.totalCardsStudied ?? baseProfile.stats?.totalCardsStudied ?? 0,
        lastStudiedAt:
          data.lastStudiedAt ?? baseProfile.stats?.lastStudiedAt ?? null,
      },
    });
  }

  const authResult = await authenticateRequest();

  if (!authResult.success) {
    throw new Error(authResult.error);
  }

  const updated = await updateProfileStatsRow(authResult.user.id, data);

  if (!updated) {
    throw new Error("Failed to fetch profile");
  }

  return mapProfile(updated);
}

export async function deleteProfile(): Promise<{ deletedAuthUser: boolean }> {
  if (await isDemoSession()) {
    throw new Error("Profile deletion is disabled in demo mode");
  }

  const authResult = await authenticateRequest();

  if (!authResult.success) {
    throw new Error(authResult.error);
  }

  await deleteProfileRow(authResult.user.id);
  await destroySession();
  revalidatePath("/", "layout");

  return { deletedAuthUser: true };
}
