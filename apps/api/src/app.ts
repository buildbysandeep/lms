import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import cookie from "@fastify/cookie";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import { ZodError } from "zod";
import { env } from "./env.js";
import { HttpError } from "./lib/errors.js";
import authPlugin from "./plugins/auth.js";
import maintenancePlugin from "./plugins/maintenance.js";
import { registerRoutes } from "./routes/index.js";
import { redis } from "./lib/redis.js";
import { prisma } from "./lib/prisma.js";
import { tooManyRequests } from "./lib/errors.js";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      env.NODE_ENV === "development"
        ? {
            level: env.LOG_LEVEL,
            transport: {
              target: "pino-pretty",
              options: { colorize: true, translateTime: "HH:MM:ss.l" },
            },
          }
        : { level: env.LOG_LEVEL },
  });

  await app.register(helmet, {
    global: true,
    contentSecurityPolicy: false,
    // Media (video/captions/images) is served by this API but embedded by the
    // separate web panels (different origin/port), so the default
    // Cross-Origin-Resource-Policy: same-origin would block <video>/<img>
    // loads with ERR_BLOCKED_BY_RESPONSE.NotSameOrigin. Allow cross-origin
    // embedding; access to private media is still gated by signed playback
    // tokens, JWT auth, and the CORS allow-list below.
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginEmbedderPolicy: false,
  });
  await app.register(cors, {
    origin: [
      env.WEB_ORIGIN,
      env.TEACHER_WEB_ORIGIN,
      env.STUDENT_WEB_ORIGIN,
      "http://localhost:3001",
      "http://localhost:3002",
      "http://localhost:3003",
    ],
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });
  await app.register(cookie);

  // Parse application/x-www-form-urlencoded bodies. Payment gateways (Easebuzz
  // callback + webhook) post form-encoded data, which Fastify does NOT parse by
  // default — without this they fail with HTTP 415 and payments never finalize.
  // Implemented with Node's URLSearchParams (no extra dependency).
  app.addContentTypeParser(
    "application/x-www-form-urlencoded",
    { parseAs: "string" },
    (_req, body, done) => {
      try {
        const params = new URLSearchParams(body as string);
        const out: Record<string, string> = {};
        for (const [k, v] of params) out[k] = v;
        done(null, out);
      } catch (err) {
        done(err as Error, undefined);
      }
    },
  );

  // Multipart support for direct server-side uploads (small files / fallback).
  // The primary upload path is presigned client→R2 PUT; this guards memory by
  // capping per-file size to the configured maximum.
  await app.register(multipart, {
    limits: {
      fileSize: env.MEDIA_MAX_UPLOAD_MB * 1024 * 1024,
      files: 1,
    },
  });

  const useRedisRl = Boolean(env.REDIS_REST_URL && env.REDIS_REST_TOKEN);
  if (useRedisRl) {
    app.addHook("onRequest", async (request) => {
      const ip = request.ip;
      const bucket = Math.floor(Date.now() / 60_000);
      const key = `rl:${ip}:${bucket}`;
      const n = await redis.incr(key);
      if (n === 1) await redis.expire(key, 120);
      if (n > 300) throw tooManyRequests();
    });
  } else {
    await app.register(rateLimit, {
      max: 300,
      timeWindow: "1 minute",
    });
  }

  // Stricter limiter for sensitive auth endpoints (brute-force / credential
  // stuffing / forgot-password email bombs). Layered ON TOP of the global limit
  // above. Keyed per-IP per sensitive path: max 10 requests / 5 minutes.
  const SENSITIVE_AUTH = /\/auth\/(login|signup|forgot-password|reset-password)$/;
  const AUTH_MAX = 10;
  const AUTH_WINDOW_SEC = 300;
  const authHits = new Map<string, { count: number; resetAt: number }>();
  app.addHook("onRequest", async (request) => {
    if (request.method !== "POST" || !SENSITIVE_AUTH.test(request.url.split("?")[0]!)) {
      return;
    }
    const path = request.url.split("?")[0];
    if (useRedisRl) {
      const bucket = Math.floor(Date.now() / (AUTH_WINDOW_SEC * 1000));
      const key = `rl:auth:${request.ip}:${path}:${bucket}`;
      const n = await redis.incr(key);
      if (n === 1) await redis.expire(key, AUTH_WINDOW_SEC * 2);
      if (n > AUTH_MAX) throw tooManyRequests("Too many attempts. Please try again later.");
      return;
    }
    // In-memory fallback (single instance).
    const key = `${request.ip}:${path}`;
    const now = Date.now();
    const entry = authHits.get(key);
    if (!entry || entry.resetAt < now) {
      authHits.set(key, { count: 1, resetAt: now + AUTH_WINDOW_SEC * 1000 });
      return;
    }
    entry.count += 1;
    if (entry.count > AUTH_MAX) throw tooManyRequests("Too many attempts. Please try again later.");
  });

  await app.register(authPlugin);
  await app.register(maintenancePlugin);

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      // Build a human-readable message from the first issue so clients can show
      // something useful (e.g. "title: Too small …") instead of a generic code.
      const first = error.issues[0];
      const human = first
        ? `${first.path.length ? `${first.path.join(".")}: ` : ""}${first.message}`
        : "Validation failed";
      reply.code(400).send({
        error: "VALIDATION_ERROR",
        message: human,
        issues: error.issues,
      });
      return;
    }

    if (error instanceof HttpError) {
      reply.code(error.statusCode).send({
        error: error.code ?? "ERROR",
        message: error.message,
      });
      return;
    }

    const err = error as { statusCode?: number; code?: string; message?: string };
    request.log.error({ err: error }, "Unhandled error");
    reply.code(err.statusCode ?? 500).send({
      error: err.code ?? "INTERNAL_ERROR",
      message: env.NODE_ENV === "development" ? err.message ?? "Something went wrong" : "Something went wrong",
    });
  });

  // Liveness: cheap, no dependencies — proves the process is up.
  app.get("/health", async () => ({ status: "ok", time: new Date().toISOString() }));

  // Readiness: proves the app can actually serve traffic (DB reachable). Load
  // balancers / k8s should gate routing on this, not on liveness alone.
  app.get("/health/ready", async (_req, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: "ready", time: new Date().toISOString() };
    } catch (err) {
      reply.code(503);
      return {
        status: "unavailable",
        reason: "database-unreachable",
        time: new Date().toISOString(),
      };
    }
  });

  await registerRoutes(app);

  return app;
}
