import { getSignedDownloadUrl, getSignedPreviewUrl } from "./media.js";
import { signMediaUrl } from "./signed-media.js";

export type LessonResourceItem = {
  id: string;
  name: string;
  contentType: string | null;
  previewUrl: string | null;
  downloadUrl: string | null;
  isImage: boolean;
  isPdf: boolean;
};

function fileNameFromKey(key: string | null, url: string | null, fallback = "resource") {
  if (key) return key.split("/").pop() ?? fallback;
  if (url) {
    try {
      return new URL(url).pathname.split("/").pop() ?? fallback;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function guessContentType(name: string): string | null {
  const ext = name.includes(".") ? name.split(".").pop()?.toLowerCase() : "";
  const map: Record<string, string> = {
    pdf: "application/pdf",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
    zip: "application/zip",
    txt: "text/plain",
    md: "text/markdown",
    json: "application/json",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  };
  return ext ? map[ext] ?? null : null;
}

/** Build preview + download URLs for a lesson's downloadable resource. */
export async function resolveLessonResources(
  lesson: { id: string; resourceKey: string | null; resourceUrl: string | null },
  subjectId: string,
): Promise<LessonResourceItem[]> {
  if (!lesson.resourceKey && !lesson.resourceUrl) return [];

  const name = fileNameFromKey(lesson.resourceKey, lesson.resourceUrl);
  const contentType = guessContentType(name);
  const isImage = Boolean(contentType?.startsWith("image/"));
  const isPdf = contentType === "application/pdf";

  if (lesson.resourceKey) {
    const previewUrl = await getSignedPreviewUrl(lesson.resourceKey);
    const downloadUrl = await getSignedDownloadUrl(lesson.resourceKey, name);
    return [{ id: "resource", name, contentType, previewUrl, downloadUrl, isImage, isPdf }];
  }

  const signed = signMediaUrl(lesson.resourceUrl!, lesson.id, subjectId) ?? lesson.resourceUrl!;
  return [
    {
      id: "resource",
      name,
      contentType,
      previewUrl: signed,
      downloadUrl: signed,
      isImage,
      isPdf,
    },
  ];
}

export function parseAssignmentBody(body: unknown): {
  instructions?: string;
  allowedTypes?: string;
  dueDate?: string;
} | null {
  if (!body || typeof body !== "object") return null;
  const o = body as Record<string, unknown>;
  return {
    instructions: typeof o.instructions === "string" ? o.instructions : undefined,
    allowedTypes: typeof o.allowedTypes === "string" ? o.allowedTypes : undefined,
    dueDate: typeof o.dueDate === "string" ? o.dueDate : undefined,
  };
}

export function isExtensionAllowed(fileName: string, allowedTypes?: string | null): boolean {
  if (!allowedTypes?.trim()) return true;
  const ext = fileName.includes(".") ? `.${fileName.split(".").pop()!.toLowerCase()}` : "";
  const allowed = allowedTypes
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
    .map((s) => (s.startsWith(".") ? s : `.${s}`));
  return allowed.length === 0 || allowed.includes(ext);
}

export function allowedTypesToAccept(allowedTypes?: string | null): string {
  if (!allowedTypes?.trim()) {
    return ".pdf,.zip,.doc,.docx,.ppt,.pptx,.txt,.md,.json,.png,.jpg,.jpeg,.webp";
  }
  return allowedTypes
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => (s.startsWith(".") ? s : `.${s}`))
    .join(",");
}

export async function resolveSubmissionUrls(
  _lessonId: string,
  _subjectId: string,
  file: { key: string; fileName: string },
): Promise<{ previewUrl: string; downloadUrl: string }> {
  return {
    previewUrl: await getSignedPreviewUrl(file.key),
    downloadUrl: await getSignedDownloadUrl(file.key, file.fileName),
  };
}
