import { brandGradients } from "./colors.js";

export const brand = {
  legalName: "Excilling LMS",
  displayName: "Excelling",
  defaultDescription:
    "Join a global community of learners. Earn certificates. Build careers. Learn at your own pace.",

  logos: {
    favicon: "/favicon.ico",
    markSm: "/brand/mark-sm.svg",
    markLg: "/brand/mark-lg.svg",
    wordmark: "/brand/wordmark.svg",
  },

  gradients: brandGradients,

  contact: {
    supportEmail: "support@excilling.lms",
    noreplyEmail: "noreply@excilling.lms",
  },

  social: {
    twitter: "https://twitter.com",
    linkedin: "https://linkedin.com",
    github: "https://github.com",
  },

  seo: {
    openGraphImage: "/brand/mark-lg.svg",
    titleTemplate: "%s | Excilling LMS",
    courseTitleTemplate: "{course_title} | Excilling Education",
  },

  copyright: {
    line: (year: number) => `© ${year} Excilling, Inc.`,
  },

  panels: {
    admin: {
      productLabel: "Admin Console",
      browserTitle: "Excilling LMS — Admin",
      description: "Operate courses, people, payouts, and compliance from one console.",
    },
    teacher: {
      productLabel: "Instructor Portal",
      tagline: "The Digital Atelier",
      browserTitle: "Instructor Portal | Excilling LMS",
      description: "Share your expertise. Build, manage, and scale your digital classroom.",
    },
    student: {
      browserTitle: "Excelling | Learn Without Limits",
      description:
        "Join a global community of learners. Earn certificates. Build careers. Learn at your own pace.",
    },
  },
} as const;

export type Brand = typeof brand;
