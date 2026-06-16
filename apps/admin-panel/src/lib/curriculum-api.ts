import { api } from "@/lib/api";

/**
 * Admin curriculum + media API client.
 * Targets the admin override routes (`/admin/...`) which reuse the teacher
 * curriculum service with an admin (null-ownership) context, plus the shared
 * `/media/...` upload endpoints.
 */

export type LessonType = "VIDEO" | "READING" | "QUIZ" | "ASSIGNMENT";

export type LessonPayload = {
  title?: string;
  description?: string | null;
  lessonType?: LessonType;
  durationMins?: number;
  videoUrl?: string | null;
  videoKey?: string | null;
  resourceUrl?: string | null;
  resourceKey?: string | null;
  captionsUrl?: string | null;
  captionsKey?: string | null;
  isPublished?: boolean;
  isPreview?: boolean;
  body?: unknown;
};

export type CurriculumData = {
  course: { id: string; title: string } | null;
  modules: Array<{
    id: string;
    title: string;
    order: number;
    durationMins: number;
    lessonCount: number;
    lessons: Array<{
      id: string;
      title: string;
      description: string | null;
      order: number;
      durationMins: number;
      lessonType: LessonType;
      isPublished: boolean;
      isPreview?: boolean;
      videoUrl: string | null;
      resourceUrl?: string | null;
      captionsUrl?: string | null;
      captionsKey?: string | null;
      videoStatus?: string | null;
      videoPosterUrl?: string | null;
      hasVideo?: boolean;
      body?: unknown;
    }>;
  }>;
  stats: { totalModules: number; totalLessons: number; publishedLessons: number; readiness: number };
};

export async function getCurriculum(courseId: string): Promise<CurriculumData> {
  return (await api.get<CurriculumData>(`/admin/courses/${courseId}/curriculum`)).data;
}

export async function addModule(courseId: string, title: string) {
  return (await api.post(`/admin/courses/${courseId}/modules`, { title })).data;
}

export async function updateModule(moduleId: string, data: { title?: string; order?: number }) {
  return (await api.patch(`/admin/modules/${moduleId}`, data)).data;
}

export async function deleteModule(moduleId: string) {
  return (await api.delete(`/admin/modules/${moduleId}`)).data;
}

export async function reorderModules(courseId: string, order: { id: string; order: number }[]) {
  return (await api.post(`/admin/courses/${courseId}/modules/reorder`, { order })).data;
}

export async function addLesson(moduleId: string, data: LessonPayload & { title: string }) {
  return (await api.post<{ id: string }>(`/admin/modules/${moduleId}/lessons`, data)).data;
}

export async function updateLesson(lessonId: string, data: LessonPayload & { order?: number }) {
  return (await api.patch(`/admin/lessons/${lessonId}`, data)).data;
}

export async function deleteLesson(lessonId: string) {
  return (await api.delete(`/admin/lessons/${lessonId}`)).data;
}

export async function reorderLessons(moduleId: string, order: { id: string; order: number }[]) {
  return (await api.post(`/admin/modules/${moduleId}/lessons/reorder`, { order })).data;
}

// ---- Media uploads (shared endpoints) ----

export type PresignResult = {
  assetId: string;
  key: string;
  uploadUrl: string;
  headers: Record<string, string>;
};

export type ConfirmResult = { assetId: string; key: string; status: string; url: string | null };

export async function requestUpload(input: {
  kind: "IMAGE" | "CAPTION" | "RESOURCE" | "AUDIO";
  contentType: string;
  sizeBytes: number;
  originalName?: string;
  isPublic?: boolean;
}): Promise<PresignResult> {
  return (await api.post<PresignResult>("/media/uploads", input)).data;
}

export async function confirmUpload(assetId: string): Promise<ConfirmResult> {
  return (await api.post<ConfirmResult>(`/media/uploads/${assetId}/confirm`, {})).data;
}

// ---- Video (Cloudflare Stream) ----

export type VideoUploadTicket = {
  assetId: string;
  provider: "STREAM" | "R2";
  protocol: "tus" | "put";
  uploadUrl: string;
  headers?: Record<string, string>;
};

export type VideoStatus = {
  assetId: string;
  provider: "STREAM" | "R2";
  status: "PENDING" | "UPLOADED" | "SCANNING" | "TRANSCODING" | "READY" | "INFECTED" | "FAILED";
  encodeProgress: number;
  durationSec: number | null;
  thumbnailUrl: string | null;
  hlsUrl: string | null;
  ready: boolean;
};

export async function requestVideoUpload(input: {
  sizeBytes: number;
  originalName?: string;
}): Promise<VideoUploadTicket> {
  return (await api.post<VideoUploadTicket>("/media/videos", input)).data;
}

export async function confirmVideoUpload(assetId: string): Promise<VideoStatus> {
  return (await api.post<VideoStatus>(`/media/videos/${assetId}/confirm`, {})).data;
}

export async function getVideoStatus(assetId: string): Promise<VideoStatus> {
  return (await api.get<VideoStatus>(`/media/videos/${assetId}/status`)).data;
}

/** Attach a finished video asset to a lesson (admin route). */
export async function attachLessonVideo(lessonId: string, assetId: string): Promise<unknown> {
  return (await api.post(`/admin/lessons/${lessonId}/video`, { assetId })).data;
}
