export function asIsoRow<T extends Record<string, unknown>>(row: T): T {
  const next: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(row)) {
    next[key] = value instanceof Date ? value.toISOString() : value;
  }

  return next as T;
}
