import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import { ZodError } from "zod";
import { env } from "./env.js";
import { HttpError } from "./lib/errors.js";
import authPlugin from "./plugins/auth.js";
import { registerRoutes } from "./routes/index.js";
import { redis } from "./lib/redis.js";
import { tooManyRequests } from "./lib/errors.js";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      env.NODE_ENV === "development"
        ? {
            level: "info",
            transport: {
              target: "pino-pretty",
              options: { colorize: true, translateTime: "HH:MM:ss.l" },
            },
          }
        : { level: "info" },
  });

  await app.register(helmet, { global: true, contentSecurityPolicy: false });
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
  });
  await app.register(cookie);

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

  await app.register(authPlugin);

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      reply.code(400).send({
        error: "VALIDATION_ERROR",
        message: "Validation failed",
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

  app.get("/health", async () => ({ status: "ok", time: new Date().toISOString() }));

  await registerRoutes(app);

  return app;
}
