import "./env-bootstrap.js";
import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().default(4000),
    HOST: z.string().default("0.0.0.0"),
    DATABASE_URL: z.string().url(),
    JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
    JWT_ACCESS_TTL: z.string().default("1d"),
    REDIS_REST_URL: z.string().url().optional(),
    REDIS_REST_TOKEN: z.string().optional(),
    SEED_ADMIN_EMAIL: z.string().email().optional(),
    SEED_ADMIN_PASSWORD: z.string().optional(),
    SEED_ADMIN_NAME: z.string().optional(),
    SEED_TEACHER_EMAIL: z.string().email().optional(),
    SEED_TEACHER_PASSWORD: z.string().optional(),
    SEED_TEACHER_NAME: z.string().optional(),
    SEED_STUDENT_EMAIL: z.string().email().optional(),
    SEED_STUDENT_PASSWORD: z.string().optional(),
    SEED_STUDENT_NAME: z.string().optional(),
    WEB_ORIGIN: z.string().default("http://localhost:3001"),
    TEACHER_WEB_ORIGIN: z.string().default("http://localhost:3002"),
    STUDENT_WEB_ORIGIN: z.string().default("http://localhost:3003"),
    API_PUBLIC_URL: z.string().url().default("http://localhost:4000"),

    /** Easebuzz payment gateway (https://docs.easebuzz.in/) */
    EASEBUZZ_MERCHANT_KEY: z.string().optional(),
    EASEBUZZ_SALT: z.string().optional(),
    EASEBUZZ_ENV: z.enum(["test", "prod", "dev", "local"]).default("test"),

    /**
     * When true in non-production, paid courses can be enrolled without a gateway (demo only).
     * Never enable in production.
     */
    ALLOW_INSECURE_CHECKOUT: z.coerce.boolean().default(false),

    /** Media URLs with this prefix get HMAC-signed query params when MEDIA_SIGNING_SECRET is set */
    MEDIA_SIGNING_BASE_URL: z.string().optional(),
    MEDIA_SIGNING_SECRET: z.string().optional(),
    MEDIA_SIGNING_TTL_SEC: z.coerce.number().default(3600),

    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().default(587),
    SMTP_SECURE: z.coerce.boolean().default(false),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    SMTP_FROM: z.string().email().optional(),

    STRIPE_SECRET_KEY: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.NODE_ENV === "production") {
      if (val.ALLOW_INSECURE_CHECKOUT) {
        ctx.addIssue({
          code: "custom",
          message: "ALLOW_INSECURE_CHECKOUT must be false in production",
          path: ["ALLOW_INSECURE_CHECKOUT"],
        });
      }
      if (!val.EASEBUZZ_MERCHANT_KEY || !val.EASEBUZZ_SALT) {
        ctx.addIssue({
          code: "custom",
          message: "Production requires EASEBUZZ_MERCHANT_KEY and EASEBUZZ_SALT",
          path: ["EASEBUZZ_MERCHANT_KEY"],
        });
      }
      if (val.JWT_SECRET.length < 32) {
        ctx.addIssue({
          code: "custom",
          message: "Production requires JWT_SECRET at least 32 characters",
          path: ["JWT_SECRET"],
        });
      }
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  console.error(parsed.error.format());
  process.exit(1);
}

export const env: AppEnv = parsed.data;
