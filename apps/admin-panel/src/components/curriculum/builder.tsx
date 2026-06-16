import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CirclePlay,
  ClipboardList,
  FileText,
  GripVertical,
  HelpCircle,
  Loader2,
  Pencil,
  Plus,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Skeleton } from "@lms/ui";
import {
  getCurriculum,
  addModule as apiAddModule,
  updateModule as apiUpdateModule,
  deleteModule as apiDeleteModule,
  reorderModules as apiReorderModules,
  addLesson as apiAddLesson,
  deleteLesson as apiDeleteLesson,
  reorderLessons as apiReorderLessons,
  type CurriculumData,
  type LessonType,
} from "@/lib/curriculum-api";
import { LessonEditor, type EditorLesson } from "./lesson-editor";
import { ConfirmDialog } from "@/components/shell/confirm-dialog";

type Module = CurriculumData["modules"][number];
type Lesson = Module["lessons"][number];

const LESSON_ICONS: Record<LessonType, typeof CirclePlay> = {
  VIDEO: CirclePlay,
  READING: FileText,
  QUIZ: HelpCircle,
  ASSIGNMENT: ClipboardList,
};

type ConfirmState =
  | { kind: "module"; id: string; title: string }
  | { kind: "lesson"; id: string; title: string }
  | null;

export function CurriculumBuilder({ courseId }: { courseId: string }) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<CurriculumData>({
    queryKey: ["admin-curriculum", courseId],
    queryFn: () => getCurriculum(courseId),
  });

  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [addingModule, setAddingModule] = useState(false);
  const [editing, setEditing] = useState<EditorLesson | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [dragModule, setDragModule] = useState<string | null>(null);
  const [dragLesson, setDragLesson] = useState<{ moduleId: string; id: string } | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-curriculum", courseId] });

  async function addModule() {
    const title = newModuleTitle.trim();
    if (!title) return;
    setAddingModule(true);
    try {
      await apiAddModule(courseId, title);
      setNewModuleTitle("");
      toast.success("Section added");
      refresh();
    } catch (e) {
      toast.error(asMsg(e));
    } finally {
      setAddingModule(false);
    }
  }

  async function renameModule(m: Module, title: string) {
    try {
      await apiUpdateModule(m.id, { title });
      refresh();
    } catch (e) {
      toast.error(asMsg(e));
    }
  }

  async function addLesson(m: Module, title: string, lessonType: LessonType) {
    try {
      const created = await apiAddLesson(m.id, { title, lessonType });
      toast.success("Lesson added");
      refresh();
      setEditing({
        id: created.id,
        title,
        description: null,
        durationMins: 0,
        lessonType,
        isPublished: false,
        isPreview: false,
        videoUrl: null,
        body: null,
      });
    } catch (e) {
      toast.error(asMsg(e));
    }
  }

  async function runConfirm() {
    if (!confirm) return;
    setConfirmBusy(true);
    try {
      if (confirm.kind === "module") await apiDeleteModule(confirm.id);
      else await apiDeleteLesson(confirm.id);
      toast.success(`${confirm.kind === "module" ? "Section" : "Lesson"} deleted`);
      setConfirm(null);
      refresh();
    } catch (e) {
      toast.error(asMsg(e));
    } finally {
      setConfirmBusy(false);
    }
  }

  async function onModuleDrop(targetId: string) {
    if (!data || !dragModule || dragModule === targetId) return setDragModule(null);
    const ids = data.modules.map((m) => m.id);
    const from = ids.indexOf(dragModule);
    const to = ids.indexOf(targetId);
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    setDragModule(null);
    try {
      await apiReorderModules(courseId, ids.map((id, i) => ({ id, order: i })));
      refresh();
    } catch (e) {
      toast.error(asMsg(e));
    }
  }

  async function onLessonDrop(m: Module, targetId: string) {
    if (!dragLesson || dragLesson.moduleId !== m.id || dragLesson.id === targetId) {
      return setDragLesson(null);
    }
    const ids = m.lessons.map((l) => l.id);
    const from = ids.indexOf(dragLesson.id);
    const to = ids.indexOf(targetId);
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    setDragLesson(null);
    try {
      await apiReorderLessons(m.id, ids.map((id, i) => ({ id, order: i })));
      refresh();
    } catch (e) {
      toast.error(asMsg(e));
    }
  }

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Sections" value={String(data.stats.totalModules)} />
        <Stat label="Lessons" value={String(data.stats.totalLessons)} />
        <Stat label="Published" value={String(data.stats.publishedLessons)} />
        <Stat label="Readiness" value={`${data.stats.readiness}%`} />
      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-4">
        <input
          type="text"
          placeholder="New section title (e.g. Introduction)"
          value={newModuleTitle}
          onChange={(e) => setNewModuleTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addModule()}
          className="flex-1 rounded-xl border-none bg-surface-container-highest px-4 py-3 text-sm focus:ring-2 focus:ring-primary/40"
        />
        <button
          onClick={addModule}
          disabled={addingModule || newModuleTitle.trim().length === 0}
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-on-primary disabled:opacity-60"
        >
          {addingModule ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add section
        </button>
      </div>

      {data.modules.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-outline-variant/60 p-16 text-center text-on-surface-variant">
          <p className="font-headline text-lg font-bold">No sections yet</p>
          <p className="mt-1 text-sm">Add your first section to start building the curriculum.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {data.modules.map((m, idx) => (
            <ModuleCard
              key={m.id}
              module={m}
              index={idx}
              open={open[m.id] ?? true}
              onToggleOpen={() => setOpen((o) => ({ ...o, [m.id]: !(o[m.id] ?? true) }))}
              onRename={(title) => renameModule(m, title)}
              onDelete={() => setConfirm({ kind: "module", id: m.id, title: m.title })}
              onAddLesson={(title, type) => addLesson(m, title, type)}
              onEditLesson={(l) =>
                setEditing({
                  id: l.id,
                  title: l.title,
                  description: l.description,
                  durationMins: l.durationMins,
                  lessonType: l.lessonType,
                  isPublished: l.isPublished,
                  isPreview: l.isPreview,
                  videoUrl: l.videoUrl,
                  videoStatus: l.videoStatus,
                  videoPosterUrl: l.videoPosterUrl,
                  resourceUrl: l.resourceUrl,
                  captionsUrl: l.captionsUrl,
                  captionsKey: l.captionsKey,
                  body: l.body,
                })
              }
              onDeleteLesson={(l) => setConfirm({ kind: "lesson", id: l.id, title: l.title })}
              isDragging={dragModule === m.id}
              onDragStartModule={() => setDragModule(m.id)}
              onDragEndModule={() => setDragModule(null)}
              onDropModule={() => onModuleDrop(m.id)}
              dragLessonId={dragLesson?.moduleId === m.id ? dragLesson.id : null}
              onDragStartLesson={(id) => setDragLesson({ moduleId: m.id, id })}
              onDragEndLesson={() => setDragLesson(null)}
              onDropLesson={(id) => onLessonDrop(m, id)}
            />
          ))}
        </div>
      )}

      {editing && (
        <LessonEditor
          lesson={editing}
          onClose={() => {
            setEditing(null);
            refresh();
          }}
          onSaved={refresh}
        />
      )}

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === "module" ? "Delete section?" : "Delete lesson?"}
        message={
          confirm?.kind === "module"
            ? `"${confirm?.title}" and all its lessons will be permanently removed.`
            : `"${confirm?.title}" will be permanently removed.`
        }
        confirmLabel="Delete"
        destructive
        busy={confirmBusy}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}

function ModuleCard({
  module: m,
  index,
  open,
  onToggleOpen,
  onRename,
  onDelete,
  onAddLesson,
  onEditLesson,
  onDeleteLesson,
  isDragging,
  onDragStartModule,
  onDragEndModule,
  onDropModule,
  dragLessonId,
  onDragStartLesson,
  onDragEndLesson,
  onDropLesson,
}: {
  module: Module;
  index: number;
  open: boolean;
  onToggleOpen: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
  onAddLesson: (title: string, type: LessonType) => void;
  onEditLesson: (l: Lesson) => void;
  onDeleteLesson: (l: Lesson) => void;
  isDragging: boolean;
  onDragStartModule: () => void;
  onDragEndModule: () => void;
  onDropModule: () => void;
  dragLessonId: string | null;
  onDragStartLesson: (id: string) => void;
  onDragEndLesson: () => void;
  onDropLesson: (id: string) => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [title, setTitle] = useState(m.title);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<LessonType>("VIDEO");

  function submitAdd() {
    const t = newTitle.trim();
    if (!t) return;
    onAddLesson(t, newType);
    setNewTitle("");
    setAdding(false);
  }

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-outline-variant/40 bg-surface-container-lowest transition ${
        isDragging ? "opacity-50 ring-2 ring-primary" : ""
      }`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDropModule}
    >
      <div className="flex items-center gap-3 border-b border-outline-variant/40 p-4">
        <button
          type="button"
          draggable
          onDragStart={onDragStartModule}
          onDragEnd={onDragEndModule}
          className="cursor-grab text-on-surface-variant active:cursor-grabbing"
          aria-label="Drag to reorder section"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <button onClick={onToggleOpen} className="text-on-surface-variant" aria-label="Toggle section">
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
          {index + 1}
        </div>
        <div className="flex-1">
          {renaming ? (
            <input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => {
                setRenaming(false);
                if (title.trim() && title !== m.title) onRename(title.trim());
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                if (e.key === "Escape") {
                  setTitle(m.title);
                  setRenaming(false);
                }
              }}
              className="w-full rounded-lg bg-surface-container-highest px-2 py-1 text-sm font-bold focus:ring-2 focus:ring-primary/40"
            />
          ) : (
            <button onClick={() => setRenaming(true)} className="text-left">
              <h3 className="font-headline font-bold text-on-surface hover:text-primary">{m.title}</h3>
            </button>
          )}
          <p className="text-xs text-on-surface-variant">
            {m.lessonCount} lessons · {m.durationMins} min
          </p>
        </div>
        <button
          onClick={() => setAdding((v) => !v)}
          className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20"
        >
          <Plus className="h-3 w-3" /> Lesson
        </button>
        <button
          onClick={onDelete}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-error hover:bg-error-container/40"
          aria-label="Delete section"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {open && (
        <>
          <ul className="divide-y divide-outline-variant/40">
            {m.lessons.length === 0 && !adding && (
              <li className="p-6 text-center text-sm text-on-surface-variant">
                No lessons yet — click “Lesson” to add one.
              </li>
            )}
            {m.lessons.map((l, i) => (
              <LessonRow
                key={l.id}
                lesson={l}
                index={i}
                dragging={dragLessonId === l.id}
                onEdit={() => onEditLesson(l)}
                onDelete={() => onDeleteLesson(l)}
                onDragStart={() => onDragStartLesson(l.id)}
                onDragEnd={onDragEndLesson}
                onDrop={() => onDropLesson(l.id)}
              />
            ))}
          </ul>

          {adding && (
            <div className="flex flex-wrap items-center gap-2 border-t border-outline-variant/40 bg-surface-container/40 p-4">
              <input
                autoFocus
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitAdd()}
                placeholder="Lesson title"
                className="flex-1 rounded-lg bg-surface-container-highest px-3 py-2 text-sm focus:ring-2 focus:ring-primary/40"
              />
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as LessonType)}
                className="rounded-lg bg-surface-container-highest px-3 py-2 text-sm focus:ring-2 focus:ring-primary/40"
              >
                <option value="VIDEO">Video</option>
                <option value="READING">Reading</option>
                <option value="QUIZ">Quiz</option>
                <option value="ASSIGNMENT">Assignment</option>
              </select>
              <button
                onClick={submitAdd}
                disabled={!newTitle.trim()}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-on-primary disabled:opacity-60"
              >
                Add &amp; edit
              </button>
              <button
                onClick={() => {
                  setAdding(false);
                  setNewTitle("");
                }}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-on-surface-variant hover:bg-surface-container"
              >
                Cancel
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function LessonRow({
  lesson: l,
  index,
  dragging,
  onEdit,
  onDelete,
  onDragStart,
  onDragEnd,
  onDrop,
}: {
  lesson: Lesson;
  index: number;
  dragging: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDrop: () => void;
}) {
  const Icon = LESSON_ICONS[l.lessonType] ?? CirclePlay;
  return (
    <li
      className={`flex items-center gap-3 px-4 py-3 ${dragging ? "opacity-50" : ""}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
    >
      <button
        type="button"
        draggable
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        className="cursor-grab text-on-surface-variant active:cursor-grabbing"
        aria-label="Drag to reorder lesson"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <span className="w-5 text-xs font-bold text-on-surface-variant">{index + 1}.</span>
      <Icon className="h-4 w-4 text-primary" />
      <button onClick={onEdit} className="flex-1 text-left">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold hover:text-primary">{l.title}</p>
          {l.isPreview && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
              <Star className="h-2.5 w-2.5" /> Preview
            </span>
          )}
          {l.lessonType === "VIDEO" && <VideoStatusBadge status={l.videoStatus} />}
        </div>
        <p className="text-xs text-on-surface-variant">
          {l.lessonType.toLowerCase()} · {l.durationMins} min
        </p>
      </button>
      <span
        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
          l.isPublished ? "bg-secondary/10 text-secondary" : "bg-surface-container-high text-on-surface-variant"
        }`}
      >
        {l.isPublished ? "Published" : "Draft"}
      </span>
      <button
        onClick={onEdit}
        className="flex items-center gap-1 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/20"
      >
        <Pencil className="h-3 w-3" /> Edit
      </button>
      <button
        onClick={onDelete}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-error hover:bg-error-container/40"
        aria-label="Delete lesson"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </li>
  );
}

function VideoStatusBadge({ status }: { status?: string | null }) {
  if (!status) return null;
  if (status === "READY")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
        <CheckCircle2 className="h-2.5 w-2.5" /> Video ready
      </span>
    );
  if (status === "FAILED" || status === "INFECTED")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-error/10 px-2 py-0.5 text-[10px] font-bold text-error">
        <XCircle className="h-2.5 w-2.5" /> {status === "INFECTED" ? "Scan failed" : "Encode failed"}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700">
      <Loader2 className="h-2.5 w-2.5 animate-spin" /> Processing…
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant">{label}</p>
      <p className="mt-1 font-headline text-2xl font-extrabold text-on-surface">{value}</p>
    </div>
  );
}

function asMsg(e: unknown): string {
  if (e && typeof e === "object" && "response" in e) {
    const r = (e as { response?: { data?: { message?: string } } }).response;
    if (r?.data?.message) return r.data.message;
  }
  return e instanceof Error ? e.message : "Something went wrong";
}
