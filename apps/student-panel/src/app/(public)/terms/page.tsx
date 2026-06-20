import { brand } from "@lms/config";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageTitle: "Terms of Service",
    description: `Terms of Service for ${brand.displayName}.`,
    canonical: "/terms",
  });
}

export default function TermsPage() {