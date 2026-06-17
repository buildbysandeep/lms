import type { Prisma } from "@prisma/client";

/** Instructors whose published courses may appear in catalog, search, and marketing. */
export const publiclyListedInstructorWhere: Prisma.TeacherProfileWhereInput = {
  publicDisabled: false,
};

/** Instructors with a browsable public profile page and profile links. */
export const publicProfileInstructorWhere: Prisma.TeacherProfileWhereInput = {
  publicDisabled: false,
  profilePublic: true,
};

export const publishedCourseFromListedInstructorWhere: Prisma.CourseWhereInput = {
  status: "PUBLISHED",
  instructor: publiclyListedInstructorWhere,
};
