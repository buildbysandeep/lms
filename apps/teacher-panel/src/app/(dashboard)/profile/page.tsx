import { apiGet } from "@/lib/api";
import { formatNumber, initials } from "@lms/ui";
import {
  BadgeCheck,
  BookOpen,
  Globe,
  Link as LinkedinIcon,
  Star,
  Users,
  Video as YoutubeIcon,
} from "lucide-react";
import { ProfileForm } from "./profile-form";
import { SecuritySection } from "./security-section";
import { ProfileIntroPreview } from "@/components/media/profile-intro-preview";

export const dynamic = "force-dynamic";

type Profile = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  phone: string | null;
  location: string | null;
  bio: string | null;
  teacherProfile: {
    id: string;
    headline: string | null;
    expertise: string | null;
    contributorTier: string | null;
    verificationStatus: string;
    rating: number;
    linkedInUrl: string | null;
    websiteUrl: string | null;
    youtubeUrl: string | null;
    twitterHandle: string | null;
    introVideoUrl: string | null;
    introVideoAssetId: string | null;
    profileCompleteness: number;
    joinedAt: string;
  };
  publicStats: {
    publishedCourses: number;
    totalStudents: number;
    publicRating: number;
  };
  security: {
    twoFactorEnabled: boolean;
  };
};

export default async function ProfilePage() {
  const p = await apiGet<Profile>("/api/teacher/profile/");
  const completeness = p.teacherProfile.profileCompleteness;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_2fr]">
      <aside className="space-y-6">
        <div className="surface-card p-6 text-center">
          {p.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.avatarUrl}
              alt={p.name}
              className="mx-auto h-24 w-24 rounded-full object-cover shadow-lg"
            />
          ) : (
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-primary text-xl font-bold text-on-primary shadow-lg">
              {initials(p.name)}
            </div>
          )}
          <h1 className="mt-4 font-headline text-2xl font-extrabold text-on-surface">
            {p.name}
            {p.teacherProfile.verificationStatus === "VERIFIED" && (
              <BadgeCheck className="ml-1 inline h-5 w-5 text-primary" />
            )}
          </h1>
          {p.teacherProfile.headline && (
            <p className="text-sm text-on-surface-variant">{p.teacherProfile.headline}</p>
          )}
          <p className="mt-2 text-xs text-on-surface-variant">
            {p.location ?? "—"} · Joined{" "}
            {new Date(p.teacherProfile.joinedAt).toLocaleDateString(undefined, {
              month: "short",
              year: "numeric",
            })}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <Stat Icon={BookOpen} label="Courses" value={formatNumber(p.publicStats.publishedCourses)} />
            <Stat Icon={Users} label="Students" value={formatNumber(p.publicStats.totalStudents)} />
            <Stat
              Icon={Star}
              label="Rating"
              value={p.publicStats.publicRating ? p.publicStats.publicRating.toFixed(2) : "—"}
            />
          </div>

          <div className="mt-5">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-semibold text-on-surface-variant">Profile completeness</span>
              <span className="font-bold text-primary">{completeness}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-container-high">
              <div className="soul-gradient h-full" style={{ width: `${completeness}%` }} />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {p.teacherProfile.linkedInUrl && (
              <a
                href={p.teacherProfile.linkedInUrl}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant hover:bg-surface-container"
              >
                <LinkedinIcon className="h-4 w-4" />
              </a>
            )}
            {p.teacherProfile.websiteUrl && (
              <a
                href={p.teacherProfile.websiteUrl}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant hover:bg-surface-container"
              >
                <Globe className="h-4 w-4" />
              </a>
            )}
            {p.teacherProfile.youtubeUrl && (
              <a
                href={p.teacherProfile.youtubeUrl}
                target="_blank"
                rel="noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container-high text-on-surface-variant hover:bg-surface-container"
              >
                <YoutubeIcon className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>

        {p.bio && (
          <div className="surface-card p-6">
            <h3 className="font-headline text-sm font-bold uppercase tracking-widest text-on-surface-variant">
              About
            </h3>
            <p className="mt-3 whitespace-pre-wrap text-sm text-on-surface">{p.bio}</p>
          </div>
        )}

        <ProfileIntroPreview
          hasVideo={Boolean(
            p.teacherProfile.introVideoUrl || p.teacherProfile.introVideoAssetId,
          )}
        />
      </aside>

      <div className="space-y-6">
        <ProfileForm initial={p} />
        <SecuritySection twoFactorEnabled={p.security.twoFactorEnabled} />
      </div>
    </div>
  );
}

function Stat({
  Icon,
  label,
  value,
}: {
  Icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl bg-surface-container p-3">
      <Icon className="mx-auto h-4 w-4 text-primary" />
      <p className="mt-1 font-headline text-lg font-extrabold text-on-surface">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-on-surface-variant">
        {label}
      </p>
    </div>
  );
}
