import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  ExternalLink,
  Pencil,
  ShieldOff,
  Star,
  UserX,
  Wallet,
  Ban,
  KeyRound,
} from "lucide-react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell/page-header";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@lms/ui";
import { formatCurrency, initials, relativeTime } from "@/lib/utils";
import { StatusBadge } from "./students";
import { instructorProfileUrl } from "@/lib/panel-urls";

type TeacherDetail = {
  teacher: {
    id: string;
    slug: string;
    userId: string;
    profilePublic: boolean;
    publicDisabled: boolean;
    sharePercent: number;
    totalEarningsCents: number;
    totalPayoutsCents: number;
    monthlyGrowthPct: number;
    verificationStatus: "VERIFIED" | "PENDING" | "REJECTED";
    contributorTier: string | null;
    rating: number;
    user: {
      id: string;
      name: string;
      email: string;
      status: "ACTIVE" | "PENDING" | "SUSPENDED" | "INVITED";
      avatarUrl: string | null;
      phone: string | null;
      location: string | null;
      bio: string | null;
      createdAt: string;
    };
    courses: Array<{
      id: string;
      title: string;
      status: string;
      totalStudents: number;
      avgRating: number;
      _count: { enrollments: number; reviews: number };
      category: { name: string } | null;
    }>;
    payouts: Array<{
      id: string;
      amountCents: number;
      status: string;
      requestedAt: string;
      processedAt: string | null;
      method: string;
    }>;
  };
};

export function TeacherDetailPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;
  const queryClient = useQueryClient();
  const [shareOpen, setShareOpen] = useState(false);
  const [share, setShare] = useState(70);

  const { data, isLoading } = useQuery<TeacherDetail>({
    queryKey: ["teacher", id],
    queryFn: async () => (await api.get<TeacherDetail>(`/admin/teachers/${id}`)).data,
    enabled: Boolean(id),
  });

  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["teacher", id] });

  const verificationMutation = useMutation({
    mutationFn: async (status: "VERIFIED" | "PENDING" | "REJECTED") =>
      (await api.patch(`/admin/teachers/${id}/verification`, { status })).data,
    onSuccess: invalidate,
  });

  const moderationMutation = useMutation({
    mutationFn: async (body: { profilePublic?: boolean; publicDisabled?: boolean }) =>
      (await api.patch(`/admin/teachers/${id}/moderation`, body)).data,
    onSuccess: invalidate,
  });

  const accessMutation = useMutation({
    mutationFn: async (action: "revoke" | "restore") =>
      (await api.post(`/admin/teachers/${id}/${action === "revoke" ? "revoke-access" : "restore-access"}`))
        .data,
    onSuccess: invalidate,
  });

  const shareMutation = useMutation({
    mutationFn: async (sharePercent: number) =>
      (await api.patch(`/admin/teachers/${id}/share`, { sharePercent })).data,
    onSuccess: () => {
      setShareOpen(false);
      invalidate();
    },
  });

  if (isLoading) return <Skeleton className="h-96 w-full" />;
  if (!data) return <p className="text-sm text-on-surface-variant">Teacher not found.</p>;

  const t = data.teacher;
  const accessRevoked = t.user.status === "SUSPENDED";

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Instructor profile"
        title={t.user.name}
        description={`${t.contributorTier ?? "Contributor"} • Joined ${relativeTime(t.user.createdAt)}`}
        actions={
          <>
            <Button size="sm" variant="outline" asChild>
              <Link href="/teachers">
                <ArrowLeft className="h-4 w-4" /> Back
              </Link>
            </Button>
            {t.slug && t.profilePublic && !t.publicDisabled ? (
              <Button size="sm" variant="outline" asChild>
                <a href={instructorProfileUrl(t.slug)} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" /> View profile
                </a>
              </Button>
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="secondary">
                  Actions
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Moderation</DropdownMenuLabel>
                <DropdownMenuItem
                  disabled={moderationMutation.isPending}
                  onSelect={() =>
                    moderationMutation.mutate({ profilePublic: !t.profilePublic })
                  }
                >
                  {t.profilePublic ? (
                    <>
                      <EyeOff className="h-4 w-4" />
                      Hide profile
                    </>
                  ) : (
                    <>
                      <Eye className="h-4 w-4" />
                      Show profile
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={moderationMutation.isPending}
                  onSelect={() =>
                    moderationMutation.mutate({ publicDisabled: !t.publicDisabled })
                  }
                >
                  {t.publicDisabled ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Enable public listing
                    </>
                  ) : (
                    <>
                      <UserX className="h-4 w-4" />
                      Disable public listing
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuSeparator className="mx-1 my-1 h-px bg-outline-variant/40" />
                <DropdownMenuLabel>Verification</DropdownMenuLabel>
                {t.verificationStatus !== "VERIFIED" ? (
                  <DropdownMenuItem
                    disabled={verificationMutation.isPending}
                    onSelect={() => verificationMutation.mutate("VERIFIED")}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Verify instructor
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    disabled={verificationMutation.isPending}
                    onSelect={() => verificationMutation.mutate("PENDING")}
                  >
                    <ShieldOff className="h-4 w-4" />
                    Revoke verification
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator className="mx-1 my-1 h-px bg-outline-variant/40" />
                <DropdownMenuItem
                  onSelect={() => {
                    setShare(t.sharePercent);
                    setShareOpen(true);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                  Edit revenue share
                </DropdownMenuItem>
                <DropdownMenuSeparator className="mx-1 my-1 h-px bg-outline-variant/40" />
                <DropdownMenuLabel>Account access</DropdownMenuLabel>
                {accessRevoked ? (
                  <DropdownMenuItem
                    disabled={accessMutation.isPending}
                    onSelect={() => accessMutation.mutate("restore")}
                  >
                    <KeyRound className="h-4 w-4" />
                    Restore access
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    disabled={accessMutation.isPending}
                    className="text-error focus:text-error"
                    onSelect={() => accessMutation.mutate("revoke")}
                  >
                    <Ban className="h-4 w-4" />
                    Revoke access
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <Dialog
              open={shareOpen}
              onOpenChange={(open) => {
                setShareOpen(open);
                if (open) setShare(t.sharePercent);
              }}
            >
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Update revenue share</DialogTitle>
                </DialogHeader>
                <div className="space-y-2 py-2">
                  <label className="text-sm font-semibold">Share percent</label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={share}
                    onChange={(e) => setShare(Number(e.target.value))}
                  />
                  <p className="text-xs text-on-surface-variant">
                    The platform keeps {100 - share}% after applicable fees.
                  </p>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShareOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    onClick={() => shareMutation.mutate(share)}
                    disabled={shareMutation.isPending}
                  >
                    Save
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex flex-col items-center gap-3 text-center">
              <Avatar className="h-24 w-24">
                {t.user.avatarUrl ? <AvatarImage src={t.user.avatarUrl} /> : null}
                <AvatarFallback className="text-xl">{initials(t.user.name)}</AvatarFallback>
              </Avatar>
              <div>
                <CardTitle>{t.user.name}</CardTitle>
                <p className="text-sm text-on-surface-variant">{t.user.email}</p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <StatusBadge status={t.verificationStatus} />
                {!t.profilePublic ? (
                  <span className="rounded-full bg-surface-container-high px-2.5 py-0.5 text-xs font-semibold text-on-surface-variant">
                    Profile hidden
                  </span>
                ) : null}
                {t.publicDisabled ? (
                  <span className="rounded-full bg-error-container px-2.5 py-0.5 text-xs font-semibold text-on-error-container">
                    Public disabled
                  </span>
                ) : null}
                {accessRevoked ? (
                  <span className="rounded-full bg-error px-2.5 py-0.5 text-xs font-semibold text-white">
                    Access revoked
                  </span>
                ) : null}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <MiniKpi icon={Wallet} label="Lifetime earnings" value={formatCurrency(t.totalEarningsCents)} />
            <MiniKpi icon={Wallet} label="Paid out" value={formatCurrency(t.totalPayoutsCents)} />
            <MiniKpi icon={BookOpen} label="Courses" value={`${t.courses.length} total`} />
            <MiniKpi
              icon={Star}
              label="Avg rating"
              value={t.rating ? `${t.rating.toFixed(2)} / 5.0` : "—"}
            />
            <div className="rounded-lg bg-surface-container-low p-3">
              <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">
                Revenue share
              </p>
              <p className="font-headline text-2xl font-extrabold text-primary">
                {t.sharePercent}%
              </p>
              <p className="text-xs text-on-surface-variant">
                Monthly growth {t.monthlyGrowthPct >= 0 ? "+" : ""}
                {t.monthlyGrowthPct}%
              </p>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="courses" className="lg:col-span-2">
          <TabsList>
            <TabsTrigger value="courses">Courses</TabsTrigger>
            <TabsTrigger value="payouts">Payouts</TabsTrigger>
          </TabsList>
          <TabsContent value="courses">
            <Card>
              <CardContent className="p-0">
                <ul className="divide-y divide-outline-variant/40">
                  {t.courses.map((c) => (
                    <li key={c.id} className="flex items-center gap-4 px-5 py-4">
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary-fixed text-primary">
                        <BookOpen className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <Link
                          href="/courses"
                          className="font-semibold text-on-surface hover:text-primary"
                        >
                          {c.title}
                        </Link>
                        <p className="text-xs text-on-surface-variant">
                          {c.category?.name ?? "Uncategorized"} • {c.totalStudents} students •{" "}
                          {c._count.reviews} reviews
                        </p>
                      </div>
                      <StatusBadge status={c.status} />
                    </li>
                  ))}
                  {t.courses.length === 0 ? (
                    <li className="py-10 text-center text-sm text-on-surface-variant">
                      No courses yet.
                    </li>
                  ) : null}
                </ul>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="payouts">
            <Card>
              <CardContent className="p-0">
                <ul className="divide-y divide-outline-variant/40">
                  {t.payouts.map((p) => (
                    <li key={p.id} className="flex items-center gap-4 px-5 py-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
                        <Wallet className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold">{formatCurrency(p.amountCents)}</p>
                        <p className="text-xs text-on-surface-variant">
                          {p.method} • Requested {relativeTime(p.requestedAt)}
                          {p.processedAt ? ` • Paid ${relativeTime(p.processedAt)}` : null}
                        </p>
                      </div>
                      <StatusBadge status={p.status} />
                    </li>
                  ))}
                  {t.payouts.length === 0 ? (
                    <li className="py-10 text-center text-sm text-on-surface-variant">
                      No payouts yet.
                    </li>
                  ) : null}
                </ul>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export default TeacherDetailPage;

function MiniKpi({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-surface-container-low p-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary-fixed text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">{label}</p>
        <p className="font-headline text-base font-bold text-on-surface">{value}</p>
      </div>
    </div>
  );
}
