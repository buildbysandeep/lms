/**
 * Cloudflare R2 object storage client (S3-compatible).
 *
 * R2 speaks the S3 API, so we use the AWS SDK v3 pointed at the account's
 * R2 endpoint. This wrapper centralizes:
 *   - presigned PUT URLs for direct client→R2 uploads
 *   - presigned GET URLs for private object playback
 *   - public CDN URL construction for world-readable objects
 *   - server-side delete + head (metadata) helpers
 *
 * When R2 is not configured the client is `null` and callers should surface a
 * clear "storage not configured" error rather than crashing at boot.
 */
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../env.js";

export type StorageConfig = {
  bucket: string;
  endpoint: string;
  publicBaseUrl?: string;
};

function buildClient(): { client: S3Client; config: StorageConfig } | null {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET } = env;
  if (!R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) return null;

  const endpoint =
    env.R2_ENDPOINT ??
    (R2_ACCOUNT_ID ? `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : undefined);
  if (!endpoint) return null;

  const client = new S3Client({
    region: "auto",
    endpoint,
    credentials: {
      accessKeyId: R2_ACCESS_KEY_ID,
      secretAccessKey: R2_SECRET_ACCESS_KEY,
    },
    // R2 requires path-style addressing.
    forcePathStyle: true,
  });

  return {
    client,
    config: {
      bucket: R2_BUCKET,
      endpoint,
      publicBaseUrl: env.R2_PUBLIC_BASE_URL,
    },
  };
}

const instance = buildClient();

export const storageEnabled = instance !== null;
export const storageConfig: StorageConfig | null = instance?.config ?? null;

function requireStorage() {
  if (!instance) {
    throw new Error("Object storage (Cloudflare R2) is not configured");
  }
  return instance;
}

/** Presigned URL the client uses to PUT bytes directly to R2. */
export async function createUploadUrl(params: {
  key: string;
  contentType: string;
  contentLength?: number;
}): Promise<{ url: string; expiresIn: number }> {
  const { client, config } = requireStorage();
  const cmd = new PutObjectCommand({
    Bucket: config.bucket,
    Key: params.key,
    ContentType: params.contentType,
    ...(params.contentLength ? { ContentLength: params.contentLength } : {}),
  });
  const expiresIn = env.R2_UPLOAD_URL_TTL_SEC;
  const url = await getSignedUrl(client, cmd, { expiresIn });
  return { url, expiresIn };
}

/** Presigned URL to GET (download/stream) a private object for a limited time. */
export async function createDownloadUrl(params: {
  key: string;
  expiresInSec?: number;
  downloadFilename?: string;
}): Promise<string> {
  const { client, config } = requireStorage();
  const cmd = new GetObjectCommand({
    Bucket: config.bucket,
    Key: params.key,
    ...(params.downloadFilename
      ? { ResponseContentDisposition: `attachment; filename="${params.downloadFilename}"` }
      : {}),
  });
  return getSignedUrl(client, cmd, {
    expiresIn: params.expiresInSec ?? env.MEDIA_SIGNING_TTL_SEC,
  });
}

/** Public CDN URL for a world-readable object (only valid when R2_PUBLIC_BASE_URL is set). */
export function publicUrlForKey(key: string): string | null {
  if (!storageConfig?.publicBaseUrl) return null;
  return `${storageConfig.publicBaseUrl.replace(/\/$/, "")}/${key}`;
}

export async function deleteObject(key: string): Promise<void> {
  const { client, config } = requireStorage();
  await client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
}

export async function headObject(
  key: string,
): Promise<{ contentLength: number; contentType?: string } | null> {
  const { client, config } = requireStorage();
  try {
    const res = await client.send(new HeadObjectCommand({ Bucket: config.bucket, Key: key }));
    return {
      contentLength: res.ContentLength ?? 0,
      contentType: res.ContentType,
    };
  } catch {
    return null;
  }
}

/** Stream bytes of a private object back through the API (playback proxy). */
export async function getObjectStream(
  key: string,
  range?: string,
): Promise<{
  body: NodeJS.ReadableStream;
  contentType?: string;
  contentLength?: number;
  contentRange?: string;
  acceptRanges?: string;
  statusCode: number;
} | null> {
  const { client, config } = requireStorage();
  try {
    const res = await client.send(
      new GetObjectCommand({
        Bucket: config.bucket,
        Key: key,
        ...(range ? { Range: range } : {}),
      }),
    );
    return {
      body: res.Body as unknown as NodeJS.ReadableStream,
      contentType: res.ContentType,
      contentLength: res.ContentLength,
      contentRange: res.ContentRange,
      acceptRanges: res.AcceptRanges ?? "bytes",
      statusCode: range && res.ContentRange ? 206 : 200,
    };
  } catch {
    return null;
  }
}
