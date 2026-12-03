import { asIsoRow } from "@/modules/server/db/rows";
import { getSql } from "@/modules/server/db/client";

const profileColumns = `
  p.id, p.email, p.name, p.created_at, p.updated_at, p.last_login,
  p.study_goal, p.theme, p.notifications
`;

function profileStats(sql: ReturnType<typeof getSql>) {
  return sql`
    coalesce(
      (
        select json_agg(json_build_object(
          'total_study_sessions', ps.total_study_sessions,
          'current_streak', ps.current_streak,
          'longest_streak', ps.longest_streak,
          'total_cards_studied', ps.total_cards_studied,
          'last_studied_at', ps.last_studied_at
        ))
        from profile_stats ps
        where ps.profile_id = p.id
      ),
      '[]'::json
    ) as profile_stats
  `;
}

export async function findProfile(id: string) {
  const sql = getSql();
  const [row] = await sql`
    select ${sql.unsafe(profileColumns)}, ${profileStats(sql)}
    from profiles p
    where p.id = ${id}
  `;

  return row ? asIsoRow(row) : null;
}

export async function findProfileByEmail(email: string) {
  const [row] = await getSql()`
    select id, email, name, password_hash
    from profiles
    where email = ${email}
  `;

  return row ?? null;
}

export async function insertProfile(input: {
  email: string;
  passwordHash: string;
  name: string;
}) {
  const sql = getSql();

  const [created] = await sql`
    insert into profiles (email, password_hash, name)
    values (${input.email}, ${input.passwordHash}, ${input.name})
    returning id
  `;

  await sql`
    insert into profile_stats (profile_id)
    values (${created.id})
  `;

  return String(created.id);
}

type ProfilePatch = {
  name?: string;
  studyGoal?: number;
  theme?: string;
  notifications?: boolean;
  lastLogin?: string;
};

export async function updateProfile(id: string, patch: ProfilePatch) {
  await getSql()`
    update profiles set
      name = case when ${patch.name !== undefined} then ${patch.name ?? ""} else name end,
      study_goal = case when ${patch.studyGoal !== undefined} then ${patch.studyGoal ?? 20} else study_goal end,
      theme = case when ${patch.theme !== undefined} then ${patch.theme ?? "system"} else theme end,
      notifications = case when ${patch.notifications !== undefined} then ${patch.notifications ?? true} else notifications end,
      last_login = case when ${patch.lastLogin !== undefined} then ${patch.lastLogin ?? null} else last_login end
    where id = ${id}
  `;

  return findProfile(id);
}

type ProfileStatsPatch = {
  totalStudySessions?: number;
  currentStreak?: number;
  longestStreak?: number;
  totalCardsStudied?: number;
  lastStudiedAt?: string;
};

export async function updateProfileStats(id: string, patch: ProfileStatsPatch) {
  await getSql()`
    insert into profile_stats (
      profile_id,
      total_study_sessions,
      current_streak,
      longest_streak,
      total_cards_studied,
      last_studied_at
    )
    values (
      ${id},
      ${patch.totalStudySessions ?? 0},
      ${patch.currentStreak ?? 0},
      ${patch.longestStreak ?? 0},
      ${patch.totalCardsStudied ?? 0},
      ${patch.lastStudiedAt ?? null}
    )
    on conflict (profile_id) do update set
      total_study_sessions = case
        when ${patch.totalStudySessions !== undefined} then excluded.total_study_sessions
        else profile_stats.total_study_sessions
      end,
      current_streak = case
        when ${patch.currentStreak !== undefined} then excluded.current_streak
        else profile_stats.current_streak
      end,
      longest_streak = case
        when ${patch.longestStreak !== undefined} then excluded.longest_streak
        else profile_stats.longest_streak
      end,
      total_cards_studied = case
        when ${patch.totalCardsStudied !== undefined} then excluded.total_cards_studied
        else profile_stats.total_cards_studied
      end,
      last_studied_at = case
        when ${patch.lastStudiedAt !== undefined} then excluded.last_studied_at
        else profile_stats.last_studied_at
      end
  `;

  return findProfile(id);
}

export async function deleteProfile(id: string) {
  await getSql()`
    delete from profiles
    where id = ${id}
  `;
}

export async function touchLastLogin(id: string) {
  await getSql()`
    update profiles
    set last_login = now()
    where id = ${id}
  `;
}
