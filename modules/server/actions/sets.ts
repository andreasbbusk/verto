"use server";

import { revalidatePath } from "next/cache";
import { requireProfileId } from "@/modules/server/auth/session";
import {
  deleteSet as deleteSetRow,
  findSet,
  findSetIdByName,
  insertSet,
  listSets,
  recordSetStudy,
  updateSet as updateSetRow,
} from "@/modules/server/db/sets";
import {
  getDemoSetById,
  getDemoSets,
  getDemoSetStatsAfterStudy,
} from "@/modules/server/demo/data";
import { isDemoSession } from "@/modules/server/demo/session";
import { mapSet } from "@/modules/server/mappers/sets";
import { createSetSchema, updateSetSchema } from "@/modules/schemas/set.schema";
import type {
  CreateSetData,
  FlashcardSet,
  SetStats,
  UpdateSetData,
} from "@/modules/types/types";

export async function getSets(): Promise<FlashcardSet[]> {
  if (await isDemoSession()) {
    return getDemoSets();
  }

  const userId = await requireProfileId();
  const rows = await listSets(userId);
  return rows.map(mapSet);
}

export async function getSetById(id: string): Promise<FlashcardSet> {
  if (!id) {
    throw new Error("Invalid set ID");
  }

  if (await isDemoSession()) {
    const demoSet = getDemoSetById(id);
    if (!demoSet) {
      throw new Error("Set not found");
    }
    return demoSet;
  }

  const userId = await requireProfileId();
  const row = await findSet(userId, id);

  if (!row) {
    throw new Error("Set not found");
  }

  return mapSet(row);
}

export async function createSet(data: CreateSetData): Promise<FlashcardSet> {
  if (await isDemoSession()) {
    throw new Error("Set creation is disabled in demo mode");
  }

  const userId = await requireProfileId();
  const validation = createSetSchema.safeParse(data);

  if (!validation.success) {
    throw new Error(validation.error.issues[0].message);
  }

  const trimmedName = validation.data.name.trim();
  const existingId = await findSetIdByName(userId, trimmedName);

  if (existingId) {
    throw new Error("Set already exists");
  }

  const created = await insertSet({
    userId,
    name: trimmedName,
    description: validation.data.description?.trim() || "",
    difficulty: validation.data.difficulty ?? 3,
    starred: validation.data.starred ?? false,
  });

  if (!created) {
    throw new Error("Failed to create set");
  }

  revalidatePath("/sets");
  return mapSet(created);
}

export async function updateSet(
  id: string,
  data: UpdateSetData,
): Promise<FlashcardSet> {
  if (!id) {
    throw new Error("Invalid set ID");
  }

  if (await isDemoSession()) {
    const existing = getDemoSetById(id);
    if (!existing) {
      throw new Error("Set not found");
    }
    return {
      ...existing,
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.difficulty !== undefined ? { difficulty: data.difficulty } : {}),
      ...(data.starred !== undefined ? { starred: data.starred } : {}),
      updatedAt: new Date().toISOString(),
    };
  }

  const userId = await requireProfileId();
  const validation = updateSetSchema.safeParse(data);

  if (!validation.success) {
    throw new Error(validation.error.issues[0].message);
  }

  const updated = await updateSetRow(userId, id, {
    name: validation.data.name?.trim(),
    description: validation.data.description?.trim(),
    difficulty: validation.data.difficulty,
    starred: validation.data.starred,
  });

  if (!updated) {
    throw new Error("Set not found");
  }

  revalidatePath(`/sets/${id}`);
  return mapSet(updated);
}

export async function deleteSet(id: string): Promise<FlashcardSet> {
  if (!id) {
    throw new Error("Invalid set ID");
  }

  if (await isDemoSession()) {
    const existing = getDemoSetById(id);
    if (!existing) {
      throw new Error("Set not found");
    }
    return existing;
  }

  const userId = await requireProfileId();
  const existing = await findSet(userId, id);

  if (!existing) {
    throw new Error("Set not found");
  }

  const deleted = await deleteSetRow(userId, id);

  if (!deleted) {
    throw new Error("Failed to delete set");
  }

  revalidatePath("/sets");
  return mapSet(existing);
}

export async function recordSetStudySession(setId: string): Promise<SetStats> {
  if (!setId) {
    throw new Error("Invalid set ID");
  }

  if (await isDemoSession()) {
    return getDemoSetStatsAfterStudy(setId);
  }

  const userId = await requireProfileId();
  const stats = await recordSetStudy(userId, setId);

  revalidatePath(`/sets/${setId}`);
  revalidatePath("/sets");
  return stats;
}
