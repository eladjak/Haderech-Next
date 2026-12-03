"use client";

import { useQuery } from "convex/react";
import { useState, useMemo } from "react";
import Image from "next/image";
import { api } from "@/../convex/_generated/api";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CourseCard } from "@/components/course/course-card";
import { ScrollReveal } from "@/components/ui/scroll-reveal";
import { CountUp } from "@/components/ui/count-up";

const LEVEL_LABELS: Record<string, string> = {
  beginner: "מתחילים",
  intermediate: "מתקדמים",
  advanced: "מומחים",
};

export default function CoursesPage() {
  const courses = useQuery(api.courses.listPublished);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedLevel, setSelectedLevel] = useState("all");

  const categories = useMemo(() => {
    if (!courses) return [];
    const cats = new Set<string>();
    for (const c of courses) {
      if (c.category) cats.add(c.category);
    }
    return Array.from(cats).sort();
  }, [courses]);

  const filteredCourses = useMemo(() => {
    if (!courses) return undefined;

    return courses.filter((course) => {
      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        course.title.toLowerCase().includes(query) ||
        course.description.toLowerCase().includes(query);
      const matchesCategory =
        selectedCategory === "all" || course.category === selectedCategory;
      const matchesLevel =
        selectedLevel === "all" || course.level === selectedLevel;
      return matchesSearch && matchesCategory && matchesLevel;
    });
  }, [courses, searchQuery, selectedCategory, selectedLevel]);

  return (
    <div className="min-h-dvh bg-background">
      <Header />

      {/* Hero Section */}
      <section aria-labelledby="courses-heading" className="relative overflow-hidden border-b border-border bg-gradient-to-b from-brand-50/70 via-background to-background dark:from-brand-50/30">
        <ScrollReveal className="container relative mx-auto px-4 pb-10 pt-16 text-center md:pt-20">
          <span className="mb-3 inline-block text-sm font-semibold uppercase tracking-wider text-brand-600 dark:text-primary">
            למידה בקצב שלך
          </span>
          <h1 id="courses-heading" className="mb-3 text-3xl font-black text-secondary dark:text-white md:text-4xl lg:text-5xl">
            הקורסים שלנו
          </h1>
          <p className="mx-auto max-w-lg text-muted-foreground">
            תוכניות למידה ותרגול בתקשורת, היכרות ובחירה בקשר — לומדים, מתרגלים ובוחרים בבהירות
          </p>
          {filteredCourses !== undefined && filteredCourses.length > 0 && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium text-secondary shadow-sm dark:text-foreground">
              <svg className="h-4 w-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.438 60.438 0 00-.491 6.347A48.62 48.62 0 0112 20.904a48.62 48.62 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.636 50.636 0 00-2.658-.813A59.906 59.906 0 0112 3.493a59.903 59.903 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0112 13.489a50.702 50.702 0 017.74-3.342" />
              </svg>
              <span className="[font-variant-numeric:tabular-nums]">
                <CountUp>{`${filteredCourses.length}`}</CountUp>
              </span>{" "}
              קורסים זמינים
            </div>
          )}
        </ScrollReveal>
      </section>

      <main id="main-content" tabIndex={-1} className="container mx-auto px-4 py-10">
        {/* Search + Filters bar */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative max-w-md flex-1">
            <svg
              className="pointer-events-none absolute start-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
              />
            </svg>
            <label htmlFor="course-search" className="sr-only">
              חיפוש קורסים
            </label>
            <input
              id="course-search"
              type="search"
              placeholder="חפשו קורס לפי נושא או שם..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-11 w-full rounded-full border border-border bg-card ps-11 pe-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              aria-label="חיפוש קורסים"
            />
          </div>
        </div>

        {/* Category + Level filter pills */}
        {(categories.length > 0 || courses) && (
          <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="סינון קורסים">
            {/* "All" pill */}
            <button
              type="button"
              onClick={() => { setSelectedCategory("all"); setSelectedLevel("all"); }}
              aria-pressed={selectedCategory === "all" && selectedLevel === "all"}
              className={`min-h-[44px] rounded-full px-5 py-2 text-sm font-medium transition-all duration-150 active:scale-[0.97] ${
                selectedCategory === "all" && selectedLevel === "all"
                  ? "bg-brand-500 text-white shadow-sm shadow-primary/20"
                  : "border border-border bg-card text-foreground/80 hover:border-primary/40 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-muted"
              }`}
            >
              הכל
            </button>

            {/* Category pills */}
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(selectedCategory === cat ? "all" : cat)}
                aria-pressed={selectedCategory === cat}
                className={`min-h-[44px] rounded-full px-5 py-2 text-sm font-medium transition-all duration-150 active:scale-[0.97] ${
                  selectedCategory === cat
                    ? "bg-brand-500 text-white shadow-sm shadow-primary/20"
                    : "border border-border bg-card text-foreground/80 hover:border-primary/40 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-muted"
                }`}
              >
                {cat}
              </button>
            ))}

            {/* Divider */}
            {categories.length > 0 && (
              <div aria-hidden="true" className="mx-1 hidden h-9 w-px self-center bg-border md:block" />
            )}

            {/* Level pills */}
            {Object.entries(LEVEL_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedLevel(selectedLevel === key ? "all" : key)}
                aria-pressed={selectedLevel === key}
                className={`min-h-[44px] rounded-full px-5 py-2 text-sm font-medium transition-all duration-150 active:scale-[0.97] ${
                  selectedLevel === key
                    ? "bg-secondary text-secondary-foreground shadow-sm"
                    : "border border-border bg-card text-foreground/80 hover:border-secondary/40 hover:bg-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {/* Filtered result count */}
        {filteredCourses !== undefined && filteredCourses.length > 0 && (searchQuery || selectedCategory !== "all" || selectedLevel !== "all") && (
          <p className="mb-4 text-sm text-muted-foreground" role="status" aria-live="polite">
            {filteredCourses.length} תוצאות
          </p>
        )}

        {/* Loading state */}
        {filteredCourses === undefined && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" role="status" aria-label="הקורסים נטענים">
            <span className="sr-only">הקורסים נטענים</span>
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                aria-hidden="true"
                className="h-80 animate-pulse rounded-2xl bg-muted"
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {filteredCourses !== undefined && filteredCourses.length === 0 && (
          <div className="rounded-2xl border border-border bg-muted/50 p-12 text-center" role="status" aria-live="polite">
            {searchQuery ? (
              <>
                <svg
                  className="mx-auto mb-3 h-10 w-10 text-muted-foreground"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                  />
                </svg>
                <p className="mb-2 text-lg font-medium text-foreground">
                  לא נמצאו תוצאות
                </p>
                <p className="text-sm text-muted-foreground">
                  נסו מילות חיפוש אחרות
                </p>
              </>
            ) : (
              <>
                <Image
                  src="/images/illustrations/empty-courses.webp"
                  alt="איור: שביל פתוח מתפתל בין גבעות רכות בשעת דמדומים לעבר שמש זוהרת, ואיש עדיין לא הולך בו"
                  width={900}
                  height={600}
                  sizes="(max-width: 640px) 100vw, 420px"
                  className="mx-auto mb-5 w-full max-w-[420px] rounded-2xl"
                />
                <p className="text-lg text-muted-foreground">
                  עדיין אין קורסים זמינים. חזרו בקרוב!
                </p>
              </>
            )}
          </div>
        )}

        {/* Course grid */}
        {filteredCourses !== undefined && filteredCourses.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course, index) => (
              <CourseCard
                key={course._id}
                id={course._id}
                title={course.title}
                description={course.description}
                imageUrl={course.imageUrl}
                category={course.category}
                level={course.level}
                estimatedHours={course.estimatedHours}
                imagePriority={index === 0}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
