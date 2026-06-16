import { prisma } from "../../../lib/prisma.js";
import { badRequest } from "../../../lib/errors.js";
import {
  syncVideoStatus,
  publicUrl,
  getSignedDownloadUrl,
  getSignedPreviewUrl,
} from "../../../lib/media.js";
import { resolveLessonVideoPlayback } from "../../../lib/lesson-video-playback.js";
import { resolveSubmissionUrls } from "../../../lib/lesson-resources.js";
import {
  assertCourseOwnership,
  assertLessonOwnership,
  assertModuleOwnership,
} from "../shared/course-access.service.js";

function isImageResourceKey(key: string) {
  return /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(key);
}

async function resolveResourcePreviewUrl(lesson: {
  resourceUrl: string | null;
  resourceKey: string | null;
}) {
  if (lesson.resourceUrl) return lesson.resourceUrl;
  if (lesson.resourceKey && isImageResourceKey(lesson.resourceKey)) {
    try {
      return await getSignedDownloadUrl(lesson.resourceKey);
    } catch {
      return null;
    }
  }
  return null;
}

/** Resolve a teacher-previewable playback URL + poster for a lesson video. */
export async function getLessonVideoPreview(lessonId: string, teacherProfileId: string | null) {
  await assertLessonOwnership(lessonId, teacherProfileId);
  const full = await prisma.courseLesson.findUnique({ where: { id: lessonId } });
  if (!full) throw badRequest("Lesson not found");

  const playback = await resolveLessonVideoPlayback(
    {
      id: full.id,
      videoAssetId: full.videoAssetId,
      videoStreamUid: full.videoStreamUid,
      videoHlsUrl: full.videoHlsUrl,
      videoStatus: full.videoStatus,
      videoKey: full.videoKey,
      videoUrl: full.videoUrl,
      videoPosterUrl: full.videoPosterUrl,
    },
    teacherProfileId!,
  );

  return {
    playbackUrl: playback.hlsUrl ?? playback.videoUrl,
    posterUrl: playback.posterUrl,
    status: playback.status,
  };
}

/** List student submissions for an assignment lesson (lesson-wise view for teachers). */
export async function listLessonSubmissions(lessonId: string, teacherProfileId: string | null) {
  const lesson = await assertLessonOwnership(lessonId, teacherProfileId);
  if (lesson.lessonType !== "ASSIGNMENT") {
    return { lessonId, lessonTitle: lesson.title, submissions: [] as const };
  }

  const rows = await prisma.lessonSubmission.findMany({
    where: { lessonId },
    orderBy: { submittedAt: "desc" },
    include: {
      student: { include: { user: { select: { name: true, email: true } } } },
      asset: true,
    },
  });

  const submissions = await Promise.all(
    rows.map(async (row) => {
      const urls = await resolveSubmissionUrls(lessonId, teacherProfileId!, {
        key: row.asset.key,
        fileName: row.fileName,
      });
      return {
        id: row.id,
        studentId: row.studentId,
        studentName: row.student.user.name,
        studentEmail: row.student.user.email,
        fileName: row.fileName,
        contentType: row.contentType,
        sizeBytes: row.sizeBytes,
        submittedAt: row.submittedAt.toISOString(),
        ...urls,
      };
    }),
  );

  return { lessonId, lessonTitle: lesson.title, submissions };
}

/** Signed preview + download URLs for a lesson's downloadable resource (teacher). */
export async function getLessonResourcePreview(lessonId: string, teacherProfileId: string | null) {
  const lesson = await assertLessonOwnership(lessonId, teacherProfileId);
  if (!lesson.resourceKey && !lesson.resourceUrl) {
    return { name: null, previewUrl: null, downloadUrl: null };
  }
  const name =
    lesson.resourceKey?.split("/").pop() ??
    lesson.resourceUrl?.split("/").pop() ??
    "resource";
  if (lesson.resourceKey) {
    return {
      name,
      previewUrl: await getSignedPreviewUrl(lesson.resourceKey),
      downloadUrl: await getSignedDownloadUrl(lesson.resourceKey, name),
    };
  }
  return {
    name,
    previewUrl: lesson.resourceUrl,
    downloadUrl: lesson.resourceUrl,
  };
}

export async function getCurriculum(courseId: string, teacherProfileId: string | null) {
  await assertCourseOwnership(courseId, teacherProfileId);

  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      title: true,
      subtitle: true,
      tagLine: true,
      status: true,
      editorStep: true,
    },
  });

  const modules = await prisma.courseModule.findMany({
    where: { courseId },
    orderBy: { order: "asc" },
    include: {
      lessons: { orderBy: { order: "asc" } },
    },
  });

  const totalLessons = modules.reduce((acc, m) => acc + m.lessons.length, 0);
  const publishedLessons = modules.reduce(
    (acc, m) => acc + m.lessons.filter((l) => l.isPublished).length,
    0,
  );
  const readiness = totalLessons === 0 ? 0 : Math.round((publishedLessons / totalLessons) * 100);

  return {
    course,
    modules: await Promise.all(
      modules.map(async (m) => ({
        id: m.id,
        title: m.title,
        order: m.order,
        durationMins: m.durationMins,
        lessonCount: m.lessons.length,
        lessons: await Promise.all(
          m.lessons.map(async (l) => ({
            id: l.id,
            title: l.title,
            description: l.description,
            order: l.order,
            durationMins: l.durationMins,
            lessonType: l.lessonType,
            isPublished: l.isPublished,
            isPreview: l.isPreview,
            videoUrl: l.videoUrl,
            resourceUrl: (await resolveResourcePreviewUrl(l)) ?? l.resourceUrl,
            resourceKey: l.resourceKey,
            captionsUrl: l.captionsUrl,
            captionsKey: l.captionsKey,
            // Cloudflare Stream video state (drives the processing indicator).
            videoAssetId: l.videoAssetId,
            videoStatus: l.videoStatus,
            videoHlsUrl: l.videoHlsUrl,
            videoPosterUrl: l.videoPosterUrl,
            videoDurationSec: l.videoDurationSec,
            hasVideo: Boolean(l.videoAssetId || l.videoKey || l.videoUrl),
            body: l.body,
          })),
        ),
      })),
    ),
    stats: {
      totalModules: modules.length,
      totalLessons,
      publishedLessons,
      readiness,
    },
  };
}

async function recountCourse(courseId: string) {
  const modules = await prisma.courseModule.findMany({
    where: { courseId },
    include: { lessons: { select: { durationMins: true } } },
  });
  const totalModules = modules.length;
  const totalMinutes = modules.reduce(
    (acc, m) =>
      acc + m.lessons.reduce((m2, l) => m2 + l.durationMins, 0),
    0,
  );
  await prisma.course.update({
    where: { id: courseId },
    data: {
      totalModules,
      totalHours: +(totalMinutes / 60).toFixed(2),
      lastContentEditAt: new Date(),
    },
  });
}

async function recountModule(moduleId: string) {
  const lessons = await prisma.courseLesson.findMany({
    where: { moduleId },
    select: { durationMins: true },
  });
  const durationMins = lessons.reduce((a, l) => a + l.durationMins, 0);
  await prisma.courseModule.update({ where: { id: moduleId }, data: { durationMins } });
}

export async function addModule(
  courseId: string,
  teacherProfileId: string | null,
  data: { title: string },
) {
  await assertCourseOwnership(courseId, teacherProfileId);
  const count = await prisma.courseModule.count({ where: { courseId } });
  const mod = await prisma.courseModule.create({
    data: { courseId, title: data.title, order: count },
  });
  await recountCourse(courseId);
  return mod;
}

export async function updateModule(
  moduleId: string,
  teacherProfileId: string | null,
  data: { title?: string; order?: number },
) {
  const mod = await assertModuleOwnership(moduleId, teacherProfileId);
  const updated = await prisma.courseModule.update({
    where: { id: moduleId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.order !== undefined && { order: data.order }),
    },
  });
  await recountCourse(mod.course.id);
  return updated;
}

export async function deleteModule(moduleId: string, teacherProfileId: string | null) {
  const mod = await assertModuleOwnership(moduleId, teacherProfileId);
  await prisma.courseModule.delete({ where: { id: moduleId } });
  await recountCourse(mod.course.id);
  return { ok: true };
}

export async function reorderModules(
  courseId: string,
  teacherProfileId: string | null,
  order: { id: string; order: number }[],
) {
  await assertCourseOwnership(courseId, teacherProfileId);
  await prisma.$transaction(
    order.map((o) =>
      prisma.courseModule.update({ where: { id: o.id }, data: { order: o.order } }),
    ),
  );
  return { ok: true };
}

export interface LessonInput {
  title: string;
  description?: string | null;
  lessonType?: "VIDEO" | "READING" | "QUIZ" | "ASSIGNMENT";
  durationMins?: number;
  videoUrl?: string | null;
  videoKey?: string | null;
  /** Cloudflare Stream media asset id — links a transcoded video to the lesson. */
  videoAssetId?: string | null;
  resourceUrl?: string | null;
  resourceKey?: string | null;
  captionsUrl?: string | null;
  captionsKey?: string | null;
  isPublished?: boolean;
  isPreview?: boolean;
  body?: unknown;
}

export async function addLesson(
  moduleId: string,
  teacherProfileId: string | null,
  data: LessonInput,
) {
  const mod = await assertModuleOwnership(moduleId, teacherProfileId);
  const count = await prisma.courseLesson.count({ where: { moduleId } });
  const lesson = await prisma.courseLesson.create({
    data: {
      moduleId,
      title: data.title,
      description: data.description,
      lessonType: data.lessonType ?? "VIDEO",
      contentType: (data.lessonType ?? "VIDEO").toLowerCase(),
      durationMins: data.durationMins ?? 0,
      videoUrl: data.videoUrl ?? null,
      videoKey: data.videoKey ?? null,
      resourceUrl: data.resourceUrl ?? null,
      resourceKey: data.resourceKey ?? null,
      captionsUrl: data.captionsUrl ?? null,
      captionsKey: data.captionsKey ?? null,
      isPublished: data.isPublished ?? false,
      isPreview: data.isPreview ?? false,
      publishedAt: data.isPublished ? new Date() : null,
      body: (data.body ?? null) as never,
      order: count,
    },
  });
  await recountModule(moduleId);
  await recountCourse(mod.course.id);
  return lesson;
}

export async function updateLesson(
  lessonId: string,
  teacherProfileId: string | null,
  data: Partial<LessonInput> & { order?: number },
) {
  const lesson = await assertLessonOwnership(lessonId, teacherProfileId);
  const updated = await prisma.courseLesson.update({
    where: { id: lessonId },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.lessonType !== undefined && {
        lessonType: data.lessonType,
        contentType: data.lessonType.toLowerCase(),
      }),
      ...(data.durationMins !== undefined && { durationMins: data.durationMins }),
      ...(data.videoUrl !== undefined && { videoUrl: data.videoUrl }),
      ...(data.videoKey !== undefined && { videoKey: data.videoKey }),
      ...(data.resourceUrl !== undefined && { resourceUrl: data.resourceUrl }),
      ...(data.resourceKey !== undefined && { resourceKey: data.resourceKey }),
      ...(data.captionsUrl !== undefined && { captionsUrl: data.captionsUrl }),
      ...(data.captionsKey !== undefined && { captionsKey: data.captionsKey }),
      ...(data.isPreview !== undefined && { isPreview: data.isPreview }),
      ...(data.order !== undefined && { order: data.order }),
      ...(data.body !== undefined && { body: data.body as never }),
      ...(data.isPublished !== undefined && {
        isPublished: data.isPublished,
        publishedAt: data.isPublished ? new Date() : null,
      }),
    },
  });
  await recountModule(lesson.module.id);
  await recountCourse(lesson.module.course.id);
  return updated;
}

export async function deleteLesson(lessonId: string, teacherProfileId: string | null) {
  const lesson = await assertLessonOwnership(lessonId, teacherProfileId);
  await prisma.courseLesson.delete({ where: { id: lessonId } });
  await recountModule(lesson.module.id);
  await recountCourse(lesson.module.course.id);
  return { ok: true };
}

export async function reorderLessons(
  moduleId: string,
  teacherProfileId: string | null,
  order: { id: string; order: number }[],
) {
  await assertModuleOwnership(moduleId, teacherProfileId);
  await prisma.$transaction(
    order.map((o) =>
      prisma.courseLesson.update({ where: { id: o.id }, data: { order: o.order } }),
    ),
  );
  return { ok: true };
}

/**
 * Attach a transcoded Cloudflare Stream video (MediaAsset) to a lesson. Pulls
 * the latest transcode status/poster/duration onto the lesson so the player can
 * render HLS and the builder can show a processing indicator. The previous
 * video asset (if any) is detached + deleted to avoid orphaned Stream videos.
 */
export async function attachLessonVideo(
  lessonId: string,
  teacherProfileId: string | null,
  assetId: string,
) {
  const lesson = await assertLessonOwnership(lessonId, teacherProfileId);

  const asset = await prisma.mediaAsset.findUnique({ where: { id: assetId } });
  if (!asset || asset.kind !== "VIDEO") throw badRequest("Video asset not found");

  // Refresh status from Cloudflare (no-op for R2-backed fallback videos).
  if (asset.provider === "STREAM") {
    await syncVideoStatus(assetId).catch(() => {});
  }
  const fresh = await prisma.mediaAsset.findUnique({ where: { id: assetId } });
  if (!fresh) throw badRequest("Video asset not found");

  const durationMins = fresh.durationSec ? Math.max(1, Math.round(fresh.durationSec / 60)) : undefined;

  // Public R2 videos are served directly from the CDN (no transcoding/proxy);
  // store the resolvable URL in videoUrl. Private R2 videos keep the key so the
  // signed playback proxy gates them. Stream videos use streamUid/HLS.
  const isPublicR2 = fresh.provider === "R2" && fresh.isPublic;
  const directUrl = isPublicR2 ? publicUrl(fresh.key) : null;

  const updated = await prisma.courseLesson.update({
    where: { id: lessonId },
    data: {
      videoAssetId: fresh.id,
      videoStreamUid: fresh.streamUid,
      videoHlsUrl: fresh.playbackHlsUrl,
      videoPosterUrl: fresh.thumbnailUrl,
      videoStatus: fresh.status,
      videoDurationSec: fresh.durationSec,
      // Public R2 → direct CDN URL; private R2 → key (proxy); else clear.
      videoUrl: directUrl,
      videoKey: fresh.provider === "R2" && !fresh.isPublic ? fresh.key : null,
      ...(durationMins ? { durationMins } : {}),
    },
  });

  await recountModule(lesson.module.id);
  await recountCourse(lesson.module.course.id);
  return updated;
}

/** Refresh a lesson's persisted video status from its linked asset (polling). */
export async function refreshLessonVideo(lessonId: string, teacherProfileId: string | null) {
  const lesson = await assertLessonOwnership(lessonId, teacherProfileId);
  const full = await prisma.courseLesson.findUnique({ where: { id: lessonId } });
  if (!full?.videoAssetId) return { status: full?.videoStatus ?? null, progress: 0 };

  await syncVideoStatus(full.videoAssetId).catch(() => {});
  const asset = await prisma.mediaAsset.findUnique({ where: { id: full.videoAssetId } });
  if (!asset) return { status: full.videoStatus ?? null, progress: 0 };

  await prisma.courseLesson.update({
    where: { id: lessonId },
    data: {
      videoStatus: asset.status,
      videoHlsUrl: asset.playbackHlsUrl,
      videoPosterUrl: asset.thumbnailUrl,
      videoDurationSec: asset.durationSec,
    },
  });
  void lesson;
  return {
    status: asset.status,
    progress: asset.encodeProgress,
    posterUrl: asset.thumbnailUrl,
    hlsUrl: asset.playbackHlsUrl,
    durationSec: asset.durationSec,
  };
}
