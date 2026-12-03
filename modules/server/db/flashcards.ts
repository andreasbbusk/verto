import { getSql } from "@/modules/server/db/client";
import { asIsoRow } from "@/modules/server/db/rows";

export async function userOwnsSet(userId: string, setId: string) {
  const [row] = await getSql()`
    select id
    from sets
    where id = ${setId} and user_id = ${userId}
  `;

  return Boolean(row);
}

export async function listFlashcards(userId: string, setId: string) {
  const rows = await getSql()`
    select f.*
    from flashcards f
    join sets s on s.id = f.set_id
    where f.set_id = ${setId} and s.user_id = ${userId}
    order by f.created_at asc
  `;

  return rows.map((row) => asIsoRow(row));
}

export async function findFlashcard(
  userId: string,
  setId: string,
  cardId: string,
) {
  const [row] = await getSql()`
    select f.*
    from flashcards f
    where f.id = ${cardId} and f.set_id = ${setId} and f.user_id = ${userId}
  `;

  return row ? asIsoRow(row) : null;
}

export async function insertFlashcard(input: {
  userId: string;
  setId: string;
  front: string;
  back: string;
  starred: boolean;
}) {
  const [row] = await getSql()`
    insert into flashcards (set_id, user_id, front, back, starred, review_count)
    values (
      ${input.setId},
      ${input.userId},
      ${input.front},
      ${input.back},
      ${input.starred},
      0
    )
    returning *
  `;

  return row ? asIsoRow(row) : null;
}

type FlashcardPatch = {
  front?: string;
  back?: string;
  starred?: boolean;
  reviewCount?: number;
  performance?: unknown;
};

export async function updateFlashcard(
  userId: string,
  setId: string,
  cardId: string,
  patch: FlashcardPatch,
) {
  const performance =
    patch.performance === undefined ? null : getSql().json(patch.performance);
  const [row] = await getSql()`
    update flashcards set
      front = case when ${patch.front !== undefined} then ${patch.front ?? ""} else front end,
      back = case when ${patch.back !== undefined} then ${patch.back ?? ""} else back end,
      starred = case when ${patch.starred !== undefined} then ${patch.starred ?? false} else starred end,
      review_count = case when ${patch.reviewCount !== undefined} then ${patch.reviewCount ?? 0} else review_count end,
      performance = case when ${patch.performance !== undefined} then ${performance} else performance end
    where id = ${cardId} and set_id = ${setId} and user_id = ${userId}
    returning *
  `;

  return row ? asIsoRow(row) : null;
}

export async function deleteFlashcard(
  userId: string,
  setId: string,
  cardId: string,
) {
  const [row] = await getSql()`
    delete from flashcards
    where id = ${cardId} and set_id = ${setId} and user_id = ${userId}
    returning id
  `;

  return Boolean(row);
}
