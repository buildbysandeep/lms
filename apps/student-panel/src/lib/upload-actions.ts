"use server";

import { apiPost } from "@/lib/api";

export type UploadKind = "IMAGE" | "RESOURCE" | "SUBMISSION";

export type PresignResult = {
  assetId: string;
  key: string;
  uploadUrl: string;
  expiresIn: number;
  method: "PUT";
  headers: Record<string, string>;
};

export type ConfirmResult = {
  assetId: string;
  key: string;
  status: string;
  url: string | null;
};

/** Request a presigned R2 upload URL (httpOnly auth cookie read server-side). */
export async function requestUploadAction(input: {
  kind: UploadKind;
  contentType: string;
  sizeBytes: number;
  originalName?: string;
  isPublic?: boolean;
}): Promise<PresignResult> {
  return apiPost<PresignResult>("/api/media/uploads", input);
}

/** Confirm the upload so the API can verify + scan + mark it READY. */
export async function confirmUploadAction(assetId: string): Promise<ConfirmResult> {
  return apiPost<ConfirmResult>(`/api/media/uploads/${assetId}/confirm`, {});
}
