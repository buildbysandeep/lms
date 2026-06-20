/** Replace `{course_title}` in admin-configured course meta title templates. */
export function applyCourseTitleTemplate(template: string, courseTitle: string): string {
  return template.replaceAll("{course_title}", courseTitle);
}

/** Apply Next-style `%s` page title templates (e.g. `%s | Excilling LMS`). */
export function applyPageTitleTemplate(template: string, pageTitle: string): string {
  if (template.includes("%s")) {
    return template.replaceAll("%s", pageTitle);
  }
  return pageTitle;
}
