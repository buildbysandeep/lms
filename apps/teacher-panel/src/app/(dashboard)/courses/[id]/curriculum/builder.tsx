"use client";

import { useState, useTransition } from "react";
import {
  ChevronDown,
  ChevronRight,
  CirclePlay,
  ClipboardList,
  FileText,
  HelpCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  addLessonAction,
  addModuleAction,
  deleteLessonAction,
  deleteModuleAction,
  updateLessonAction,
  updateModuleAction,
} from "../../actions";

type Lesson = {
  id: string;
  title: string;
  description: string | null;
  order: number;
  durationMins: number;
  lessonType: "VIDEO" | "READING" | "QUIZ" | "ASSIGNMENT";
  isPublished: boolean;
  videoUrl: string | null;
};

type Module = {
  id: string;
  title: string;
  order: number;
  durationMins: number;
  lessonCount: number;
  lessons: Lesson[];
};

type Data = {
  course: { id: string; title: string };
  modules: Module[];
  stats: { totalModules: number; totalLessons: number; publishedLessons: number; readiness: number };
};

const LESSON_ICONS = {
  VIDEO: CirclePlay,
  READING: FileText,
  QUIZ: HelpCircle,
  ASSIGNMENT: ClipboardList,
};

export function CurriculumBuilder({ courseId, initial }: { courseId: string; initial: Data }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    initial.modules.forEach((m) => (o[m.id] = true));
    return o;
  });
  const [newModuleTitle, setNewModuleTitle] = useState("");

  function refresh() {
    router.refresh();
  }

  function addModule() {
    const title = newModuleTitle.trim();
    if (!title) return;
    start(async () => {
      try {
        await addModuleAction(courseId, title);
        setNewModuleTitle("");
        toast.success("Module added");
        refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  function renameModule(m: Module) {
    const title = prompt("Rename module", m.title);
    if (!title || title === m.title) return;
    start(async () => {
      try {
        await updateModuleAction(m.id, courseId, { title });
        refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  function removeModule(m: Module) {
    if (!confirm(`Delete module "${m.title}" and all its lessons?`)) return;
    start(async () => {
      try {
        await deleteModuleAction(m.id, courseId);
        toast.success("Module deleted");
        refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  function addLesson(m: Module) {
    const title = prompt("Lesson title");
    if (!title) return;
    const type = (prompt("Type (VIDEO, READING, QUIZ, ASSIGNMENT)", "VIDEO") ?? "VIDEO").toUpperCase();
    const lessonType = ["VIDEO", "READING", "QUIZ", "ASSIGNMENT"].includes(type)
      ? (type as Lesson["lessonType"])
      : "VIDEO";
    const durationStr = prompt("Duration in minutes", "10") ?? "10";
    const durationMins = Math.max(0, Number(durationStr) || 0);
    start(async () => {
      try {
        await addLessonAction(m.id, courseId, { title, lessonType, durationMins });
        toast.success("Lesson added");
        refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  function togglePublish(lesson: Lesson) {
    start(async () => {
      try {
        await updateLessonAction(lesson.id, courseId, { isPublished: !lesson.isPublished });
        refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  function removeLesson(lesson: Lesson) {
    if (!confirm(`Delete lesson "${lesson.title}"?`)) return;
    start(async () => {
      try {
        await deleteLessonAction(lesson.id, courseId);
        refresh();
      } catch (e) {
        toast.error((e as Error).message);
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Modules" value={initial.stats.totalModules.toString()} />
        <Stat label="Lessons" value={initial.stats.totalLessons.toString()} />
        <Stat label="Published" value={initial.stats.publishedLessons.toString()} />
        <Stat label="Readiness" value={`${initial.stats.readiness}%`} />
      </div>

      <div className="surface-card flex items-center gap-3 p-4">
        <input
          type="text"
          placeholder="New module title (e.g. Introduction to Typography)"
          value={newModuleTitle}
          onChange={(e) => setNewModuleTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addModule()}
          className="flex-1 rounded-xl border-none bg-surface-container-highest px-4 py-3 text-sm focus:ring-2 focus:ring-primary/40"
        />
        <button
          onClick={addModule}
          disabled={pending || newModuleTitle.trim().length === 0}
          className="soul-gradient flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          <Plus className="h-4 w-4" /> Add module
        </button>
      </div>

      {initial.modules.length === 0 ? (
        <div className="surface-card flex flex-col items-center justify-center p-16 text-center text-on-surface-variant">
          <p className="font-headline text-lg font-bold">No modules yet</p>
          <p className="mt-1 text-sm">Add your first module to get started building the curriculum.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {initial.modules.map((m, idx) => (
            <div key={m.id} className="surface-card overflow-hidden">
              <div className="flex items-center gap-3 border-b border-outline-variant/40 p-4">
                <button
                  onClick={() => setOpen((o) => ({ ...o, [m.id]: !o[m.id] }))}
                  className="text-on-surface-variant"
                >
                  {open[m.id] ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </button>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {idx + 1}
                </div>
                <div className="flex-1">
                  <h3 className="font-headline font-bold text-on-surface">{m.title}</h3>
                  <p className="text-xs text-on-surface-variant">
                    {m.lessonCount} lessons · {m.durationMins} min
                  </p>
                </div>
                <button
                  onClick={() => renameModule(m)}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-on-surface-variant hover:bg-surface-container"
                >
                  Rename
                </button>
                <button
                  onClick={() => addLesson(m)}
                  className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20"
                >
                  <Plus className="h-3 w-3" /> Lesson
                </button>
                <button
                  onClick={() => removeModule(m)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-error hover:bg-error-container/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {open[m.id] && (
                <ul className="divide-y divide-outline-variant/40">
                  {m.lessons.length === 0 && (
                    <li className="p-6 text-center text-sm text-on-surface-variant">
                      No lessons yet — click "Lesson" to add one.
                    </li>
                  )}
                  {m.lessons.map((l, i) => {
                    const Icon = LESSON_ICONS[l.lessonType] ?? CirclePlay;
                    return (
                      <li key={l.id} className="flex items-center gap-3 px-6 py-3">
                        <span className="text-xs font-bold text-on-surface-variant w-6">
                          {i + 1}.
                        </span>
                        <Icon className="h-4 w-4 text-primary" />
                        <div className="flex-1">
                          <p className="text-sm font-semibold">{l.title}</p>
                          <p className="text-xs text-on-surface-variant">
                            {l.lessonType.toLowerCase()} · {l.durationMins} min
                          </p>
                        </div>
                        <button
                          onClick={() => togglePublish(l)}
                          className={`chip ${
                            l.isPublished
                              ? "bg-secondary/10 text-secondary"
                              : "bg-surface-container-high text-on-surface-variant"
                          }`}
                        >
                          {l.isPublished ? "Published" : "Draft"}
                        </button>
                        <button
                          onClick={() => removeLesson(l)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-error hover:bg-error-container/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{label}</p>
      <p className="mt-1 font-headline text-2xl font-extrabold text-on-surface">{value}</p>
    </div>
  );
}
