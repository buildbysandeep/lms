import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  Ban,
  Clock,
  Wallet,
  BookOpen,
  Trophy,
} from "lucide-react";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/shell/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, initials, relativeTime } from "@/lib/utils";
import { StatusBadge } from "./students";

type StudentDetail = {
  student: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    location: string | null;
    status: "ACTIVE" | "PENDING" | "SUSPENDED" | "INVITED";
    bio: string | null;
    createdAt: string;
    lastLoginAt: string | null;
    studentProfile: {
      headline: string | null;
      totalXP: number;
      totalSpentCents: number;
      enrollments: Array<{
        id: string;
        progressPercent: number;
        status: string;
        lastAccessedAt: string | null;
        course: { id: string; title: string; iconName: string | null; category: { name: string } | null };
      }>;
      purchases: Array<{
        id: string;
        productName: string;
        amountCents: number;
        createdAt: string;
        transactionId: string;
      }>;
      activities: Array<{
        id: string;
        type: string;
        title: string;
        details: string | null;
        createdAt: string;
      }>;
    } | null;
  };
  notes: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: { name: string; avatarUrl: string | null } | null;
  }>;
};

export function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [newNote, setNewNote] = useState("");

  const { data, isLoading } = useQuery<StudentDetail>({
    queryKey: ["student", id],
    queryFn: async () => (await api.get<StudentDetail>(`/admin/students/${id}`)).data,
    enabled: Boolean(id),
  });

  const statusMutation = useMutation({
    mutationFn: async (status: "ACTIVE" | "PENDING" | "SUSPENDED") =>
      (await api.patch(`/admin/students/${id}/status`, { status })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["student", id] }),
  });

  const noteMutation = useMutation({
    mutationFn: async (body: string) =>
      (await api.post(`/admin/students/${id}/notes`, { body })).data,
    onSuccess: () => {
      setNewNote("");
      void queryClient.invalidateQueries({ queryKey: ["student", id] });
    },
  });

  if (isLoading) {
    return <Skeleton className="h-96 w-full" />;
  }
  if (!data) {
    return <p className="text-sm text-on-surface-variant">Student not found.</p>;
  }

  const s = data.student;
  const profile = s.studentProfile;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Student profile"
        title={s.name}
        description={profile?.headline ?? s.email}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to="/students">
                <ArrowLeft className="h-4 w-4" /> Back to directory
              </Link>
            </Button>
            {s.status !== "SUSPENDED" ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => statusMutation.mutate("SUSPENDED")}
              >
                <Ban className="h-4 w-4" /> Suspend
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => statusMutation.mutate("ACTIVE")}
              >
                <CheckCircle2 className="h-4 w-4" /> Reinstate
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex flex-col items-center gap-3 text-center">
              <Avatar className="h-24 w-24">
                {s.avatarUrl ? <AvatarImage src={s.avatarUrl} /> : null}
                <AvatarFallback className="text-xl">{initials(s.name)}</AvatarFallback>
              </Avatar>
              <div>
                <CardTitle>{s.name}</CardTitle>
                <p className="text-sm text-on-surface-variant">{s.email}</p>
              </div>
              <StatusBadge status={s.status} />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <InfoRow icon={Mail} label="Email" value={s.email} />
            {s.phone ? <InfoRow icon={Phone} label="Phone" value={s.phone} /> : null}
            {s.location ? <InfoRow icon={MapPin} label="Location" value={s.location} /> : null}
            <InfoRow icon={Clock} label="Joined" value={relativeTime(s.createdAt)} />
            <InfoRow
              icon={Clock}
              label="Last login"
              value={s.lastLoginAt ? relativeTime(s.lastLoginAt) : "Never"}
            />
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-4 md:grid-cols-3">
            <MiniStat icon={BookOpen} label="Enrollments" value={profile?.enrollments.length ?? 0} />
            <MiniStat
              icon={Wallet}
              label="Lifetime Spend"
              value={formatCurrency(profile?.totalSpentCents ?? 0)}
            />
            <MiniStat icon={Trophy} label="XP earned" value={profile?.totalXP.toLocaleString() ?? "0"} />
          </div>

          <Tabs defaultValue="enrollments">
            <TabsList>
              <TabsTrigger value="enrollments">Enrollments</TabsTrigger>
              <TabsTrigger value="purchases">Purchases</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
              <TabsTrigger value="notes">Admin Notes</TabsTrigger>
            </TabsList>

            <TabsContent value="enrollments">
              <Card>
                <CardContent className="p-0">
                  <ul className="divide-y divide-outline-variant/40">
                    {profile?.enrollments.map((enr) => (
                      <li
                        key={enr.id}
                        className="flex items-center gap-4 px-5 py-4"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-fixed text-primary">
                          <BookOpen className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-on-surface">{enr.course.title}</p>
                          <p className="text-xs text-on-surface-variant">
                            {enr.course.category?.name ?? "Uncategorized"} •{" "}
                            {enr.lastAccessedAt
                              ? `Last active ${relativeTime(enr.lastAccessedAt)}`
                              : "Not started"}
                          </p>
                        </div>
                        <div className="w-40">
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="text-on-surface-variant">{enr.progressPercent}%</span>
                            <Badge variant="outline">{enr.status}</Badge>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-surface-container-high">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${enr.progressPercent}%` }}
                            />
                          </div>
                        </div>
                      </li>
                    ))}
                    {profile && profile.enrollments.length === 0 ? (
                      <li className="px-5 py-8 text-center text-sm text-on-surface-variant">
                        No enrollments yet.
                      </li>
                    ) : null}
                  </ul>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="purchases">
              <Card>
                <CardContent className="p-0">
                  <ul className="divide-y divide-outline-variant/40">
                    {profile?.purchases.map((p) => (
                      <li key={p.id} className="flex items-center gap-4 px-5 py-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary-container text-on-secondary-container">
                          <Wallet className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-on-surface">{p.productName}</p>
                          <p className="text-xs text-on-surface-variant">
                            Tx: {p.transactionId} • {relativeTime(p.createdAt)}
                          </p>
                        </div>
                        <span className="font-semibold text-on-surface">
                          {formatCurrency(p.amountCents)}
                        </span>
                      </li>
                    ))}
                    {profile && profile.purchases.length === 0 ? (
                      <li className="px-5 py-8 text-center text-sm text-on-surface-variant">
                        No purchases yet.
                      </li>
                    ) : null}
                  </ul>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="activity">
              <Card>
                <CardContent className="p-0">
                  <ul className="divide-y divide-outline-variant/40">
                    {profile?.activities.map((a) => (
                      <li key={a.id} className="px-5 py-4">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-on-surface">{a.title}</p>
                          <span className="text-xs text-on-surface-variant">
                            {relativeTime(a.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant">{a.details ?? a.type}</p>
                      </li>
                    ))}
                    {profile && profile.activities.length === 0 ? (
                      <li className="px-5 py-8 text-center text-sm text-on-surface-variant">
                        No recent activity.
                      </li>
                    ) : null}
                  </ul>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="notes">
              <Card>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Textarea
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Write a private admin note about this student..."
                    />
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        disabled={!newNote.trim() || noteMutation.isPending}
                        onClick={() => noteMutation.mutate(newNote.trim())}
                      >
                        <MessageSquarePlus className="h-4 w-4" /> Save note
                      </Button>
                    </div>
                  </div>
                  <ul className="space-y-3">
                    {data.notes.map((note) => (
                      <li
                        key={note.id}
                        className="rounded-lg border border-outline-variant/40 bg-surface-container-low p-3"
                      >
                        <div className="mb-1 flex items-center gap-2 text-xs text-on-surface-variant">
                          <span className="font-semibold text-on-surface">
                            {note.author?.name ?? "Admin"}
                          </span>
                          <span>•</span>
                          <span>{relativeTime(note.createdAt)}</span>
                        </div>
                        <p className="text-sm text-on-surface">{note.body}</p>
                      </li>
                    ))}
                    {data.notes.length === 0 ? (
                      <li className="text-sm text-on-surface-variant">No notes yet.</li>
                    ) : null}
                  </ul>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-surface-container-low text-on-surface-variant">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">{label}</p>
        <p className="text-sm font-semibold text-on-surface">{value}</p>
      </div>
    </div>
  );
}

function MiniStat({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-fixed text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">{label}</p>
          <p className="font-headline text-lg font-extrabold text-on-surface">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
