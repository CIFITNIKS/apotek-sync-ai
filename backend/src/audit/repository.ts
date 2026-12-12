import type { Pool } from "pg";
import type { AuditListQuery, AuditListResult, AuditLog, AuditRepository } from "./types.js";

type Row = {
  id: string;
  actorId: string | null;
  actorName: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  reason: string | null;
  metadata: unknown;
  createdAt: string;
};

function map(row: Row): AuditLog {
  return {
    ...row,
    metadata:
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {},
  };
}

const base = `
  SELECT
    a.id::text AS id,
    a.actor_id::text AS "actorId",
    u.name AS "actorName",
    a.action,
    a.entity_type AS "entityType",
    a.entity_id::text AS "entityId",
    a.reason,
    a.metadata,
    a.created_at::text AS "createdAt"
  FROM audit_logs a
  LEFT JOIN users u ON u.id = a.actor_id
`;

export function createPgAuditRepository(pool: Pool): AuditRepository {
  return {
    async list(query: AuditListQuery): Promise<AuditListResult> {
      const where: string[] = [];
      const params: unknown[] = [];
      const add = (clause: string, value: unknown) => {
        params.push(value);
        where.push(clause.replace("$n", `$${params.length}`));
      };
      if (query.action) add("a.action = $n", query.action);
      if (query.entityType) add("a.entity_type = $n", query.entityType);
      if (query.entityId) add("a.entity_id::text = $n", query.entityId);
      if (query.actorId) add("a.actor_id::text = $n", query.actorId);
      if (query.from) add("a.created_at >= ($n::date::timestamp AT TIME ZONE 'Asia/Jakarta')", query.from);
      if (query.to) add("a.created_at < (($n::date + INTERVAL '1 day')::timestamp AT TIME ZONE 'Asia/Jakarta')", query.to);
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const offset = (query.page - 1) * query.limit;
      params.push(query.limit, offset);
      const limitIdx = params.length - 1;
      const offsetIdx = params.length;
      const [rows, count] = await Promise.all([
        pool.query<Row>(`${base} ${whereSql} ORDER BY a.created_at DESC, a.id DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`, params),
        pool.query<{ total: number }>(
          `SELECT count(*)::int AS total FROM audit_logs a ${whereSql}`,
          params.slice(0, params.length - 2),
        ),
      ]);
      return {
        items: rows.rows.map(map),
        page: query.page,
        limit: query.limit,
        total: count.rows[0]?.total ?? 0,
      };
    },

    async recent(limit: number): Promise<AuditLog[]> {
      const rows = await pool.query<Row>(
        `${base} ORDER BY a.created_at DESC, a.id DESC LIMIT $1`,
        [limit],
      );
      return rows.rows.map(map);
    },
  };
}
