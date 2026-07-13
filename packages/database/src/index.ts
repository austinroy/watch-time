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
  role: string;
  status: string;
};

export function createDatabase(config: DatabaseConfig) {
  const pool = new Pool({ connectionString: config.databaseUrl });
  const orm = drizzle(pool, { schema });

  return {
    pool,
    orm,
    close: () => pool.end(),
    users: {
      async findByIdentity(provider: string, providerSubject: string): Promise<UserRecord | null> {
        const result = await pool.query<UserRecord>(
          `select users.id, users.email, users.username, users.display_name as "displayName",
                  users.role, users.status
           from auth_identities
           inner join users on users.id = auth_identities.user_id
           where auth_identities.provider = $1 and auth_identities.provider_subject = $2
           limit 1`,
          [provider, providerSubject]
        );

        return result.rows[0] ?? null;
      },

      async createForIdentity(input: {
        id: string;
        identityId: string;
        provider: string;
        providerSubject: string;
        email: string | null;
        username?: string | null;
        displayName: string;
      }): Promise<UserRecord> {
        const client = await pool.connect();
        try {
          await client.query("begin");
          const result = await client.query<UserRecord>(
            `insert into users (id, email, username, display_name)
             values ($1, $2, $3, $4)
             returning id, email, username, display_name as "displayName", role, status`,
            [input.id, input.email?.toLowerCase() ?? null, input.username?.toLowerCase() ?? null, input.displayName]
          );
          await client.query(
            `insert into auth_identities (id, user_id, provider, provider_subject)
             values ($1, $2, $3, $4)`,
            [input.identityId, input.id, input.provider, input.providerSubject]
          );
          await client.query("commit");
          return result.rows[0]!;
        } catch (error) {
          await client.query("rollback");
          throw error;
        } finally {
          client.release();
        }
      },

      async deleteByIdentity(provider: string, providerSubject: string): Promise<boolean> {
        const result = await pool.query(
          `delete from users
           using auth_identities
           where users.id = auth_identities.user_id
             and auth_identities.provider = $1
             and auth_identities.provider_subject = $2`,
          [provider, providerSubject]
        );

        return (result.rowCount ?? 0) > 0;
      }
    }
  };
}

export { schema };

export const databaseTables = [
  "users",
  "auth_identities",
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
