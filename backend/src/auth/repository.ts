import type { Pool } from "pg";
import { roles, type AuthRepository, type AuthUser, type UserRole } from "./types.js";
import { writeAudit } from "../audit/write.js";

interface UserRow {
  id: string;
  name: string;
  username: string;
  passwordHash: string;
  role: string;
  isActive: boolean;
}

function mapRole(role: string): UserRole {
  const validRole = roles.find((candidate) => candidate === role);
  if (!validRole) {
    throw new Error("Database returned an unsupported user role");
  }
  return validRole;
}

function toAuthUser(row: Pick<UserRow, "id" | "name" | "role">): AuthUser {
  return {
    id: row.id,
    name: row.name,
    role: mapRole(row.role),
  };
}

export function createPgAuthRepository(pool: Pool): AuthRepository {
  return {
    async findById(id) {
      const result = await pool.query<Pick<UserRow, "id" | "name" | "role">>(
        `SELECT id::text, name, role
         FROM users
         WHERE id = $1 AND is_active = true`,
        [id],
      );
      const row = result.rows[0];
      return row ? toAuthUser(row) : null;
    },

    async findByUsername(username) {
      const result = await pool.query<UserRow>(
        `SELECT
           id::text,
           name,
           username,
           password_hash AS "passwordHash",
           role,
           is_active AS "isActive"
         FROM users
         WHERE username = $1`,
        [username],
      );
      const row = result.rows[0];
      if (!row) {
        return null;
      }

      return {
        ...toAuthUser(row),
        username: row.username,
        passwordHash: row.passwordHash,
        isActive: row.isActive,
      };
    },

    async recordFailedLogin(username: string) {
      await writeAudit(pool, {
        action: "LOGIN_FAILED",
        entityType: "user",
        metadata: { username },
      });
    },

    async recordLoginSuccess(userId: string, username: string) {
      await writeAudit(pool, {
        actorId: userId,
        action: "LOGIN_SUCCESS",
        entityType: "user",
        entityId: userId,
        metadata: { username },
      });
    },
  };
}
