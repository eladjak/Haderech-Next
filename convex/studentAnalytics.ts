import { query, type QueryCtx } from "./_generated/server";
import { requireCourseContentAccess } from "./lib/authGuard";
import { computeCourseCompletion } from "./lib/courseProgressPolicy";
import { getIsraelDayOfWeek } from "./lib/israelDate";

// ==========================================
// Student Analytics - Phase 39
// Aggregated overview for the student dashboard
// ==========================================

// Helper: resolve user from auth identity
async function resolveUser(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;

  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .unique();

  return user ? { user, identity } : null;
}

export const getStudentOverview = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return null;

    // Enrollments
    const enrollments = await ctx.db
      .query("enrollments")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    // Progress
    const progress = await ctx.db
      .query("progress")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const completedLessons = progress.filter((p) => p.completed).length;
    const totalWatchTime = progress.reduce(
      (sum, p) => sum + (p.watchTimeSeconds || 0),
      0
    );

    // Certificates
    const certificates = await ctx.db
      .query("certificates")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    // Chat sessions (userId is Clerk subject string)
    const allChatSessions = await ctx.db
      .query("chatSessions")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .collect();

    // Simulator sessions (userId is Clerk subject string)
    const allSimSessions = await ctx.db
      .query("simulatorSessions")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .collect();

    // Weekly activity (last 7 days progress entries)
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const dayNames = [
      "ראשון",
      "שני",
      "שלישי",
      "רביעי",
      "חמישי",
      "שישי",
      "שבת",
    ];
    const weeklyActivity: Record<string, number> = {};
    for (let i = 0; i < 7; i++) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const day = dayNames[getIsraelDayOfWeek(date)] ?? "";
      weeklyActivity[day] = 0;
    }
    for (const p of progress) {
      if (p.lastWatchedAt > weekAgo) {
        const date = new Date(p.lastWatchedAt);
        const day = dayNames[getIsraelDayOfWeek(date)] ?? "";
        if (weeklyActivity[day] !== undefined) {
          weeklyActivity[day]++;
        }
      }
    }

    // Current course progress
    const courseProgress = [];
    for (const enrollment of enrollments) {
      const course = await ctx.db.get(enrollment.courseId);
      if (!course) continue;

      const lessons = await ctx.db
        .query("lessons")
        .withIndex("by_course", (q) => q.eq("courseId", course._id))
        .collect();

      const courseP = progress.filter((p) => p.courseId === course._id);
      const completed = courseP.filter((p) => p.completed).length;
      const percent =
        lessons.length > 0
          ? Math.round((completed / lessons.length) * 100)
          : 0;

      courseProgress.push({
        courseId: course._id,
        title: course.title,
        totalLessons: lessons.length,
        completedLessons: completed,
        percent,
        lastActivity: Math.max(...courseP.map((p) => p.lastWatchedAt), 0),
      });
    }

    // Total lessons across all courses
    let totalLessonsCount = 0;
    for (const enrollment of enrollments) {
      const lessons = await ctx.db
        .query("lessons")
        .withIndex("by_course", (q) => q.eq("courseId", enrollment.courseId))
        .collect();
      totalLessonsCount += lessons.length;
    }

    return {
      enrollments: enrollments.length,
      completedLessons,
      totalLessons: totalLessonsCount,
      totalWatchTime,
      certificateCount: certificates.length,
      chatSessionCount: allChatSessions.length,
      simSessionCount: allSimSessions.length,
      weeklyActivity,
      courseProgress: courseProgress.sort(
        (a, b) => b.lastActivity - a.lastActivity
      ),
    };
  },
});

// ==========================================
// Continue Learning - auth-based
// Returns the most recent in-progress course + next lesson
// ==========================================

export const getContinueLearning = query({
  args: {},
  handler: async (ctx) => {
    const resolved = await resolveUser(ctx);
    if (!resolved) return null;
    const { user } = resolved;

    const enrollments = await ctx.db
      .query("enrollments")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    if (enrollments.length === 0) return null;

    const candidates = [];

    for (const enrollment of enrollments) {
      try {
        await requireCourseContentAccess(ctx, enrollment.courseId);
      } catch {
        continue;
      }
      const course = await ctx.db.get(enrollment.courseId);
      if (!course || (!course.published && user.role !== "admin")) continue;

      const lessons = await ctx.db
        .query("lessons")
        .withIndex("by_course_order", (q) =>
          q.eq("courseId", enrollment.courseId)
        )
        .order("asc")
        .collect();

      const progress = await ctx.db
        .query("progress")
        .withIndex("by_user_course", (q) =>
          q.eq("userId", user._id).eq("courseId", enrollment.courseId)
        )
        .collect();

      const {
        coreLessons: publishedLessons,
        completedCoreIds: completedIds,
        percent,
        hasActivity,
      } = computeCourseCompletion(lessons, progress);
      if (publishedLessons.length === 0) continue;

      // Skip fully completed courses
      if (percent >= 100) continue;

      const nextLesson = publishedLessons.find(
        (lesson) => !completedIds.has(lesson._id)
      );
      if (!nextLesson) continue;

      const lastActivity =
        progress.length > 0
          ? Math.max(
              ...progress.map((progressEntry) => progressEntry.lastWatchedAt)
            )
          : enrollment.enrolledAt;

      candidates.push({
        courseId: enrollment.courseId as string,
        courseName: course.title,
        lastLesson: {
          _id: nextLesson._id as string,
          title: nextLesson.title,
        },
        progressPercent: percent,
        lastActivity,
        hasActivity,
      });
    }

    if (candidates.length === 0) return null;

    // Prefer courses with any watch/completion activity over untouched enrollments
    const inProgress = candidates
      .filter((c) => c.progressPercent > 0 || c.hasActivity)
      .sort((a, b) => b.lastActivity - a.lastActivity);

    const notStarted = candidates
      .filter((c) => c.progressPercent === 0 && !c.hasActivity)
      .sort((a, b) => b.lastActivity - a.lastActivity);

    const chosen = inProgress.length > 0 ? inProgress[0] : notStarted[0];
    if (!chosen) return null;
    return {
      courseId: chosen.courseId,
      courseName: chosen.courseName,
      lastLesson: chosen.lastLesson,
      progressPercent: chosen.progressPercent,
      lastActivity: chosen.lastActivity,
    };
  },
});

// ==========================================
// Weekly Goal - auth-based
// Returns weekly learning stats + streak
// ==========================================

export const getWeeklyGoal = query({
  args: {},
  handler: async (ctx) => {
    const resolved = await resolveUser(ctx);
    if (!resolved) return null;
    const { user } = resolved;

    // User's weekly goal from preferences (default: 5 hours)
    const weeklyGoalHours = user.preferences?.learning?.weeklyGoal ?? 5;

    // Progress entries from the last 7 days
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const allProgress = await ctx.db
      .query("progress")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    // Sum watch time this week
    let weeklyWatchTimeSeconds = 0;
    const activeDaysSet = new Set<string>();

    for (const p of allProgress) {
      if (p.lastWatchedAt > weekAgo) {
        weeklyWatchTimeSeconds += p.watchTimeSeconds || 0;
        const date = new Date(p.lastWatchedAt);
        activeDaysSet.add(
          `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
        );
      }
    }

    const weeklyHoursLearned = Math.round((weeklyWatchTimeSeconds / 3600) * 10) / 10;
    const goalPercent = weeklyGoalHours > 0
      ? Math.min(Math.round((weeklyHoursLearned / weeklyGoalHours) * 100), 100)
      : 0;

    // Streak calculation
    const allActiveDays = new Set<string>();
    for (const p of allProgress) {
      const date = new Date(p.lastWatchedAt);
      allActiveDays.add(
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
      );
    }

    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const yesterday = new Date(today.getTime() - 86400000);
    const yesterdayKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;

    let currentStreak = 0;
    const isActiveToday = allActiveDays.has(todayKey);
    const isActiveYesterday = allActiveDays.has(yesterdayKey);

    if (isActiveToday || isActiveYesterday) {
      currentStreak = 1;
      const checkDate = isActiveToday ? today : yesterday;
      for (let i = 1; i <= allActiveDays.size; i++) {
        const prevDate = new Date(checkDate.getTime() - 86400000 * i);
        const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}-${String(prevDate.getDate()).padStart(2, "0")}`;
        if (allActiveDays.has(prevKey)) {
          currentStreak++;
        } else {
          break;
        }
      }
    }

    return {
      weeklyGoalHours,
      weeklyHoursLearned,
      goalPercent,
      activeDaysThisWeek: activeDaysSet.size,
      currentStreak,
    };
  },
});

// ==========================================
// Recommended Courses - auth-based
// Returns published courses the user is NOT enrolled in
// ==========================================

export const getRecommendedCourses = query({
  args: {},
  handler: async (ctx) => {
    const resolved = await resolveUser(ctx);
    if (!resolved) return null;
    const { user } = resolved;

    const enrollments = await ctx.db
      .query("enrollments")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    const enrolledCourseIds = new Set(
      enrollments.map((enrollment) => enrollment.courseId)
    );

    const allCourses = await ctx.db
      .query("courses")
      .withIndex("by_published", (q) => q.eq("published", true))
      .order("asc")
      .collect();

    const recommended = [];

    for (const course of allCourses) {
      if (enrolledCourseIds.has(course._id)) continue;

      const lessons = await ctx.db
        .query("lessons")
        .withIndex("by_course", (q) => q.eq("courseId", course._id))
        .collect();
      const publishedLessons = lessons.filter((lesson) => lesson.published);

      recommended.push({
        _id: course._id as string,
        title: course.title,
        description: course.description,
        imageUrl: course.imageUrl ?? null,
        lessonCount: publishedLessons.length,
        level: course.level ?? null,
        category: course.category ?? null,
        estimatedHours: course.estimatedHours ?? null,
      });

      if (recommended.length >= 3) break;
    }

    return recommended;
  },
});
