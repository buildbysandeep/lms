import "dotenv/config";
import bcrypt from "bcryptjs";
import dayjs from "dayjs";
import { PrismaClient } from "@prisma/client";
import {
  PERMISSION_CATALOG,
  ROLE_AUDITOR,
  ROLE_CONTENT_MODERATOR,
  ROLE_FINANCE_ADMIN,
  ROLE_SUPER_ADMIN,
  ROLE_SUPPORT_SPECIALIST,
} from "../src/lib/constants.js";

const prisma = new PrismaClient();

async function upsertRoles() {
  const roles = [
    {
      slug: ROLE_SUPER_ADMIN,
      name: "Super Admin",
      description: "Unrestricted access to all core system functions and data.",
      color: "#004ac6",
      iconName: "security",
      isSystem: true,
    },
    {
      slug: ROLE_CONTENT_MODERATOR,
      name: "Content Moderator",
      description: "Manage courses, reviews, and library assets daily.",
      color: "#006c49",
      iconName: "article",
      isSystem: true,
    },
    {
      slug: ROLE_FINANCE_ADMIN,
      name: "Finance Admin",
      description: "Handle payouts, invoices, and financial reporting.",
      color: "#784b00",
      iconName: "account_balance",
      isSystem: true,
    },
    {
      slug: ROLE_SUPPORT_SPECIALIST,
      name: "Support Specialist",
      description: "User assistance, account recovery, and tickets.",
      color: "#2563eb",
      iconName: "support_agent",
      isSystem: true,
    },
    {
      slug: ROLE_AUDITOR,
      name: "Read-only Auditor",
      description: "View logs and data without modification rights.",
      color: "#4b5563",
      iconName: "visibility",
      isSystem: true,
    },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { slug: role.slug },
      update: role,
      create: role,
    });
  }
}

async function upsertPermissions() {
  for (const permission of PERMISSION_CATALOG) {
    await prisma.permission.upsert({
      where: { key: permission.key },
      update: permission,
      create: permission,
    });
  }
}

async function connectRolePermissions() {
  const rolePermissionMap: Record<string, string[]> = {
    [ROLE_SUPER_ADMIN]: PERMISSION_CATALOG.map((p) => p.key),
    [ROLE_CONTENT_MODERATOR]: [
      "courses.moderate",
      "courses.manage",
      "categories.manage",
      "reports.view",
      "audit.view",
      "announcements.manage",
    ],
    [ROLE_FINANCE_ADMIN]: ["payouts.manage", "reports.view", "audit.view"],
    [ROLE_SUPPORT_SPECIALIST]: ["users.manage", "audit.view", "announcements.manage"],
    [ROLE_AUDITOR]: ["reports.view", "audit.view"],
  };

  for (const [slug, keys] of Object.entries(rolePermissionMap)) {
    const role = await prisma.role.findUnique({ where: { slug } });
    if (!role) continue;
    const permissions = await prisma.permission.findMany({ where: { key: { in: keys } } });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: permissions.map((p) => ({
        roleId: role.id,
        permissionId: p.id,
        granted: true,
      })),
      skipDuplicates: true,
    });
  }
}

async function upsertAdmin() {
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@excilling.lms";
  const name = process.env.SEED_ADMIN_NAME ?? "Admin";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "changeme123";
  const role = await prisma.role.findUnique({ where: { slug: ROLE_SUPER_ADMIN } });
  if (!role) throw new Error("Super admin role missing");

  const hash = await bcrypt.hash(password, 10);
  await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: { name, kind: "ADMIN", status: "ACTIVE", roleId: role.id, passwordHash: hash },
    create: {
      email: email.toLowerCase(),
      name,
      kind: "ADMIN",
      status: "ACTIVE",
      roleId: role.id,
      passwordHash: hash,
    },
  });
}

async function upsertCategories() {
  const categories = [
    { name: "Design", slug: "design", description: "UI/UX, Graphic, Motion", iconName: "palette", colorHex: "#2563EB", trending: true },
    { name: "Development", slug: "development", description: "Web, Mobile, Backend", iconName: "data_object", colorHex: "#10B981", trending: true },
    { name: "Business", slug: "business", description: "Strategy, Finance, HR", iconName: "business_center", colorHex: "#F59E0B" },
    { name: "Marketing", slug: "marketing", description: "Growth, SEO, Content", iconName: "campaign", colorHex: "#B45309" },
    { name: "Architecture", slug: "architecture", description: "Urban, Sustainable, Interior", iconName: "architecture", colorHex: "#6366F1" },
    { name: "Finance", slug: "finance", description: "Modeling, Investing, Analysis", iconName: "finance", colorHex: "#0EA5E9" },
  ];

  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: c, create: c });
  }
}

async function seedPeopleAndCourses() {
  const sampleStudents = [
    { name: "Elena Rodriguez", email: "elena.rod@example.com", status: "ACTIVE", spent: 145000, enrollments: 12, xp: 4850, location: "Madrid, ES", headline: "Senior UI/UX Designer" },
    { name: "Marcus Chen", email: "m.chen@academy.edu", status: "PENDING", spent: 29000, enrollments: 3, xp: 940, location: "San Francisco, US", headline: "Aspiring Product Designer" },
    { name: "Sarah Jenkins", email: "jenkins.s@provider.net", status: "SUSPENDED", spent: 382000, enrollments: 24, xp: 12040, location: "London, UK", headline: "Lifelong Learner" },
    { name: "David Kim", email: "dkim.designs@ux.co", status: "ACTIVE", spent: 55000, enrollments: 5, xp: 2010, location: "Seoul, KR", headline: "UX Consultant" },
    { name: "Aisha Patel", email: "aisha.p@global.org", status: "ACTIVE", spent: 112000, enrollments: 8, xp: 3300, location: "Mumbai, IN", headline: "Full-stack Engineer" },
  ];

  for (const s of sampleStudents) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {
        name: s.name,
        status: s.status as "ACTIVE" | "PENDING" | "SUSPENDED",
      },
      create: {
        email: s.email,
        name: s.name,
        kind: "STUDENT",
        status: s.status as "ACTIVE" | "PENDING" | "SUSPENDED",
        location: s.location,
      },
    });
    await prisma.studentProfile.upsert({
      where: { userId: user.id },
      update: { totalSpentCents: s.spent, totalXP: s.xp, headline: s.headline },
      create: { userId: user.id, totalSpentCents: s.spent, totalXP: s.xp, headline: s.headline },
    });
  }

  const sampleTeachers = [
    { name: "Dr. Sarah Jenkins", email: "sarah.j@excilling.edu", verification: "VERIFIED", share: 70, earnings: 14285000, growth: 12, courses: 12 },
    { name: "Marcus Thorne", email: "m.thorne@designacademy.com", verification: "PENDING", share: 65, earnings: 2412000, growth: 0, courses: 4 },
    { name: "Elena Rodriguez (Faculty)", email: "elena.faculty@univ.edu", verification: "REJECTED", share: 60, earnings: 120000, growth: 0, courses: 1 },
    { name: "Julian Weber", email: "j.weber@codebase.tech", verification: "VERIFIED", share: 85, earnings: 38904000, growth: 8, courses: 28 },
    { name: "Dr. Elara Vance", email: "elara.vance@excilling.lms", verification: "VERIFIED", share: 75, earnings: 8230000, growth: 6, courses: 9 },
    { name: "Robert Sterling", email: "robert.sterling@excilling.lms", verification: "VERIFIED", share: 80, earnings: 5410000, growth: 3, courses: 7 },
    { name: "Sophia Chen", email: "sophia.chen@excilling.lms", verification: "VERIFIED", share: 70, earnings: 4800000, growth: 14, courses: 6 },
  ];

  const teacherIds: string[] = [];
  for (const t of sampleTeachers) {
    const user = await prisma.user.upsert({
      where: { email: t.email },
      update: { name: t.name, status: "ACTIVE" },
      create: { email: t.email, name: t.name, kind: "TEACHER", status: "ACTIVE" },
    });
    const tp = await prisma.teacherProfile.upsert({
      where: { userId: user.id },
      update: {
        verificationStatus: t.verification as "VERIFIED" | "PENDING" | "REJECTED",
        sharePercent: t.share,
        totalEarningsCents: t.earnings,
        monthlyGrowthPct: t.growth,
        contributorTier: t.courses > 20 ? "Top Tier Contributor" : "Verified Agency",
      },
      create: {
        userId: user.id,
        verificationStatus: t.verification as "VERIFIED" | "PENDING" | "REJECTED",
        sharePercent: t.share,
        totalEarningsCents: t.earnings,
        monthlyGrowthPct: t.growth,
        contributorTier: t.courses > 20 ? "Top Tier Contributor" : "Verified Agency",
      },
    });
    teacherIds.push(tp.id);
  }

  const cats = await prisma.category.findMany();
  const catByName = (name: string) => cats.find((c) => c.name === name)!.id;

  const sampleCourses = [
    { title: "Advanced UI Architecture", status: "PUBLISHED", category: "Design", featured: true, compliance: "OK", modules: 10, hours: 8, icon: "architecture", price: 19900 },
    { title: "Psychology of UX", status: "PUBLISHED", category: "Design", featured: false, compliance: "OK", modules: 15, hours: 12, icon: "psychology", price: 14900 },
    { title: "Advanced Rust for Systems Programming", status: "PENDING_REVIEW", category: "Development", featured: false, compliance: "REVIEW", modules: 24, hours: 18, icon: "data_object", price: 29900 },
    { title: "Sustainable Urban Design 2024", status: "PENDING_REVIEW", category: "Architecture", featured: false, compliance: "OK", modules: 12, hours: 5, icon: "architecture", price: 24900, priority: "URGENT" },
    { title: "Minimalist Brand Identity Systems", status: "PENDING_REVIEW", category: "Design", featured: false, compliance: "OK", modules: 8, hours: 3, icon: "palette", price: 9900 },
    { title: "Financial Modeling for SaaS Startups", status: "PENDING_REVIEW", category: "Finance", featured: false, compliance: "OK", modules: 15, hours: 12, icon: "finance", price: 19900 },
    { title: "Quantum Computing Basics", status: "PUBLISHED", category: "Development", featured: true, compliance: "OK", modules: 8, hours: 6, icon: "memory", price: 14900 },
    { title: "Growth Marketing Playbook", status: "PUBLISHED", category: "Marketing", featured: false, compliance: "FLAGGED", modules: 10, hours: 7, icon: "campaign", price: 12900 },
    { title: "Design Systems at Scale", status: "HIDDEN", category: "Design", featured: false, compliance: "OK", modules: 12, hours: 9, icon: "dashboard_customize", price: 17900 },
  ];

  for (let i = 0; i < sampleCourses.length; i++) {
    const c = sampleCourses[i];
    const slug = c.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const instructor = teacherIds[i % teacherIds.length];
    await prisma.course.upsert({
      where: { slug },
      update: {
        title: c.title,
        status: c.status as never,
        priority: (c.priority ?? "NORMAL") as never,
        compliance: c.compliance as never,
        isFeatured: c.featured,
        totalModules: c.modules,
        totalHours: c.hours,
        iconName: c.icon,
        priceCents: c.price,
        instructorId: instructor,
        categoryId: catByName(c.category),
        submittedAt: dayjs().subtract(i + 1, "day").toDate(),
      },
      create: {
        title: c.title,
        slug,
        status: c.status as never,
        priority: (c.priority ?? "NORMAL") as never,
        compliance: c.compliance as never,
        isFeatured: c.featured,
        totalModules: c.modules,
        totalHours: c.hours,
        iconName: c.icon,
        priceCents: c.price,
        description: `${c.title} is a premier course on the Excilling platform.`,
        instructorId: instructor,
        categoryId: catByName(c.category),
        submittedAt: dayjs().subtract(i + 1, "day").toDate(),
        reviewedAt: c.status === "PUBLISHED" ? dayjs().subtract(i, "day").toDate() : null,
        totalStudents: c.status === "PUBLISHED" ? (i + 2) * 120 : 0,
        avgRating: 4.1 + (i % 5) * 0.15,
      },
    });
  }

  const publishedCourses = await prisma.course.findMany({ where: { status: "PUBLISHED" } });
  const studentProfiles = await prisma.studentProfile.findMany();

  for (const sp of studentProfiles) {
    for (const course of publishedCourses.slice(0, 4)) {
      await prisma.enrollment.upsert({
        where: { studentId_courseId: { studentId: sp.id, courseId: course.id } },
        update: {},
        create: {
          studentId: sp.id,
          courseId: course.id,
          status: "ACTIVE",
          progressPercent: Math.floor(Math.random() * 100),
          completedUnits: Math.floor(Math.random() * 10),
          totalUnits: 12,
          lastAccessedAt: dayjs().subtract(Math.floor(Math.random() * 10), "day").toDate(),
        },
      });
      await prisma.purchase.upsert({
        where: { transactionId: `SEED-${sp.id.slice(0, 6)}-${course.id.slice(0, 6)}` },
        update: {},
        create: {
          transactionId: `SEED-${sp.id.slice(0, 6)}-${course.id.slice(0, 6)}`,
          studentId: sp.id,
          courseId: course.id,
          productName: course.title,
          amountCents: course.priceCents,
          createdAt: dayjs().subtract(Math.floor(Math.random() * 60), "day").toDate(),
        },
      });
    }
  }

  const teacherProfiles = await prisma.teacherProfile.findMany();
  for (let i = 0; i < teacherProfiles.length; i++) {
    const tp = teacherProfiles[i];
    const status = ["PENDING", "PROCESSING", "PAID", "PENDING"][i % 4] as
      | "PENDING"
      | "PROCESSING"
      | "PAID";
    const existing = await prisma.payout.findFirst({ where: { teacherId: tp.id, status } });
    if (existing) continue;
    await prisma.payout.create({
      data: {
        teacherId: tp.id,
        amountCents: 120000 + i * 25000,
        method: ["STRIPE", "PAYPAL", "BANK_TRANSFER"][i % 3] as never,
        status,
        requestedAt: dayjs().subtract(i, "day").toDate(),
        processedAt: status === "PAID" ? dayjs().subtract(i, "day").add(1, "day").toDate() : null,
      },
    });
  }

  const announcementsData = [
    {
      title: "Summer Internship Applications Now Open",
      content: "<p>Applications for our 2024 summer cohort are live. Don't miss out.</p>",
      status: "PUBLISHED",
      opens: 2402,
      clicks: 451,
      audience: "ALL",
    },
    {
      title: "System Maintenance Notice",
      content: "<p>Scheduled maintenance on Friday 2 AM UTC. Expect 30m of downtime.</p>",
      status: "SCHEDULED",
      scheduledAt: dayjs().add(1, "day").hour(9).toDate(),
      audience: "ALL",
    },
    {
      title: "New 'Art History' Course Track",
      content: "<p>Explore our newly curated Art History track.</p>",
      status: "ARCHIVED",
      opens: 8190,
      clicks: 1209,
      audience: "STUDENTS",
    },
  ];

  for (const a of announcementsData) {
    const existing = await prisma.announcement.findFirst({ where: { title: a.title } });
    if (existing) continue;
    await prisma.announcement.create({ data: a as never });
  }

  const auditActions = [
    { action: "course.deleted", targetType: "Course", targetName: "Advanced UI Design 2024", ipAddress: "192.168.1.45" },
    { action: "user.suspended", targetType: "User", targetName: "marcus.reid@gmail.com", ipAddress: "10.0.0.122" },
    { action: "settings.updated", targetType: "PlatformSetting", targetName: "Global Auth Timeout", ipAddress: "172.16.0.11" },
    { action: "payout.approved", targetType: "Payout", targetName: "Instructor Payout #P-221", ipAddress: "10.0.0.5" },
    { action: "announcement.published", targetType: "Announcement", targetName: "Summer Internship Applications Now Open", ipAddress: "10.0.0.8" },
  ];

  const seedActor = await prisma.user.findFirst({ where: { kind: "ADMIN" } });
  for (let i = 0; i < auditActions.length; i++) {
    const a = auditActions[i];
    const existing = await prisma.auditLog.findFirst({
      where: { action: a.action, targetName: a.targetName ?? undefined },
    });
    if (existing) continue;
    await prisma.auditLog.create({
      data: {
        action: a.action,
        targetType: a.targetType,
        targetName: a.targetName,
        ipAddress: a.ipAddress,
        actorId: seedActor?.id,
        actorLabel: seedActor?.name ?? "System",
        createdAt: dayjs().subtract(i, "day").toDate(),
      },
    });
  }
}

async function upsertSettings() {
  const defaults = [
    { category: "general", key: "general.siteName", label: "Site Name", value: "Excilling LMS" },
    { category: "general", key: "general.supportEmail", label: "Support Email", value: "support@excilling.com" },
    { category: "general", key: "general.maintenanceMode", label: "Maintenance Mode", value: false },
    { category: "seo", key: "seo.titleTemplate", label: "Meta Title Template", value: "{course_title} | Excilling Education" },
    {
      category: "seo",
      key: "seo.description",
      label: "Meta Description",
      value:
        "Empower your team with world-class online learning. Excilling LMS provides high-performance educational tools for modern enterprises.",
    },
  ];
  for (const setting of defaults) {
    await prisma.platformSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value as never, label: setting.label, category: setting.category },
      create: { key: setting.key, value: setting.value as never, label: setting.label, category: setting.category },
    });
  }
}

async function main() {
  console.log("Seeding roles & permissions...");
  await upsertPermissions();
  await upsertRoles();
  await connectRolePermissions();

  console.log("Seeding admin user...");
  await upsertAdmin();

  console.log("Seeding categories...");
  await upsertCategories();

  console.log("Seeding platform settings...");
  await upsertSettings();

  console.log("Seeding people, courses and engagement data...");
  await seedPeopleAndCourses();

  console.log("✓ Seed complete");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
