import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import type { ApiConfig } from "@watch-time/config";
import { healthResponseSchema, openApiInfo } from "@watch-time/contracts";
import type { Database, UserRecord } from "@watch-time/database";
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import { z } from "zod";

const sessionCookieName = "wt_session";

const registerSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(32).optional(),
  displayName: z.string().min(1).max(120),
  password: z.string().min(8).max(256)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(256)
});

export function buildApp(config: ApiConfig, database: Database) {
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL
    }
  });

  app.register(helmet);
  app.register(cors, {
    origin: config.APP_URL,
    credentials: true
  });
  app.register(rateLimit, {
    max: 300,
    timeWindow: "1 minute"
  });

  app.get("/health/live", async () =>
    healthResponseSchema.parse({
      status: "ok",
      service: "api",
      version: "0.1.0"
    })
  );

  app.get("/health/ready", async () =>
    healthResponseSchema.parse({
      status: "ok",
      service: "api",
      version: "0.1.0"
    })
  );

  app.get("/v1/openapi.json", async () => openApiInfo);

  app.post("/v1/auth/register", async (request, reply) => {
    const body = registerSchema.parse(request.body);
    const existingUser = await database.users.findByEmail(body.email);

    if (existingUser) {
      return reply.code(409).send({
        error: {
          code: "EMAIL_ALREADY_REGISTERED",
          message: "An account already exists for that email address."
        }
      });
    }

    const user = await database.users.create({
      id: randomUUID(),
      email: body.email,
      username: body.username,
      displayName: body.displayName,
      passwordHash: hashPassword(body.password)
    });

    const session = await createSession(database, user.id, request.headers["user-agent"]);
    setSessionCookie(reply, config, session.token, session.expiresAt);

    return reply.code(201).send({ user });
  });

  app.post("/v1/auth/login", async (request, reply) => {
    const body = loginSchema.parse(request.body);
    const user = await database.users.findByEmail(body.email);

    if (!user?.passwordHash || !verifyPassword(body.password, user.passwordHash)) {
      return reply.code(401).send({
        error: {
          code: "INVALID_CREDENTIALS",
          message: "The email or password is incorrect."
        }
      });
    }

    const session = await createSession(database, user.id, request.headers["user-agent"]);
    setSessionCookie(reply, config, session.token, session.expiresAt);

    return {
      user: publicUser(user)
    };
  });

  app.post("/v1/auth/logout", async (request, reply) => {
    const token = readSessionToken(request);

    if (token) {
      await database.sessions.deleteByTokenHash(hashSessionToken(token));
    }

    clearSessionCookie(reply, config);

    return { ok: true };
  });

  app.get("/v1/me", async (request, reply) => {
    const currentUser = await requireCurrentUser(config, database, request, reply);
    if (!currentUser) return;

    return currentUser.user;
  });

  return app;
}

async function createSession(database: Database, userId: string, userAgent: string | undefined) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);

  await database.sessions.create({
    id: randomUUID(),
    userId,
    sessionTokenHash: hashSessionToken(token),
    expiresAt,
    userAgent
  });

  return { token, expiresAt };
}

async function requireCurrentUser(
  config: ApiConfig,
  database: Database,
  request: FastifyRequest,
  reply: FastifyReply
) {
  if (config.APP_MODE === "single_user") {
    let defaultUser = await database.users.findByEmail("default@watchtime.local");
    if (!defaultUser) {
      defaultUser = await database.users.create({
        id: "00000000-0000-0000-0000-000000000000",
        email: "default@watchtime.local",
        username: "default",
        displayName: "Default User",
        passwordHash: "single_user_mode"
      }) as UserRecord;
    }
    return {
      sessionId: "single-user-session",
      user: {
        id: defaultUser.id,
        email: defaultUser.email,
        username: defaultUser.username,
        displayName: defaultUser.displayName,
        role: defaultUser.role,
        status: defaultUser.status
      }
    };
  }

  const token = readSessionToken(request);

  if (!token) {
    reply.code(401).send({
      error: {
        code: "AUTH_REQUIRED",
        message: "Authentication is required."
      }
    });
    return null;
  }

  const session = await database.sessions.findUserByTokenHash(hashSessionToken(token));

  if (!session) {
    clearSessionCookie(reply, config);
    reply.code(401).send({
      error: {
        code: "AUTH_REQUIRED",
        message: "Authentication is required."
      }
    });
    return null;
  }

  return session;
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("base64url");
  const hash = scryptSync(password, salt, 64).toString("base64url");
  return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [algorithm, salt, hash] = storedHash.split(":");
  if (algorithm !== "scrypt" || !salt || !hash) return false;

  const expected = Buffer.from(hash, "base64url");
  const actual = scryptSync(password, salt, 64);

  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function readSessionToken(request: FastifyRequest): string | null {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) return null;

  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((cookie) => {
      const [key, ...value] = cookie.trim().split("=");
      return [key, decodeURIComponent(value.join("="))];
    })
  );

  return cookies[sessionCookieName] ?? null;
}

function setSessionCookie(reply: FastifyReply, config: ApiConfig, token: string, expiresAt: Date) {
  reply.header(
    "set-cookie",
    serializeCookie(sessionCookieName, token, {
      expires: expiresAt,
      secure: config.APP_ENV === "production"
    })
  );
}

function clearSessionCookie(reply: FastifyReply, config: Pick<ApiConfig, "APP_ENV">) {
  reply.header(
    "set-cookie",
    serializeCookie(sessionCookieName, "", {
      expires: new Date(0),
      secure: config.APP_ENV === "production"
    })
  );
}

function serializeCookie(
  name: string,
  value: string,
  options: {
    expires: Date;
    secure: boolean;
  }
): string {
  return [
    `${name}=${encodeURIComponent(value)}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    `Expires=${options.expires.toUTCString()}`,
    options.secure ? "Secure" : null
  ]
    .filter(Boolean)
    .join("; ");
}

function publicUser(user: UserRecord) {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    status: user.status
  };
}
