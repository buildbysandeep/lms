import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Megaphone,
  Save,
  Search,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { extractMessage } from "@/lib/api";
import { PageHeader } from "@/components/shell/page-header";
import { ErrorScreen } from "@/components/shell/state-screens";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@lms/ui";
import { toast } from "sonner";
import { formatCurrency } from "@/lib/utils";

type HeroCourse = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  thumbnailUrl: string | null;
  priceCents: number;
  avgRating: number;
  totalStudents: number;
  instructor: { name: string; avatarUrl: string | null };
};

type InstructorPick = {
  id: string;
  sortOrder: number;
  slug: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  headline: string | null;
  rating: number;
  courseCount: number;
};

type ReviewPick = {
  id: string;
  sortOrder: number;
  rating: number;
  comment: string | null;
  courseTitle: string;
  studentName: string;
  studentAvatar: string | null;
};

type MarketingHomepage = {
  heroCourse: HeroCourse | null;
  heroCourseId: string | null;
  instructors: InstructorPick[];
  reviews: ReviewPick[];
};

type CourseSearchItem = { id: string; title: string; slug: string; status: string };
type TeacherSearchItem = { id: string; name: string; email: string; avatarUrl: string | null };
type ReviewSearchItem = {
  id: string;
  rating: number;
  comment: string | null;
  courseTitle: string;
  studentName: string;
  studentAvatar: string | null;
};

export function MarketingPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery<MarketingHomepage>({
    queryKey: ["marketing-homepage"],
    queryFn: async () => (await api.get<MarketingHomepage>("/admin/marketing/homepage")).data,
  });

  const [heroCourseId, setHeroCourseId] = useState<string | null>(null);
  const [instructorIds, setInstructorIds] = useState<string[]>([]);
  const [instructorPreviews, setInstructorPreviews] = useState<InstructorPick[]>([]);
  const [reviewIds, setReviewIds] = useState<string[]>([]);
  const [reviewPreviews, setReviewPreviews] = useState<ReviewPick[]>([]);
  const [heroPreview, setHeroPreview] = useState<HeroCourse | null>(null);

  const [courseSearch, setCourseSearch] = useState("");
  const [teacherSearch, setTeacherSearch] = useState("");
  const [reviewSearch, setReviewSearch] = useState("");
  const [courseResults, setCourseResults] = useState<CourseSearchItem[]>([]);
  const [teacherResults, setTeacherResults] = useState<TeacherSearchItem[]>([]);
  const [reviewResults, setReviewResults] = useState<ReviewSearchItem[]>([]);

  useEffect(() => {
    if (!data) return;
    setHeroCourseId(data.heroCourseId);
    setHeroPreview(data.heroCourse);
    setInstructorIds(data.instructors.map((i) => i.id));
    setInstructorPreviews(data.instructors);
    setReviewIds(data.reviews.map((r) => r.id));
    setReviewPreviews(data.reviews);
  }, [data]);

  useEffect(() => {
    if (courseSearch.trim().length < 2) {
      setCourseResults([]);
      return;
    }
    const t = setTimeout(() => {
      void api
        .get<{ items: CourseSearchItem[] }>("/admin/courses", {
          params: { search: courseSearch.trim(), status: "PUBLISHED", pageSize: 8 },
        })
        .then(({ data: res }) => setCourseResults(res.items))
        .catch(() => setCourseResults([]));
    }, 280);
    return () => clearTimeout(t);
  }, [courseSearch]);

  useEffect(() => {
    if (teacherSearch.trim().length < 2) {
      setTeacherResults([]);
      return;
    }
    const t = setTimeout(() => {
      void api
        .get<{ items: Array<{ id: string; name: string; email: string; avatarUrl: string | null }> }>(
          "/admin/teachers",
          { params: { search: teacherSearch.trim(), verification: "VERIFIED", pageSize: 8 } },
        )
        .then(({ data: res }) => setTeacherResults(res.items))
        .catch(() => setTeacherResults([]));
    }, 280);
    return () => clearTimeout(t);
  }, [teacherSearch]);

  useEffect(() => {
    if (reviewSearch.trim().length < 2) {
      setReviewResults([]);
      return;
    }
    const t = setTimeout(() => {
      void api
        .get<{ items: ReviewSearchItem[] }>("/admin/reviews", {
          params: { search: reviewSearch.trim(), status: "APPROVED", pageSize: 8 },
        })
        .then(({ data: res }) => setReviewResults(res.items))
        .catch(() => setReviewResults([]));
    }, 280);
    return () => clearTimeout(t);
  }, [reviewSearch]);

  const saveMutation = useMutation({
    mutationFn: async () =>
      (
        await api.put("/admin/marketing/homepage", {
          heroCourseId,
          instructorIds,
          reviewIds,
        })
      ).data,
    onSuccess: () => {
      toast.success("Homepage marketing saved");
      void queryClient.invalidateQueries({ queryKey: ["marketing-homepage"] });
    },
    onError: (err) => toast.error(extractMessage(err)),
  });

  if (isError) return <ErrorScreen onRetry={() => void refetch()} />;

  function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
    const next = [...items];
    const target = index + direction;
    if (target < 0 || target >= next.length) return next;
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  }

  function addInstructor(item: TeacherSearchItem) {
    if (instructorIds.includes(item.id) || instructorIds.length >= 4) return;
    const pick: InstructorPick = {
      id: item.id,
      sortOrder: instructorIds.length,
      slug: item.id,
      name: item.name,
      email: item.email,
      avatarUrl: item.avatarUrl,
      headline: null,
      rating: 0,
      courseCount: 0,
    };
    setInstructorIds((prev) => [...prev, item.id]);
    setInstructorPreviews((prev) => [...prev, pick]);
    setTeacherSearch("");
    setTeacherResults([]);
  }

  function addReview(item: ReviewSearchItem) {
    if (reviewIds.includes(item.id) || reviewIds.length >= 3) return;
    const pick: ReviewPick = {
      id: item.id,
      sortOrder: reviewIds.length,
      rating: item.rating,
      comment: item.comment,
      courseTitle: item.courseTitle,
      studentName: item.studentName,
      studentAvatar: item.studentAvatar,
    };
    setReviewIds((prev) => [...prev, item.id]);
    setReviewPreviews((prev) => [...prev, pick]);
    setReviewSearch("");
    setReviewResults([]);
  }

  function selectHeroCourse(course: CourseSearchItem) {
    setHeroCourseId(course.id);
    setHeroPreview({
      id: course.id,
      slug: course.slug,
      title: course.title,
      subtitle: null,
      thumbnailUrl: null,
      priceCents: 0,
      avgRating: 0,
      totalStudents: 0,
      instructor: { name: "Instructor", avatarUrl: null },
    });
    setCourseSearch("");
    setCourseResults([]);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Content"
        title="Marketing CMS"
        description="Curate the student homepage hero course, featured educators, and testimonials."
        actions={
          <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || isLoading}>
            <Save className="mr-2 h-4 w-4" />
            {saveMutation.isPending ? "Saving…" : "Save homepage"}
          </Button>
        }
      />

      {isLoading ? (
        <Skeleton className="h-96 w-full rounded-xl" />
      ) : (
        <Tabs defaultValue="hero">
          <TabsList>
            <TabsTrigger value="hero">Hero course</TabsTrigger>
            <TabsTrigger value="educators">Educators (max 4)</TabsTrigger>
            <TabsTrigger value="reviews">Reviews (max 3)</TabsTrigger>
          </TabsList>

          <TabsContent value="hero" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" /> Homepage hero course
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative space-y-2">
                  <Label>Search published courses</Label>
                  <div className="flex items-center gap-2 rounded-lg border border-outline-variant/40 px-3">
                    <Search className="h-4 w-4 text-on-surface-variant" />
                    <Input
                      className="border-0 shadow-none focus-visible:ring-0"
                      placeholder="Type to search…"
                      value={courseSearch}
                      onChange={(e) => setCourseSearch(e.target.value)}
                    />
                  </div>
                  {courseResults.length > 0 && (
                    <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-outline-variant/40 bg-surface-container-lowest shadow-lg">
                      {courseResults.map((c) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            className="block w-full px-3 py-2 text-left text-sm hover:bg-surface-container-low"
                            onClick={() => selectHeroCourse(c)}
                          >
                            {c.title}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {heroPreview ? (
                  <div className="flex items-start justify-between gap-4 rounded-xl border border-outline-variant/40 p-4">
                    <div>
                      <p className="font-headline font-bold">{heroPreview.title}</p>
                      <p className="text-sm text-on-surface-variant">
                        {heroPreview.instructor.name}
                        {heroPreview.priceCents > 0
                          ? ` · ${formatCurrency(heroPreview.priceCents)}`
                          : " · Free"}
                      </p>
                      <Badge className="mt-2">Selected hero</Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      type="button"
                      onClick={() => {
                        setHeroCourseId(null);
                        setHeroPreview(null);
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <p className="text-sm text-on-surface-variant">
                    No hero course selected — the student home will show platform stats instead.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="educators" className="mt-4 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-4 w-4" /> Featured educators
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative space-y-2">
                  <Label>Search verified teachers</Label>
                  <div className="flex items-center gap-2 rounded-lg border border-outline-variant/40 px-3">
                    <Search className="h-4 w-4 text-on-surface-variant" />
                    <Input
                      className="border-0 shadow-none focus-visible:ring-0"
                      placeholder="Name or email…"
                      value={teacherSearch}
                      onChange={(e) => setTeacherSearch(e.target.value)}
                      disabled={instructorIds.length >= 4}
                    />
                  </div>
                  {teacherResults.length > 0 && (
                    <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-outline-variant/40 bg-surface-container-lowest shadow-lg">
                      {teacherResults.map((t) => (
                        <li key={t.id}>
                          <button
                            type="button"
                            className="block w-full px-3 py-2 text-left text-sm hover:bg-surface-container-low"
                            onClick={() => addInstructor(t)}
                          >
                            <span className="font-semibold">{t.name}</span>
                            <span className="block text-xs text-on-surface-variant">{t.email}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <ul className="space-y-2">
                  {instructorPreviews.map((item, index) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 rounded-lg border border-outline-variant/40 p-3"
                    >
                      <span className="text-xs font-bold text-on-surface-variant">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{item.name}</p>
                        <p className="truncate text-xs text-on-surface-variant">{item.email}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          disabled={index === 0}
                          onClick={() => {
                            setInstructorIds((prev) => moveItem(prev, index, -1));
                            setInstructorPreviews((prev) => moveItem(prev, index, -1));
                          }}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          disabled={index === instructorPreviews.length - 1}
                          onClick={() => {
                            setInstructorIds((prev) => moveItem(prev, index, 1));
                            setInstructorPreviews((prev) => moveItem(prev, index, 1));
                          }}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          onClick={() => {
                            setInstructorIds((prev) => prev.filter((id) => id !== item.id));
                            setInstructorPreviews((prev) => prev.filter((i) => i.id !== item.id));
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </li>
                  ))}
                  {instructorPreviews.length === 0 && (
                    <p className="text-sm text-on-surface-variant">
                      No educators picked — homepage falls back to top earners.
                    </p>
                  )}
                </ul>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reviews" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-4 w-4" /> Homepage testimonials
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative space-y-2">
                  <Label>Search approved reviews</Label>
                  <div className="flex items-center gap-2 rounded-lg border border-outline-variant/40 px-3">
                    <Search className="h-4 w-4 text-on-surface-variant" />
                    <Input
                      className="border-0 shadow-none focus-visible:ring-0"
                      placeholder="Student, course, or comment…"
                      value={reviewSearch}
                      onChange={(e) => setReviewSearch(e.target.value)}
                      disabled={reviewIds.length >= 3}
                    />
                  </div>
                  {reviewResults.length > 0 && (
                    <ul className="absolute z-10 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-outline-variant/40 bg-surface-container-lowest shadow-lg">
                      {reviewResults.map((r) => (
                        <li key={r.id}>
                          <button
                            type="button"
                            className="block w-full px-3 py-2 text-left text-sm hover:bg-surface-container-low"
                            onClick={() => addReview(r)}
                          >
                            <span className="font-semibold">
                              {r.studentName} · {r.rating}★
                            </span>
                            <span className="block truncate text-xs text-on-surface-variant">
                              {r.courseTitle} — {r.comment ?? "No comment"}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <ul className="space-y-2">
                  {reviewPreviews.map((item, index) => (
                    <li
                      key={item.id}
                      className="flex items-start gap-3 rounded-lg border border-outline-variant/40 p-3"
                    >
                      <span className="text-xs font-bold text-on-surface-variant">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">
                          {item.studentName} · {item.rating}★
                        </p>
                        <p className="text-xs text-on-surface-variant">{item.courseTitle}</p>
                        <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">
                          {item.comment ?? "No comment"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          disabled={index === 0}
                          onClick={() => {
                            setReviewIds((prev) => moveItem(prev, index, -1));
                            setReviewPreviews((prev) => moveItem(prev, index, -1));
                          }}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          disabled={index === reviewPreviews.length - 1}
                          onClick={() => {
                            setReviewIds((prev) => moveItem(prev, index, 1));
                            setReviewPreviews((prev) => moveItem(prev, index, 1));
                          }}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          type="button"
                          onClick={() => {
                            setReviewIds((prev) => prev.filter((id) => id !== item.id));
                            setReviewPreviews((prev) => prev.filter((r) => r.id !== item.id));
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </li>
                  ))}
                  {reviewPreviews.length === 0 && (
                    <p className="text-sm text-on-surface-variant">
                      No reviews picked — homepage falls back to top helpful reviews.
                    </p>
                  )}
                </ul>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="flex items-center gap-3 p-4 text-sm text-on-surface-variant">
          <Megaphone className="h-5 w-5 shrink-0 text-primary" />
          Changes apply to the public student homepage after you save. Empty sections use automatic
          fallbacks so the site never breaks.
        </CardContent>
      </Card>
    </div>
  );
}

export default MarketingPage;
