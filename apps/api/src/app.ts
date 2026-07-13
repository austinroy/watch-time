import { createClerkClient, verifyToken } from "@clerk/backend";
import { verifyWebhook } from "@clerk/backend/webhooks";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import type { ApiConfig } from "@watch-time/config";
import { healthResponseSchema, openApiInfo } from "@watch-time/contracts";
import type { Database, UserRecord } from "@watch-time/database";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import rawBody from "fastify-raw-body";
import { randomUUID } from "node:crypto";

const clerkProvider = "clerk";

export function buildApp(config: ApiConfig, database: Database) {
  const app = Fastify({ logger: { level: config.LOG_LEVEL } });
  const clerk = createClerkClient({
    publishableKey: config.CLERK_PUBLISHABLE_KEY,
    secretKey: config.CLERK_SECRET_KEY
  });

  app.register(helmet);
  app.register(cors, { origin: config.APP_URL, credentials: true });
  app.register(rateLimit, { max: 300, timeWindow: "1 minute" });
  app.register(rawBody, { global: false, encoding: false, runFirst: true });

  app.get("/health/live", async () =>
    healthResponseSchema.parse({ status: "ok", service: "api", version: "0.1.0" })
  );

  app.get("/health/ready", async () =>
    healthResponseSchema.parse({ status: "ok", service: "api", version: "0.1.0" })
  );

  app.get("/v1/openapi.json", async () => openApiInfo);

  app.get("/v1/me", async (request, reply) => {
    const user = await requireCurrentUser(config, database, clerk, request, reply);
    if (!user) return;
    return publicUser(user);
  });

  app.post(
    "/v1/webhooks/clerk",
    { config: { rawBody: true } },
    async (request, reply) => {
      if (!request.rawBody) {
        return reply.code(400).send({ error: { code: "MISSING_RAW_BODY", message: "Raw webhook body is required." } });
      }

      let event;
      try {
        event = await verifyWebhook(toWebRequest(request, config.APP_URL), {
          signingSecret: config.CLERK_WEBHOOK_SIGNING_SECRET
        });
      } catch {
        return reply.code(400).send({
          error: { code: "INVALID_WEBHOOK_SIGNATURE", message: "Webhook signature verification failed." }
        });
      }

      await handleClerkEvent(event, database.users);
      return { received: true };
    }
  );

  return app;
}


export async function handleClerkEvent(
  event: { type: string; data: { id?: string | null } },
  users: Pick<Database["users"], "deleteByIdentity">
): Promise<void> {
  if (event.type === "user.deleted" && event.data.id) {
    await users.deleteByIdentity(clerkProvider, event.data.id);
  }
}

async function requireCurrentUser(
  config: ApiConfig,
  database: Database,
  clerk: ReturnType<typeof createClerkClient>,
  request: FastifyRequest,
  reply: FastifyReply
): Promise<UserRecord | null> {
  const token = readBearerToken(request);
  if (!token) return unauthorized(reply);

  try {
    const claims = await verifyToken(token, {
      secretKey: config.CLERK_SECRET_KEY,
      authorizedParties: [config.APP_URL]
    });
    const existing = await database.users.findByIdentity(clerkProvider, claims.sub);
    if (existing) return existing;

    const clerkUser = await clerk.users.getUser(claims.sub);
    const primaryEmail = clerkUser.emailAddresses.find(
      (email) => email.id === clerkUser.primaryEmailAddressId
    )?.emailAddress ?? null;
    const displayName = clerkUser.fullName || clerkUser.username || primaryEmail || "Watch Time User";

    try {
      return await database.users.createForIdentity({
        id: randomUUID(),
        identityId: randomUUID(),
        provider: clerkProvider,
        providerSubject: clerkUser.id,
        email: primaryEmail,
        username: clerkUser.username,
        displayName
      });
    } catch {
      const racedUser = await database.users.findByIdentity(clerkProvider, claims.sub);
      if (racedUser) return racedUser;
      throw new Error("Failed to provision Clerk user.");
    }
  } catch {
    return unauthorized(reply);
  }
}

function unauthorized(reply: FastifyReply): null {
  reply.code(401).send({
    error: { code: "AUTH_REQUIRED", message: "A valid Clerk session is required." }
  });
  return null;
}

function readBearerToken(request: FastifyRequest): string | null {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith("Bearer ")) return null;
  return authorization.slice("Bearer ".length).trim() || null;
}

function toWebRequest(request: FastifyRequest, appUrl: string): Request {
  const headers = new Headers();
  for (const [key, value] of Object.entries(request.headers)) {
    if (value === undefined) continue;
    headers.set(key, Array.isArray(value) ? value.join(",") : value);
  }

  const body = typeof request.rawBody === "string"
    ? request.rawBody
    : new Uint8Array(request.rawBody!);

  return new Request(new URL(request.url, appUrl), { method: "POST", headers, body });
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
