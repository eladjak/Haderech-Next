/** Count only published, progress-bearing lessons, once per lesson. */
export function courseCompletion<T extends { _id: string; published: boolean; completionAffectsProgress?: boolean }>(
  lessons: T[], progress: { lessonId: string; completed: boolean }[],
) {
  const required = lessons.filter((lesson) => lesson.published && lesson.completionAffectsProgress !== false);
  const completedIds = new Set(progress.filter((entry) => entry.completed).map((entry) => entry.lessonId));
  const completed = required.filter((lesson) => completedIds.has(lesson._id)).length;
  return { required, completed, percent: required.length ? Math.round((completed / required.length) * 100) : 0 };
}
