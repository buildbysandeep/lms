import "./env-bootstrap.js";
import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    // Controls Fastify/pino verbosity. Set LOG_LEVEL=warn (or error/silent)
    // to suppress info-level request/app logs.
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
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

    /** Active payment gateway used to START new checkouts (e.g. "easebuzz", "razorpay"). */
    PAYMENT_GATEWAY: z.string().default("easebuzz"),
    /** Reconciliation sweep interval (seconds). 0 disables the background job. */
    PAYMENT_RECONCILE_INTERVAL_SEC: z.coerce.number().default(300),
    /** Don't reconcile a PENDING purchase until it's at least this old (seconds). */
    PAYMENT_RECONCILE_GRACE_SEC: z.coerce.number().default(120),
    /** Max purchases reconciled per sweep. */
    PAYMENT_RECONCILE_BATCH: z.coerce.number().default(50),
    /** PENDING purchases older than this are expired as abandoned (seconds, default 24h). */
    PAYMENT_PENDING_MAX_AGE_SEC: z.coerce.number().default(86_400),

    /**
     * When true in non-production, paid courses can be enrolled without a gateway (demo only).
     * Never enable in production.
     */
    ALLOW_INSECURE_CHECKOUT: z.coerce.boolean().default(false),

    /** Media URLs with this prefix get HMAC-signed query params when MEDIA_SIGNING_SECRET is set */
    MEDIA_SIGNING_BASE_URL: z.string().optional(),
    MEDIA_SIGNING_SECRET: z.string().optional(),
    MEDIA_SIGNING_TTL_SEC: z.coerce.number().default(3600),

    /**
     * Cloudflare R2 object storage (S3-compatible).
     * https://developers.cloudflare.com/r2/
     * R2_ACCOUNT_ID + R2_ACCESS_KEY_ID + R2_SECRET_ACCESS_KEY + R2_BUCKET enable uploads.
     * R2_PUBLIC_BASE_URL is the public CDN/custom-domain base for serving objects.
     */
    R2_ACCOUNT_ID: z.string().optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),
    R2_BUCKET: z.string().optional(),
    /** Optional explicit endpoint; derived from R2_ACCOUNT_ID when omitted. */
    R2_ENDPOINT: z.string().url().optional(),
    /** Public base URL (CDN / custom domain / r2.dev) used to build object URLs. */
    R2_PUBLIC_BASE_URL: z.string().url().optional(),
    /** Seconds a presigned upload (PUT) URL stays valid. */
    R2_UPLOAD_URL_TTL_SEC: z.coerce.number().default(900),
    /** Max upload size in megabytes accepted by the API (server-side guard). */
    MEDIA_MAX_UPLOAD_MB: z.coerce.number().default(2048),
    /**
     * Optional ClamAV / antivirus REST scanning endpoint. When set, uploaded
     * objects are submitted for malware scanning before being marked READY.
     */
    AV_SCAN_URL: z.string().url().optional(),
    AV_SCAN_TOKEN: z.string().optional(),

    /**
     * Cloudflare Stream — video transcoding + HLS/DASH adaptive-bitrate
     * streaming. https://developers.cloudflare.com/stream/
     * CF_STREAM_ACCOUNT_ID + CF_STREAM_API_TOKEN enable resumable (tus) direct
     * creator uploads, processing-status polling, thumbnails and playback URLs.
     */
    CF_STREAM_ACCOUNT_ID: z.string().optional(),
    CF_STREAM_API_TOKEN: z.string().optional(),
    /**
     * Customer subdomain code used to build playback/iframe/thumbnail URLs, e.g.
     * the `xyz` in `https://customer-xyz.cloudflarestream.com/...`. Optional —
     * the Stream API also returns absolute playback URLs which we prefer.
     */
    CF_STREAM_CUSTOMER_CODE: z.string().optional(),
    /** Secret used to verify Cloudflare Stream webhook signatures. */
    CF_STREAM_WEBHOOK_SECRET: z.string().optional(),
    /** Max accepted video duration (seconds) for a single upload. */
    CF_STREAM_MAX_DURATION_SEC: z.coerce.number().default(21_600),
    /** Require signed playback URLs (private videos) at the Stream edge. */
    CF_STREAM_REQUIRE_SIGNED_URLS: z.coerce.boolean().default(false),

    /** Email via Resend (https://resend.com). RESEND_API_KEY + EMAIL_FROM enable sending. */
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().optional(),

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
