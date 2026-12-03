import { getSql } from "@/modules/server/db/client";
import { isUniqueViolation } from "@/modules/server/db/errors";
import { asIsoRow } from "@/modules/server/db/rows";

function setShape(sql: ReturnType<typeof getSql>, cards: "count" | "rows") {
  const flashcards =
    cards === "count"
      ? sql`
          json_build_array(json_build_object(
            'count', (
              select count(*)::int from flashcards f where f.set_id = s.id
            )
          )) as flashcards
        `
      : sql`
          coalesce(
            (
              select json_agg(json_build_object(
                'id', f.id,
                'set_id', f.set_id,
                'user_id', f.user_id,
                'front', f.front,
                'back', f.back,
                'starred', f.starred,
                'review_count', f.review_count,
                'performance', f.performance,
                'created_at', f.created_at,
                'updated_at', f.updated_at
              ) order by f.created_at)
              from flashcards f
              where f.set_id = s.id
            ),
            '[]'::json
          ) as flashcards
        `;

  return sql`
    s.id, s.user_id, s.name, s.description, s.difficulty, s.starred,
    s.created_at, s.updated_at,
    coalesce(
      (
        select json_agg(json_build_object(
          'total_reviews', ss.total_reviews,
          'cards_studied', ss.cards_studied,
          'study_sessions', ss.study_sessions,
          'last_studied_at', ss.last_studied_at
        ))
        from set_stats ss
        where ss.set_id = s.id
      ),
      '[]'::json
    ) as set_stats,
    ${flashcards}
  `;
}

export async function listSets(userId: string) {
  const sql = getSql();
  const rows = await sql`
    select ${setShape(sql, "count")}
    from sets s
    where s.user_id = ${userId}
    order by s.created_at desc
  `;

  return rows.map((row) => asIsoRow(row));
}

export async function findSet(userId: string, setId: string) {
  const sql = getSql();
  const [row] = await sql`
    select ${setShape(sql, "rows")}
    from sets s
    where s.id = ${setId} and s.user_id = ${userId}
  `;

  return row ? asIsoRow(row) : null;
}

export async function findSetIdByName(userId: string, name: string) {
  const [row] = await getSql()`
    select id
    from sets
    where user_id = ${userId} and lower(name) = lower(${name})
    limit 1
  `;

  return row ? String(row.id) : null;
}

export async function insertSet(input: {
  userId: string;
  name: string;
  description: string;
  difficulty: number;
  starred: boolean;
}) {
  const sql = getSql();

  let createdId: string;

  try {
    createdId = await sql.begin(async (tx) => {
      const [created] = await tx`
        insert into sets (user_id, name, description, difficulty, starred)
        values (
          ${input.userId},
          ${input.name},
          ${input.description},
          ${input.difficulty},
          ${input.starred}
        )
        returning id
      `;

      await tx`
        insert into set_stats (set_id)
        values (${created.id})
      `;

      return String(created.id);
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new Error("Set already exists");
    }

    throw error;
  }

  return findSet(input.userId, createdId);
}

type SetPatch = {
  name?: string;
  description?: string;
  difficulty?: number;
  starred?: boolean;
};

export async function updateSet(userId: string, setId: string, patch: SetPatch) {
  const [updated] = await getSql()`
    update sets set
      name = case when ${patch.name !== undefined} then ${patch.name ?? ""} else name end,
      description = case when ${patch.description !== undefined} then ${patch.description ?? ""} else description end,
      difficulty = case when ${patch.difficulty !== undefined} then ${patch.difficulty ?? 3} else difficulty end,
      starred = case when ${patch.starred !== undefined} then ${patch.starred ?? false} else starred end
    where id = ${setId} and user_id = ${userId}
    returning id
  `;

  if (!updated) {
    return null;
  }

  return findSet(userId, setId);
}

export async function deleteSet(userId: string, setId: string) {
  const [deleted] = await getSql()`
    delete from sets
    where id = ${setId} and user_id = ${userId}
    returning id
  `;

  return Boolean(deleted);
}

export async function recordSetStudy(userId: string, setId: string) {
  const sql = getSql();
  const [owned] = await sql`
    select id from sets where id = ${setId} and user_id = ${userId}
  `;

  if (!owned) {
    throw new Error("Set not found");
  }

  const reviews = await sql`
    select review_count
    from flashcards
    where set_id = ${setId} and user_id = ${userId}
  `;
  const totalReviews = reviews.reduce(
    (sum, card) => sum + Number(card.review_count ?? 0),
    0,
  );
  const [existing] = await sql`
    select study_sessions
    from set_stats
    where set_id = ${setId}
  `;
  const [updated] = await sql`
    insert into set_stats (
      set_id, total_reviews, cards_studied, study_sessions, last_studied_at
    )
    values (
      ${setId},
      ${totalReviews},
      ${totalReviews},
      ${Number(existing?.study_sessions ?? 0) + 1},
      now()
    )
    on conflict (set_id) do update set
      total_reviews = excluded.total_reviews,
      cards_studied = excluded.cards_studied,
      study_sessions = excluded.study_sessions,
      last_studied_at = excluded.last_studied_at
    returning total_reviews, cards_studied, study_sessions, last_studied_at
  `;

  return {
    totalReviews: Number(updated.total_reviews ?? 0),
    cardsStudied: Number(updated.cards_studied ?? 0),
    studySessions: Number(updated.study_sessions ?? 0),
    lastStudiedAt:
      updated.last_studied_at instanceof Date
        ? updated.last_studied_at.toISOString()
        : (updated.last_studied_at ?? null),
  };
}
