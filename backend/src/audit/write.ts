import type { Pool, PoolClient } from "pg";

type Db = Pool | PoolClient;

export async function writeAudit(
  db: Db,
  entry: {
    actorId?: string | null;
    action: string;
    entityType?: string | null;
    entityId?: string | null;
    reason?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await db.query(
    `INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, reason, metadata)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
    [
      entry.actorId ?? null,
      entry.action,
      entry.entityType ?? null,
      entry.entityId ?? null,
      entry.reason ?? null,
      JSON.stringify(entry.metadata ?? {}),
    ],
  );
}
