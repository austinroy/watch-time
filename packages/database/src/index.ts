import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.js";

export type DatabaseConfig = {
  databaseUrl: string;
};

export type Database = ReturnType<typeof createDatabase>;

export type UserRecord = {
  id: string;
  email: string | null;
  username: string | null;
  displayName: string;
  passwordHash: string | null;
  role: string;
  status: string;
};

export type SessionUserRecord = {
  sessionId: string;
  user: Omit<UserRecord, "passwordHash">;
};

export function createDatabase(config: DatabaseConfig) {
  const pool = new Pool({ connectionString: config.databaseUrl });
  const orm = drizzle(pool, { schema });

  return {
    pool,
    orm,
    close: () => pool.end(),
    users: {
      async findByEmail(email: string): Promise<UserRecord | null> {
        const result = await pool.query<UserRecord>(
          `select id, email, username, display_name as "displayName", password_hash as "passwordHash", role, status
           from users
           where lower(email) = lower($1)
           limit 1`,
          [email]
        );

        return result.rows[0] ?? null;
      },

      async create(input: {
        id: string;
        email: string;
        username?: string;
        displayName: string;
        passwordHash: string;
      }): Promise<Omit<UserRecord, "passwordHash">> {
        const result = await pool.query<Omit<UserRecord, "passwordHash">>(
          `insert into users (id, email, username, display_name, password_hash)
           values ($1, $2, $3, $4, $5)
           returning id, email, username, display_name as "displayName", role, status`,
          [
            input.id,
            input.email.toLowerCase(),
            input.username?.toLowerCase() ?? null,
            input.displayName,
            input.passwordHash
          ]
        );

        return result.rows[0]!;
      }
    },
    sessions: {
      async create(input: {
        id: string;
        userId: string;
        sessionTokenHash: string;
        expiresAt: Date;
        userAgent?: string;
      }): Promise<void> {
        await pool.query(
          `insert into sessions (id, user_id, session_token_hash, expires_at, user_agent)
           values ($1, $2, $3, $4, $5)`,
          [input.id, input.userId, input.sessionTokenHash, input.expiresAt, input.userAgent ?? null]
        );
      },

      async findUserByTokenHash(sessionTokenHash: string): Promise<SessionUserRecord | null> {
        const result = await pool.query<SessionUserRecord>(
          `select
             sessions.id as "sessionId",
             json_build_object(
               'id', users.id,
               'email', users.email,
               'username', users.username,
               'displayName', users.display_name,
               'role', users.role,
               'status', users.status
             ) as "user"
           from sessions
           inner join users on users.id = sessions.user_id
           where sessions.session_token_hash = $1
             and sessions.expires_at > now()
             and users.status = 'active'
           limit 1`,
          [sessionTokenHash]
        );

        const row = result.rows[0];
        if (!row) return null;

        await pool.query(`update sessions set last_seen_at = now() where id = $1`, [row.sessionId]);

        return row;
      },

      async deleteByTokenHash(sessionTokenHash: string): Promise<void> {
        await pool.query(`delete from sessions where session_token_hash = $1`, [sessionTokenHash]);
      }
    }
  };
}

export { schema };

export const databaseTables = [
  "users",
  "auth_identities",
  "sessions",
  "media",
  "external_ids",
  "series",
  "seasons",
  "episodes",
  "watch_events",
  "user_media_state",
  "watchlist_entries",
  "ratings"
] as const;
