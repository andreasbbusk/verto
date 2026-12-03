"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireProfileId } from "@/modules/server/auth/session";
import {
  deleteFlashcard as deleteFlashcardRow,
  findFlashcard,
  insertFlashcard,
  listFlashcards,
  updateFlashcard as updateFlashcardRow,
  userOwnsSet,
} from "@/modules/server/db/flashcards";
import {
  getDemoFlashcardById,
  getDemoFlashcardsBySet,
} from "@/modules/server/demo/data";
import { isDemoSession } from "@/modules/server/demo/session";
import { mapFlashcard } from "@/modules/server/mappers/flashcards";
import {
  createFlashcardSchema,
  updateFlashcardSchema,
} from "@/modules/schemas/flashcard.schema";
import type {
  BulkCreateResult,
  CreateFlashcardData,
  Flashcard,
  UpdateFlashcardData,
} from "@/modules/types/types";

const bulkFlashcardSchema = z.object({
  flashcards: z
    .array(
      z.object({
        front: z.string().min(1).max(1000),
        back: z.string().min(1).max(1000),
        starred: z.boolean().optional().default(false),
      }),
    )
    .min(1, "At least one flashcard is required"),
});

async function requireOwnedSet(setId: string) {
  const userId = await requireProfileId();
  const ownsSet = await userOwnsSet(userId, setId);

  if (!ownsSet) {
    throw new Error("Set not found");
  }

  return userId;
}

export async function getFlashcardsBySet(setId: string): Promise<Flashcard[]> {
  if (!setId) {
    throw new Error("Invalid set ID");
  }

  if (await isDemoSession()) {
    return getDemoFlashcardsBySet(setId);
  }

  const userId = await requireProfileId();
  const rows = await listFlashcards(userId, setId);
  return rows.map(mapFlashcard);
}

export async function createFlashcard(
  setId: string,
  data: Omit<CreateFlashcardData, "setId">,
): Promise<Flashcard> {
  if (await isDemoSession()) {
    throw new Error("Flashcard creation is disabled in demo mode");
  }

  if (!setId) {
    throw new Error("Invalid set ID");
  }

  const validation = createFlashcardSchema.safeParse({ ...data, setId });

  if (!validation.success) {
    throw new Error(validation.error.issues[0].message);
  }

  const userId = await requireOwnedSet(setId);
  const created = await insertFlashcard({
    userId,
    setId,
    front: validation.data.front.trim(),
    back: validation.data.back.trim(),
    starred: validation.data.starred ?? false,
  });

  if (!created) {
    throw new Error("Failed to create flashcard");
  }

  revalidatePath(`/sets/${setId}`);
  revalidatePath("/sets");
  return mapFlashcard(created);
}

export async function updateFlashcard(
  setId: string,
  cardId: string,
  data: UpdateFlashcardData,
): Promise<Flashcard> {
  if (await isDemoSession()) {
    const existing = getDemoFlashcardById(setId, cardId);
    if (!existing) {
      throw new Error("Flashcard not found");
    }

    return {
      ...existing,
      ...(data.front !== undefined ? { front: data.front } : {}),
      ...(data.back !== undefined ? { back: data.back } : {}),
      ...(data.starred !== undefined ? { starred: data.starred } : {}),
      ...(data.reviewCount !== undefined ? { reviewCount: data.reviewCount } : {}),
      ...(data.performance !== undefined ? { performance: data.performance } : {}),
      updatedAt: new Date().toISOString(),
    };
  }

  if (!setId || !cardId) {
    throw new Error("Invalid ID");
  }

  const validation = updateFlashcardSchema.safeParse(data);

  if (!validation.success) {
    throw new Error(validation.error.issues[0].message);
  }

  const userId = await requireProfileId();
  const updated = await updateFlashcardRow(userId, setId, cardId, {
    front: validation.data.front?.trim(),
    back: validation.data.back?.trim(),
    starred: validation.data.starred,
    reviewCount: validation.data.reviewCount,
    performance: validation.data.performance,
  });

  if (!updated) {
    throw new Error("Flashcard not found");
  }

  revalidatePath(`/sets/${setId}`);
  revalidatePath("/sets");
  return mapFlashcard(updated);
}

export async function deleteFlashcard(
  setId: string,
  cardId: string,
): Promise<Flashcard> {
  if (await isDemoSession()) {
    const existing = getDemoFlashcardById(setId, cardId);
    if (!existing) {
      throw new Error("Flashcard not found");
    }
    return existing;
  }

  if (!setId || !cardId) {
    throw new Error("Invalid ID");
  }

  const userId = await requireProfileId();
  const existing = await findFlashcard(userId, setId, cardId);

  if (!existing) {
    throw new Error("Flashcard not found");
  }

  const deleted = await deleteFlashcardRow(userId, setId, cardId);

  if (!deleted) {
    throw new Error("Failed to delete flashcard");
  }

  revalidatePath(`/sets/${setId}`);
  revalidatePath("/sets");
  return mapFlashcard(existing);
}

export async function createFlashcardsBulk(
  setId: string,
  flashcards: Omit<CreateFlashcardData, "setId">[],
): Promise<BulkCreateResult> {
  if (await isDemoSession()) {
    return {
      created: [],
      failed: flashcards.map((card, index) => ({
        index,
        card,
        error: "Bulk creation is disabled in demo mode",
      })),
      successCount: 0,
      failureCount: flashcards.length,
    };
  }

  if (!setId) {
    throw new Error("Invalid set ID");
  }

  const validation = bulkFlashcardSchema.safeParse({ flashcards });

  if (!validation.success) {
    throw new Error(validation.error.issues[0].message);
  }

  const userId = await requireOwnedSet(setId);
  const result: BulkCreateResult = {
    created: [],
    failed: [],
    successCount: 0,
    failureCount: 0,
  };

  for (let index = 0; index < flashcards.length; index++) {
    const card = flashcards[index];
    const cardValidation = createFlashcardSchema.safeParse({ ...card, setId });

    if (!cardValidation.success) {
      result.failed.push({
        index,
        card,
        error: cardValidation.error.issues[0].message,
      });
      result.failureCount++;
      continue;
    }

    try {
      const created = await insertFlashcard({
        userId,
        setId,
        front: cardValidation.data.front.trim(),
        back: cardValidation.data.back.trim(),
        starred: cardValidation.data.starred ?? false,
      });

      if (!created) {
        throw new Error("Failed to create flashcard");
      }

      result.created.push(mapFlashcard(created));
      result.successCount++;
    } catch (error) {
      result.failed.push({
        index,
        card,
        error: error instanceof Error ? error.message : "Unknown error",
      });
      result.failureCount++;
    }
  }

  revalidatePath(`/sets/${setId}`);
  revalidatePath("/sets");
  return result;
}
