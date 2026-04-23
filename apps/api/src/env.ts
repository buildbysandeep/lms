import "./env-bootstrap.js";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default("0.0.0.0"),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_ACCESS_TTL: z.string().default("1d"),
  REDIS_REST_URL: z.string().url().optional(),
  REDIS_REST_TOKEN: z.string().optional(),
  SEED_ADMIN_EMAIL: z.string().email().default("admin@excilling.lms"),
  SEED_ADMIN_PASSWORD: z.string().default("changeme123"),
  SEED_ADMIN_NAME: z.string().default("Admin"),
  SEED_TEACHER_EMAIL: z.string().email().default("teacher@excilling.lms"),
  SEED_TEACHER_PASSWORD: z.string().default("teacher12345"),
  SEED_TEACHER_NAME: z.string().default("Dr. Sarah Thompson"),
  SEED_STUDENT_EMAIL: z.string().email().default("student@excilling.lms"),
  SEED_STUDENT_PASSWORD: z.string().default("student12345"),
  SEED_STUDENT_NAME: z.string().default("Alex Rivers"),
  WEB_ORIGIN: z.string().default("http://localhost:3001"),
  TEACHER_WEB_ORIGIN: z.string().default("http://localhost:3002"),
  STUDENT_WEB_ORIGIN: z.string().default("http://localhost:3003"),
});

export type AppEnv = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  console.error(parsed.error.format());
  process.exit(1);
}

export const env: AppEnv = parsed.data;
