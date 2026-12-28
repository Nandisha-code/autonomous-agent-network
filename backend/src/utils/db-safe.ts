/**
 * Schema-drift safety for read endpoints.
 *
 * Production once 500'd on dashboard/monitoring reads because an
 * optional table (assignments/messages/executions) had not been
 * migrated yet: one missing table killed the whole Promise.all.
 * Optional reads now degrade to a fallback (empty list / 0) ONLY for
 * missing-table / missing-column errors, with a loud server log.
 * Every other error still throws, so real bugs are never hidden.
 */
export function isMissingSchema(error: unknown): boolean {
  const e = error as { code?: string; message?: string } | null;
  if (!e || typeof e !== "object") return false;
  // P2021 = table does not exist, P2022 = column does not exist.
  if (e.code === "P2021" || e.code === "P2022") return true;
  return /does not exist in the current database|relation .* does not exist|column .* does not exist/i.test(
    e.message || "",
  );
}

export async function optionalQuery<T>(
  label: string,
  query: () => Promise<T>,
  fallback: T,
): Promise<T> {
  try {
    return await query();
  } catch (error) {
    if (!isMissingSchema(error)) throw error;
    console.error(
      `[db-safe] ${label}: table/column missing, returning fallback. ` +
        "Run the start script / `npm run db:setup` to migrate.",
      error,
    );
    return fallback;
  }
}
