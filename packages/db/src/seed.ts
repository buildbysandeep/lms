import "./env-bootstrap.js";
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
} from "../../../apps/api/src/lib/constants.js";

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
      "marketing.manage",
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

async function upsertDemoTeacher() {
  const email = (process.env.SEED_TEACHER_EMAIL ?? "teacher@excilling.lms").toLowerCase();
  const name = process.env.SEED_TEACHER_NAME ?? "Dr. Sarah Thompson";
  const password = process.env.SEED_TEACHER_PASSWORD ?? "teacher12345";
  const hash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      kind: "TEACHER",
      status: "ACTIVE",
      passwordHash: hash,
      bio: "Senior UX/UI designer and creative strategist with 12+ years shipping product-grade interfaces.",
      location: "New York, US",
    },
    create: {
      email,
      name,
      kind: "TEACHER",
      status: "ACTIVE",
      passwordHash: hash,
      bio: "Senior UX/UI designer and creative strategist with 12+ years shipping product-grade interfaces.",
      location: "New York, US",
      avatarUrl:
        "https://api.dicebear.com/7.x/initials/svg?seed=Sarah+Thompson&backgroundColor=004ac6&textColor=ffffff",
    },
  });

  await prisma.teacherProfile.upsert({
    where: { userId: user.id },
    update: {
      headline: "Senior UX/UI Designer & Creative Strategist",
      expertise: "Design Systems, Typography, UX Research",
      verificationStatus: "VERIFIED",
      sharePercent: 80,
      totalEarningsCents: 14290000,
      totalPayoutsCents: 12800000,
      monthlyGrowthPct: 12,
      rating: 4.9,
      contributorTier: "Curator",
      availableBalanceCents: 1428050,
      pendingBalanceCents: 612500,
      nextPayoutAt: dayjs().add(4, "day").toDate(),
      payoutIntervalDays: 14,
      payoutMethodLabel: "Bank Transfer",
      payoutAccountLast4: "4492",
      linkedInUrl: "https://linkedin.com/in/sarah-thompson",
      websiteUrl: "https://sarahthompson.design",
      youtubeUrl: "https://youtube.com/@sarahthompson",
      twitterHandle: "@sarah_designs",
      profileCompleteness: 85,
    },
    create: {
      userId: user.id,
      headline: "Senior UX/UI Designer & Creative Strategist",
      expertise: "Design Systems, Typography, UX Research",
      verificationStatus: "VERIFIED",
      sharePercent: 80,
      totalEarningsCents: 14290000,
      totalPayoutsCents: 12800000,
      monthlyGrowthPct: 12,
      rating: 4.9,
      contributorTier: "Curator",
      availableBalanceCents: 1428050,
      pendingBalanceCents: 612500,
      nextPayoutAt: dayjs().add(4, "day").toDate(),
      payoutIntervalDays: 14,
      payoutMethodLabel: "Bank Transfer",
      payoutAccountLast4: "4492",
      linkedInUrl: "https://linkedin.com/in/sarah-thompson",
      websiteUrl: "https://sarahthompson.design",
      youtubeUrl: "https://youtube.com/@sarahthompson",
      twitterHandle: "@sarah_designs",
      profileCompleteness: 85,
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

async function seedTeacherContent() {
  const email = (process.env.SEED_TEACHER_EMAIL ?? "teacher@excilling.lms").toLowerCase();
  const teacherUser = await prisma.user.findUnique({
    where: { email },
    include: { teacherProfile: true },
  });
  if (!teacherUser?.teacherProfile) return;
  const profileId = teacherUser.teacherProfile.id;

  const designCat = await prisma.category.findUnique({ where: { slug: "design" } });
  const devCat = await prisma.category.findUnique({ where: { slug: "development" } });
  if (!designCat || !devCat) return;

  const coursesSpec = [
    {
      slug: "mastering-minimalist-ui",
      title: "Mastering Minimalist UI",
      subtitle: "Craft beautiful, focused interfaces with less.",
      description:
        "A hands-on program where you'll build a cohesive minimalist design system from scratch, covering type, color, rhythm, and motion.",
      thumbnailUrl:
        "https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=1280&q=80",
      tagLine: "Masterclass 2024",
      priceCents: 14900,
      categoryId: designCat.id,
      status: "PUBLISHED" as const,
      featured: true,
      modules: 6,
      hours: 9.5,
      students: 1248,
      rating: 4.9,
      totalReviews: 342,
    },
    {
      slug: "typography-for-modern-web",
      title: "Typography for Modern Web",
      subtitle: "Set type that feels inevitable.",
      description:
        "A focused course on web typography — from pairing and scale to variable fonts and performance.",
      thumbnailUrl:
        "https://images.unsplash.com/photo-1499914485622-a88fac536970?w=1280&q=80",
      tagLine: "Draft",
      priceCents: 0,
      categoryId: designCat.id,
      status: "DRAFT" as const,
      featured: false,
      modules: 0,
      hours: 0,
      students: 0,
      rating: 0,
      totalReviews: 0,
    },
    {
      slug: "advanced-digital-composition",
      title: "Advanced Digital Composition",
      subtitle: "Visual systems for high-impact layouts",
      description:
        "Go beyond the basics of layout: explore grids, rhythm, focal hierarchy and the invisible structure of great interfaces.",
      thumbnailUrl:
        "https://images.unsplash.com/photo-1559028012-481c04fa702d?w=1280&q=80",
      tagLine: "Masterclass 2024",
      priceCents: 19900,
      categoryId: designCat.id,
      status: "PENDING_REVIEW" as const,
      featured: false,
      modules: 4,
      hours: 7,
      students: 124,
      rating: 4.7,
      totalReviews: 48,
    },
  ];

  const courseIds: Record<string, string> = {};
  for (const c of coursesSpec) {
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      update: {
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        thumbnailUrl: c.thumbnailUrl,
        tagLine: c.tagLine,
        priceCents: c.priceCents,
        categoryId: c.categoryId,
        status: c.status,
        isFeatured: c.featured,
        totalModules: c.modules,
        totalHours: c.hours,
        totalStudents: c.students,
        avgRating: c.rating,
        totalReviews: c.totalReviews,
        instructorId: profileId,
        publishedAt: c.status === "PUBLISHED" ? dayjs().subtract(2, "month").toDate() : null,
        lastContentEditAt: dayjs().subtract(Math.floor(Math.random() * 72), "hour").toDate(),
      },
      create: {
        slug: c.slug,
        title: c.title,
        subtitle: c.subtitle,
        description: c.description,
        thumbnailUrl: c.thumbnailUrl,
        tagLine: c.tagLine,
        priceCents: c.priceCents,
        categoryId: c.categoryId,
        status: c.status,
        isFeatured: c.featured,
        totalModules: c.modules,
        totalHours: c.hours,
        totalStudents: c.students,
        avgRating: c.rating,
        totalReviews: c.totalReviews,
        instructorId: profileId,
        publishedAt: c.status === "PUBLISHED" ? dayjs().subtract(2, "month").toDate() : null,
        lastContentEditAt: dayjs().subtract(Math.floor(Math.random() * 72), "hour").toDate(),
      },
    });
    courseIds[c.slug] = course.id;
  }

  const masterCourseId = courseIds["mastering-minimalist-ui"];
  const compositionCourseId = courseIds["advanced-digital-composition"];

  const modulesSpec = [
    {
      courseId: masterCourseId,
      title: "Module 1: Foundations of Color Theory",
      order: 0,
      durationMins: 45,
      lessons: [
        { title: "Color Fundamentals", type: "VIDEO" as const, duration: 12, published: true },
        { title: "Contrast & Accessibility", type: "READING" as const, duration: 10, published: true },
        { title: "Quiz: Color Systems", type: "QUIZ" as const, duration: 8, published: true },
      ],
    },
    {
      courseId: masterCourseId,
      title: "Module 2: Typographic Rhythm",
      order: 1,
      durationMins: 60,
      lessons: [
        { title: "Baseline Grids in Practice", type: "VIDEO" as const, duration: 18, published: true },
        { title: "Pairing Fonts with Intent", type: "READING" as const, duration: 12, published: false },
      ],
    },
    {
      courseId: masterCourseId,
      title: "Module 3: Systems Thinking",
      order: 2,
      durationMins: 75,
      lessons: [
        { title: "Design Tokens Explained", type: "VIDEO" as const, duration: 22, published: false },
        { title: "Building Your First Token Library", type: "ASSIGNMENT" as const, duration: 30, published: false },
      ],
    },
    {
      courseId: compositionCourseId,
      title: "Module 1: Grids & Hierarchy",
      order: 0,
      durationMins: 50,
      lessons: [
        { title: "Module Anatomy", type: "VIDEO" as const, duration: 15, published: true },
        { title: "Quiz: Layout Principles", type: "QUIZ" as const, duration: 10, published: true },
      ],
    },
    {
      courseId: compositionCourseId,
      title: "Module 2: Composition Patterns",
      order: 1,
      durationMins: 40,
      lessons: [
        { title: "Breaking the Grid", type: "VIDEO" as const, duration: 20, published: false },
      ],
    },
    {
      courseId: compositionCourseId,
      title: "Module 3: Advanced Layering",
      order: 2,
      durationMins: 0,
      lessons: [],
    },
  ];

  for (const m of modulesSpec) {
    const existing = await prisma.courseModule.findFirst({
      where: { courseId: m.courseId, title: m.title },
    });
    const mod = existing
      ? await prisma.courseModule.update({
          where: { id: existing.id },
          data: { order: m.order, durationMins: m.durationMins },
        })
      : await prisma.courseModule.create({
          data: {
            courseId: m.courseId,
            title: m.title,
            order: m.order,
            durationMins: m.durationMins,
          },
        });

    for (let i = 0; i < m.lessons.length; i++) {
      const l = m.lessons[i];
      const existingLesson = await prisma.courseLesson.findFirst({
        where: { moduleId: mod.id, title: l.title },
      });
      const baseData = {
        moduleId: mod.id,
        title: l.title,
        order: i,
        durationMins: l.duration,
        lessonType: l.type,
        contentType: l.type.toLowerCase(),
        isPublished: l.published,
        publishedAt: l.published ? dayjs().subtract(2, "week").toDate() : null,
      };
      if (existingLesson) {
        await prisma.courseLesson.update({ where: { id: existingLesson.id }, data: baseData });
      } else {
        await prisma.courseLesson.create({ data: baseData });
      }
    }
  }

  const annSpec = [
    {
      courseId: masterCourseId,
      title: "Module 4: React Performance Optimization Guide",
      body: "Hey everyone! I've just uploaded a comprehensive PDF covering our advanced performance techniques. Please review it before Wednesday's live session.",
      status: "SENT" as const,
      sentAt: dayjs().subtract(3, "day").hour(9).minute(15).toDate(),
      opens: 1406,
      clicks: 812,
      reach: 1482,
    },
    {
      courseId: masterCourseId,
      title: "Final Project Briefing",
      body: "A live briefing for the capstone project. Bring your work-in-progress Figma files.",
      status: "SCHEDULED" as const,
      scheduledAt: dayjs().add(6, "day").hour(17).toDate(),
      opens: 0,
      clicks: 0,
      reach: 1248,
    },
    {
      courseId: masterCourseId,
      title: "Mid-term Feedback Loop",
      body: "Draft: gather feedback on Week 3 exercises before Friday.",
      status: "DRAFT" as const,
      opens: 0,
      clicks: 0,
      reach: 0,
    },
  ];

  for (const a of annSpec) {
    const existing = await prisma.courseAnnouncement.findFirst({
      where: { courseId: a.courseId, title: a.title },
    });
    if (existing) {
      await prisma.courseAnnouncement.update({
        where: { id: existing.id },
        data: { body: a.body, status: a.status, sentAt: a.sentAt ?? null, scheduledAt: a.scheduledAt ?? null, opens: a.opens, clicks: a.clicks, reach: a.reach },
      });
    } else {
      await prisma.courseAnnouncement.create({
        data: {
          courseId: a.courseId,
          title: a.title,
          body: a.body,
          status: a.status,
          sentAt: a.sentAt ?? null,
          scheduledAt: a.scheduledAt ?? null,
          opens: a.opens,
          clicks: a.clicks,
          reach: a.reach,
          authorId: teacherUser.id,
        },
      });
    }
  }

  const studentProfiles = await prisma.studentProfile.findMany({
    include: { user: true },
    take: 5,
  });
  if (studentProfiles.length) {
    for (const sp of studentProfiles) {
      for (const courseId of [masterCourseId, compositionCourseId]) {
        await prisma.enrollment.upsert({
          where: { studentId_courseId: { studentId: sp.id, courseId } },
          update: {},
          create: {
            studentId: sp.id,
            courseId,
            progressPercent: Math.floor(Math.random() * 95) + 5,
            completedUnits: Math.floor(Math.random() * 8),
            totalUnits: 12,
            lastAccessedAt: dayjs().subtract(Math.floor(Math.random() * 5), "day").toDate(),
          },
        });
      }
    }

    const first = studentProfiles[0];
    const second = studentProfiles[1] ?? first;

    const thread1 = await prisma.qnAThread.findFirst({
      where: { courseId: masterCourseId, title: { contains: "Module 3" } },
    });
    const createThread1 = thread1
      ? thread1
      : await prisma.qnAThread.create({
          data: {
            courseId: masterCourseId,
            authorId: first.user.id,
            title: "Question about Module 3: Advanced Layering",
            body: "Hi! I'm struggling with the depth mapping in the final exercise. Could you clarify when to use soft light vs multiply blending?",
            status: "OPEN",
            moduleHint: "Module 3: Advanced Layering",
            lastActivityAt: dayjs().subtract(2, "hour").toDate(),
          },
        });

    const msgCount = await prisma.qnAMessage.count({ where: { threadId: createThread1.id } });
    if (msgCount === 0) {
      await prisma.qnAMessage.createMany({
        data: [
          {
            threadId: createThread1.id,
            authorId: first.user.id,
            authorKind: "STUDENT",
            body: "I'm struggling with the depth mapping in the final exercise. Could you clarify when to use soft light vs multiply blending?",
            createdAt: dayjs().subtract(3, "hour").toDate(),
          },
          {
            threadId: createThread1.id,
            authorId: second.user.id,
            authorKind: "STUDENT",
            body: "Same here — I hit this wall yesterday. Any pointers?",
            createdAt: dayjs().subtract(2, "hour").toDate(),
          },
        ],
      });
    }

    const reviewsSpec = [
      {
        courseId: masterCourseId,
        studentId: first.id,
        rating: 5,
        comment:
          "The architectural clarity of this course is unmatched. Sarah's ability to deconstruct complex systems is phenomenal.",
        teacherResponse:
          "Thank you Sarah! Your final project was a great example of this clarity in action.",
        respondedAt: dayjs().subtract(2, "day").toDate(),
        helpfulCount: 24,
      },
      {
        courseId: masterCourseId,
        studentId: second.id,
        rating: 4,
        comment:
          "Deep dive into system architecture. Loved the last two modules — would love more live Q&A.",
        helpfulCount: 8,
      },
    ];

    for (const r of reviewsSpec) {
      await prisma.review.upsert({
        where: { courseId_studentId: { courseId: r.courseId, studentId: r.studentId } },
        update: {
          rating: r.rating,
          comment: r.comment,
          status: "APPROVED",
          teacherResponse: r.teacherResponse ?? null,
          respondedAt: r.respondedAt ?? null,
          helpfulCount: r.helpfulCount,
        },
        create: {
          courseId: r.courseId,
          studentId: r.studentId,
          rating: r.rating,
          comment: r.comment,
          status: "APPROVED",
          teacherResponse: r.teacherResponse ?? null,
          respondedAt: r.respondedAt ?? null,
          helpfulCount: r.helpfulCount,
        },
      });
    }
  }

  const priorPayoutCount = await prisma.payout.count({
    where: { teacherId: profileId, publicReference: { not: null } },
  });
  if (priorPayoutCount < 3) {
    const periods = [
      { ref: "PL-90281", start: dayjs().subtract(6, "week"), end: dayjs().subtract(4, "week"), amount: 812400, status: "PAID" as const },
      { ref: "PL-90115", start: dayjs().subtract(10, "week"), end: dayjs().subtract(8, "week"), amount: 745000, status: "PAID" as const },
      { ref: "PL-90044", start: dayjs().subtract(2, "week"), end: dayjs(), amount: 612500, status: "PENDING" as const },
    ];
    for (const p of periods) {
      await prisma.payout.create({
        data: {
          teacherId: profileId,
          amountCents: p.amount,
          status: p.status,
          method: "BANK_TRANSFER",
          publicReference: p.ref,
          periodStart: p.start.toDate(),
          periodEnd: p.end.toDate(),
          requestedAt: p.end.toDate(),
          processedAt: p.status === "PAID" ? p.end.add(2, "day").toDate() : null,
        },
      });
    }
  }
}

async function seedStudentContent() {
  const email = (process.env.SEED_STUDENT_EMAIL ?? "student@excilling.lms").toLowerCase();
  const name = process.env.SEED_STUDENT_NAME ?? "Alex Rivers";
  const password = process.env.SEED_STUDENT_PASSWORD ?? "student12345";
  const hash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      kind: "STUDENT",
      status: "ACTIVE",
      passwordHash: hash,
      location: "San Francisco, US",
      bio: "Curious learner building product & design fluency.",
    },
    create: {
      email,
      name,
      kind: "STUDENT",
      status: "ACTIVE",
      passwordHash: hash,
      location: "San Francisco, US",
      bio: "Curious learner building product & design fluency.",
      avatarUrl:
        "https://api.dicebear.com/7.x/initials/svg?seed=Alex+Rivers&backgroundColor=004ac6&textColor=ffffff",
    },
  });

  const profile = await prisma.studentProfile.upsert({
    where: { userId: user.id },
    update: {
      headline: "Product designer in training",
      totalXP: 3480,
      weeklyXP: 540,
      weeklyGoalXP: 1200,
      streakDays: 7,
      longestStreak: 14,
      lastActivityDate: dayjs().subtract(1, "day").toDate(),
      timezone: "America/Los_Angeles",
      language: "en",
      subscriptionTier: "PREMIUM",
      subscriptionRenewsAt: dayjs().add(22, "day").toDate(),
    },
    create: {
      userId: user.id,
      headline: "Product designer in training",
      totalXP: 3480,
      weeklyXP: 540,
      weeklyGoalXP: 1200,
      streakDays: 7,
      longestStreak: 14,
      lastActivityDate: dayjs().subtract(1, "day").toDate(),
      timezone: "America/Los_Angeles",
      language: "en",
      subscriptionTier: "PREMIUM",
      subscriptionRenewsAt: dayjs().add(22, "day").toDate(),
    },
  });

  // Enrich published courses with student-facing metadata
  const published = await prisma.course.findMany({ where: { status: "PUBLISHED" } });
  for (let i = 0; i < published.length; i++) {
    const c = published[i];
    await prisma.course.update({
      where: { id: c.id },
      data: {
        level: ["BEGINNER", "INTERMEDIATE", "ADVANCED"][i % 3],
        language: "English",
        isBestseller: i < 2,
        subtitle: c.subtitle ?? "A hands-on learning experience.",
        thumbnailUrl:
          c.thumbnailUrl ??
          `https://images.unsplash.com/photo-${[
            "1507238691740-187a5b1d37b8",
            "1499914485622-a88fac536970",
            "1559028012-481c04fa702d",
            "1517245386807-bb43f82c33c4",
            "1497015289639-54688650d173",
          ][i % 5]}?w=1280&q=80`,
      },
    });
  }

  // Enroll demo student in 3 courses
  const enrollCourses = published.slice(0, 3);
  for (let i = 0; i < enrollCourses.length; i++) {
    const course = enrollCourses[i];
    const progress = [68, 25, 92][i] ?? 10;
    const status = progress >= 100 ? "COMPLETED" : "ACTIVE";
    await prisma.enrollment.upsert({
      where: { studentId_courseId: { studentId: profile.id, courseId: course.id } },
      update: {
        progressPercent: progress,
        status,
        lastAccessedAt: dayjs().subtract(i, "day").toDate(),
        completedAt: status === "COMPLETED" ? dayjs().subtract(2, "day").toDate() : null,
      },
      create: {
        studentId: profile.id,
        courseId: course.id,
        status,
        progressPercent: progress,
        completedUnits: Math.floor((progress / 100) * 12),
        totalUnits: 12,
        lastAccessedAt: dayjs().subtract(i, "day").toDate(),
        completedAt: status === "COMPLETED" ? dayjs().subtract(2, "day").toDate() : null,
      },
    });

    await prisma.purchase.upsert({
      where: { transactionId: `SEED-STU-${course.id.slice(0, 6)}` },
      update: {},
      create: {
        transactionId: `SEED-STU-${course.id.slice(0, 6)}`,
        invoiceNumber: `INV-${new Date().getFullYear()}-${1000 + i}`,
        studentId: profile.id,
        courseId: course.id,
        productName: course.title,
        amountCents: course.priceCents,
        status: "COMPLETED",
        paymentBrand: i % 2 === 0 ? "Visa" : "Mastercard",
        paymentLast4: ["4242", "5555", "0001"][i] ?? "4242",
        createdAt: dayjs().subtract(i * 14 + 3, "day").toDate(),
      },
    });
  }

  // Wishlist: up to 3 other courses
  const others = published.slice(3, 6);
  for (const c of others) {
    const existing = await prisma.wishlistItem.findUnique({
      where: { studentId_courseId: { studentId: profile.id, courseId: c.id } },
    });
    if (!existing) {
      await prisma.wishlistItem.create({ data: { studentId: profile.id, courseId: c.id } });
    }
  }

  // Add activity events
  const priorEvents = await prisma.activityEvent.count({ where: { studentId: profile.id } });
  if (priorEvents === 0 && enrollCourses[0]) {
    await prisma.activityEvent.createMany({
      data: [
        {
          studentId: profile.id,
          type: "LESSON_COMPLETED",
          title: `Completed a lesson in ${enrollCourses[0].title}`,
          createdAt: dayjs().subtract(1, "day").toDate(),
        },
        {
          studentId: profile.id,
          type: "COURSE_ENROLLED",
          title: `Enrolled in ${enrollCourses[1]?.title ?? enrollCourses[0].title}`,
          createdAt: dayjs().subtract(3, "day").toDate(),
        },
      ],
    });
  }

  // Certificate for any completed courses
  const completed = await prisma.enrollment.findMany({
    where: { studentId: profile.id, status: "COMPLETED" },
    include: { course: true },
  });
  for (const e of completed) {
    const already = await prisma.certificate.findUnique({
      where: { studentId_courseId: { studentId: profile.id, courseId: e.courseId } },
    });
    if (already) continue;
    await prisma.certificate.create({
      data: {
        studentId: profile.id,
        courseId: e.courseId,
        certificateNumber: `EX-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000) + 1000}`,
        title: `Certificate in ${e.course.title}`,
        skills: ["Design Thinking", "Systems", "UX Research"],
        shareUrl: null,
        pdfUrl: null,
        credentialHash: `hash-${e.courseId.slice(0, 8)}`,
      },
    });
  }

  // Payment methods
  const pmCount = await prisma.paymentMethod.count({ where: { studentId: profile.id } });
  if (pmCount === 0) {
    await prisma.paymentMethod.createMany({
      data: [
        {
          studentId: profile.id,
          brand: "Visa",
          last4: "4242",
          expMonth: 9,
          expYear: 2028,
          holderName: name,
          isDefault: true,
        },
        {
          studentId: profile.id,
          brand: "Mastercard",
          last4: "5555",
          expMonth: 2,
          expYear: 2027,
          holderName: name,
          isDefault: false,
        },
      ],
    });
  }

  // Help articles
  const helpArticles = [
    {
      slug: "getting-started-excelling",
      title: "Getting Started with Excelling",
      category: "Getting Started",
      summary: "Create an account, complete your profile, and start learning in under 5 minutes.",
      body:
        "Welcome to Excelling! This guide walks you through creating your account, browsing the catalog, enrolling in your first course, and tracking progress.",
      isPopular: true,
      views: 4210,
    },
    {
      slug: "billing-and-refunds",
      title: "Billing, Refunds & Invoices",
      category: "Billing",
      summary: "Learn about pricing, refund windows, and how to download invoices.",
      body:
        "All paid courses come with a 14-day refund window. You can view invoices and request refunds from your Purchase History.",
      isPopular: true,
      views: 2890,
    },
    {
      slug: "certificates-explained",
      title: "Certificates & Credentials",
      category: "Certificates",
      summary: "Everything about earning, sharing, and verifying certificates.",
      body: "Certificates are issued automatically when you complete 100% of a course.",
      isPopular: true,
      views: 1780,
    },
    {
      slug: "download-mobile-app",
      title: "Using the Excelling Mobile App",
      category: "Mobile",
      summary: "Download, offline downloads, and continuous playback across devices.",
      body: "Our mobile app is available on iOS and Android. You can download lessons for offline viewing.",
      views: 940,
    },
    {
      slug: "password-security",
      title: "Managing Password & Account Security",
      category: "Account",
      summary: "Change your password, enable 2FA, and secure your account.",
      body: "Keep your account secure by enabling two-factor authentication and rotating passwords regularly.",
      views: 650,
    },
  ];

  for (const a of helpArticles) {
    await prisma.helpArticle.upsert({
      where: { slug: a.slug },
      update: a,
      create: a,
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
    { category: "media", key: "media.useStream", label: "Use Cloudflare Stream", value: false },
    { category: "media", key: "media.useAvScan", label: "Use Antivirus Scanning", value: false },
  ];
  for (const setting of defaults) {
    await prisma.platformSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value as never, label: setting.label, category: setting.category },
      create: { key: setting.key, value: setting.value as never, label: setting.label, category: setting.category },
    });
  }
}

async function seedMarketingCms() {
  const featuredCourse = await prisma.course.findFirst({
    where: { status: "PUBLISHED", isFeatured: true },
    orderBy: { updatedAt: "desc" },
  });
  if (featuredCourse) {
    await prisma.homepageHeroCourse.deleteMany();
    await prisma.homepageHeroCourse.create({ data: { courseId: featuredCourse.id } });
    await prisma.course.update({
      where: { id: featuredCourse.id },
      data: {
        learningOutcomes: [
          "Apply industry-standard design patterns to real products",
          "Build scalable component libraries with clear documentation",
          "Collaborate effectively with engineering teams on handoff",
        ],
      },
    });
  }

  const secondPublished = await prisma.course.findFirst({
    where: { status: "PUBLISHED", id: featuredCourse ? { not: featuredCourse.id } : undefined },
    orderBy: { totalStudents: "desc" },
  });
  if (secondPublished) {
    await prisma.course.update({
      where: { id: secondPublished.id },
      data: {
        learningOutcomes: [
          "Understand core concepts through hands-on exercises",
          "Complete a portfolio-ready capstone project",
        ],
      },
    });
  }

  const instructors = await prisma.teacherProfile.findMany({
    where: { verificationStatus: "VERIFIED", profilePublic: true, publicDisabled: false },
    orderBy: { totalEarningsCents: "desc" },
    take: 2,
  });
  await prisma.homepageInstructorSpotlight.deleteMany();
  if (instructors.length > 0) {
    await prisma.homepageInstructorSpotlight.createMany({
      data: instructors.map((t, index) => ({
        teacherProfileId: t.id,
        sortOrder: index,
      })),
    });
  }

  const reviews = await prisma.review.findMany({
    where: { status: "APPROVED", comment: { not: null } },
    orderBy: { helpfulCount: "desc" },
    take: 2,
  });
  await prisma.homepageReviewSpotlight.deleteMany();
  if (reviews.length > 0) {
    await prisma.homepageReviewSpotlight.createMany({
      data: reviews.map((r, index) => ({
        reviewId: r.id,
        sortOrder: index,
      })),
    });
  }
}

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_PRISMA_SEED !== "true") {
    console.error("Refusing prisma seed in production (set ALLOW_PRISMA_SEED=true to override).");
    process.exit(1);
  }

  console.log("Seeding roles & permissions...");
  await upsertPermissions();
  await upsertRoles();
  await connectRolePermissions();

  console.log("Seeding admin user...");
  await upsertAdmin();

  // console.log("Seeding demo teacher...");
  // await upsertDemoTeacher();

  // console.log("Seeding categories...");
  // await upsertCategories();

  // console.log("Seeding platform settings...");
  // await upsertSettings();

  // console.log("Seeding people, courses and engagement data...");
  // await seedPeopleAndCourses();

  // console.log("Seeding teacher courses, curriculum, reviews, Q&A, payouts...");
  // await seedTeacherContent();

  // console.log("Seeding student content (profile, enrollments, wishlist, certificates, help)...");
  // await seedStudentContent();

  // console.log("Seeding marketing CMS picks and learning outcomes...");
  // await seedMarketingCms();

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
