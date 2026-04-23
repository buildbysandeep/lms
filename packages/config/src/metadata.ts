import { brand } from "./brand.js";

export const studentRootMetadata = {
  title: brand.panels.student.browserTitle,
  description: brand.panels.student.description,
  icons: { icon: brand.logos.favicon },
  openGraph: {
    title: brand.panels.student.browserTitle,
    description: brand.panels.student.description,
    images: [brand.seo.openGraphImage],
  },
};

export const teacherRootMetadata = {
  title: brand.panels.teacher.browserTitle,
  description: brand.panels.teacher.description,
  icons: { icon: brand.logos.favicon },
  openGraph: {
    title: brand.panels.teacher.browserTitle,
    description: brand.panels.teacher.description,
    images: [brand.seo.openGraphImage],
  },
};
