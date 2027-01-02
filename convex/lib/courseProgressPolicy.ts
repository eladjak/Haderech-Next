export type ProgressLesson = {
  _id: string;
  published: boolean;
  completionAffectsProgress?: boolean;
};

export type ProgressEntry = {
  lessonId: string;
  completed: boolean;
};

/**
 * Single source of truth for course completion calculation:
 * - Only published core lessons (`published && completionAffectsProgress !== false`) count.
 * - Completed progress rows are intersected with those lesson IDs so archived/unpublished
 *   lessons never push completion over 100%.
 */
export function computeCourseCompletion<
  TLesson extends ProgressLesson,
  TProgress extends ProgressEntry,
>(lessons: TLesson[], progressEntries: TProgress[]) {
  const coreLessons = lessons.filter(
    (lesson) => lesson.published && lesson.completionAffectsProgress !== false
  );
  const coreIds = new Set(coreLessons.map((lesson) => lesson._id));
  const completedCoreIds = new Set(
    progressEntries
      .filter((entry) => entry.completed && coreIds.has(entry.lessonId))
      .map((entry) => entry.lessonId)
  );
  const totalLessons = coreLessons.length;
  const completedLessons = completedCoreIds.size;
  const percent =
    totalLessons > 0
      ? Math.min(100, Math.round((completedLessons / totalLessons) * 100))
      : 0;

  return {
    coreLessons,
    completedCoreIds,
    totalLessons,
    completedLessons,
    percent,
    hasActivity: progressEntries.length > 0,
  };
}
