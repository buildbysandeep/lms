import type { Metadata } from "next";
import { brand, applyCourseTitleTemplate, applyPageTitleTemplate } from "@lms/config";
import { apiGet } from "./api";

export type SeoSettings = {
  courseTitleTemplate: string;
  defaultDescription: string;
  siteName: string;
};

const FALLBACK: SeoSettings = {
  courseTitleTemplate: brand.seo.courseTitleTemplate,
  defaultDescription: brand.defaultDescription,
  siteName: brand.legalName,
};

export async function fetchSeoSettings(): Promise<SeoSettings> {
  try {
    return await apiGet<SeoSettings>("/api/public/seo", { noAuth: true });
  } catch {
    return FALLBACK;
  }
}

export async function buildRootMetadata(): Promise<Metadata> {
  const seo = await fetchSeoSettings();
  return {
    title: {
      default: brand.panels.student.browserTitle,
      template: brand.seo.titleTemplate,
    },
    description: seo.defaultDescription,
    icons: { icon: brand.logos.favicon },
    openGraph: {
      title: brand.panels.student.browserTitle,
      description: seo.defaultDescription,
      images: [brand.seo.openGraphImage],
    },
  };
}

export async function buildCourseMetadata(input: {
  courseTitle: string;
  subtitle: string | null;
  description: string | null;
  instructorName: string;
  slug: string;
  thumbnailUrl: string | null;
}): Promise<Metadata> {
  const seo = await fetchSeoSettings();
  const title = applyCourseTitleTemplate(seo.courseTitleTemplate, input.courseTitle);
  const description =
    input.subtitle ||
    (input.description
      ? input.description.slice(0, 160)
      : `Learn ${input.courseTitle} with ${input.instructorName}.`) ||
    seo.defaultDescription;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/courses/${input.slug}` },
    openGraph: {
      title,
      description,
      type: "website",
      url: `/courses/${input.slug}`,
      images: input.thumbnailUrl ? [{ url: input.thumbnailUrl }] : undefined,
    },
    twitter: {
      card: input.thumbnailUrl ? "summary_large_image" : "summary",
      title,
      description,
      images: input.thumbnailUrl ? [input.thumbnailUrl] : undefined,
    },
  };
}

export async function buildPageMetadata(input: {
  pageTitle: string;
  description?: string;
  canonical?: string;
  image?: string | null;
}): Promise<Metadata> {
  const seo = await fetchSeoSettings();
  const title = applyPageTitleTemplate(brand.seo.titleTemplate, input.pageTitle);
  const description = input.description ?? seo.defaultDescription;

  return {
    title: { absolute: title },
    description,
    ...(input.canonical ? { alternates: { canonical: input.canonical } } : {}),
    openGraph: {
      title,
      description,
      ...(input.canonical ? { url: input.canonical } : {}),
      ...(input.image ? { images: [{ url: input.image }] } : {}),
    },
  };
}
