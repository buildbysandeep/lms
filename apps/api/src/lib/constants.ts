export const ROLE_SUPER_ADMIN = "super-admin";
export const ROLE_CONTENT_MODERATOR = "content-moderator";
export const ROLE_FINANCE_ADMIN = "finance-admin";
export const ROLE_SUPPORT_SPECIALIST = "support-specialist";
export const ROLE_AUDITOR = "auditor";

export const PERMISSION_KEYS = {
  USER_MANAGEMENT: "users.manage",
  COURSE_MODERATION: "courses.moderate",
  COURSE_MANAGEMENT: "courses.manage",
  PAYOUTS_MANAGE: "payouts.manage",
  REPORTS_VIEW: "reports.view",
  SETTINGS_MANAGE: "settings.manage",
  AUDIT_VIEW: "audit.view",
  ANNOUNCEMENTS_MANAGE: "announcements.manage",
  CATEGORIES_MANAGE: "categories.manage",
  MARKETING_MANAGE: "marketing.manage",
  ROLES_MANAGE: "roles.manage",
} as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[keyof typeof PERMISSION_KEYS];

export const PERMISSION_CATALOG: Array<{
  key: PermissionKey;
  category: string;
  label: string;
  description: string;
}> = [
  {
    key: PERMISSION_KEYS.USER_MANAGEMENT,
    category: "User Management",
    label: "User Management",
    description: "Create, edit, suspend or delete users",
  },
  {
    key: PERMISSION_KEYS.COURSE_MODERATION,
    category: "Content",
    label: "Course Moderation",
    description: "Approve content, manage library",
  },
  {
    key: PERMISSION_KEYS.COURSE_MANAGEMENT,
    category: "Content",
    label: "Course Management",
    description: "Edit, hide and feature courses",
  },
  {
    key: PERMISSION_KEYS.CATEGORIES_MANAGE,
    category: "Content",
    label: "Categories",
    description: "Manage taxonomy & categories",
  },
  {
    key: PERMISSION_KEYS.MARKETING_MANAGE,
    category: "Content",
    label: "Marketing CMS",
    description: "Curate homepage hero, educators, and testimonials",
  },
  {
    key: PERMISSION_KEYS.PAYOUTS_MANAGE,
    category: "Finance",
    label: "Payouts",
    description: "Execute transfers, view bank details",
  },
  {
    key: PERMISSION_KEYS.REPORTS_VIEW,
    category: "Insights",
    label: "Reports",
    description: "Platform analytics and exports",
  },
  {
    key: PERMISSION_KEYS.ANNOUNCEMENTS_MANAGE,
    category: "Engagement",
    label: "Announcements",
    description: "Compose and broadcast platform announcements",
  },
  {
    key: PERMISSION_KEYS.SETTINGS_MANAGE,
    category: "Platform",
    label: "System Settings",
    description: "Manage global config & integrations",
  },
  {
    key: PERMISSION_KEYS.AUDIT_VIEW,
    category: "Security",
    label: "Audit Logs",
    description: "Access security and activity history",
  },
  {
    key: PERMISSION_KEYS.ROLES_MANAGE,
    category: "Platform",
    label: "Roles & Permissions",
    description: "Create and edit admin roles",
  },
];
