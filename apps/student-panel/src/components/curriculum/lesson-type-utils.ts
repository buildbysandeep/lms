import {
  ClipboardList,
  FileText,
  HelpCircle,
  Video,
  type LucideIcon,
} from "lucide-react";

export type LessonTypeKey = "VIDEO" | "READING" | "QUIZ" | "ASSIGNMENT";

export function normalizeLessonType(type: string): LessonTypeKey {
  if (type === "READING" || type === "QUIZ" || type === "ASSIGNMENT") return type;
  return "VIDEO";
}

export const LESSON_TYPE_META: Record<
  LessonTypeKey,
  { label: string; Icon: LucideIcon; accent: string; bg: string }
> = {
  VIDEO: {
    label: "Video",
    Icon: Video,
    accent: "text-primary",
    bg: "bg-primary/10",
  },
  READING: {
    label: "Reading",
    Icon: FileText,
    accent: "text-sky-700",
    bg: "bg-sky-500/10",
  },
  QUIZ: {
    label: "Quiz",
    Icon: HelpCircle,
    accent: "text-violet-700",
    bg: "bg-violet-500/10",
  },
  ASSIGNMENT: {
    label: "Assignment",
    Icon: ClipboardList,
    accent: "text-amber-800",
    bg: "bg-amber-500/15",
  },
};
