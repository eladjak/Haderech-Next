// Single source of truth for cross-site URLs across the Omanut HaKesher ecosystem.
// Update here ONLY — never inline domain strings in JSX.
function siteUrl(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim().replace(/\/+$/, "");
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? trimmed : fallback;
  } catch {
    return fallback;
  }
}

export const SITES = {
  main: siteUrl(process.env.NEXT_PUBLIC_MAIN_SITE_URL, "https://omanut-hakesher-website.vercel.app"),
  book: siteUrl(process.env.NEXT_PUBLIC_BOOK_SITE_URL, "https://omanut-hakesher-book-site.vercel.app"),
  course: siteUrl(process.env.NEXT_PUBLIC_COURSE_SITE_URL, "https://haderech-next.vercel.app"),
} as const;

export const CROSS_LINKS = {
  toMain: { href: SITES.main, label: "← לאתר הראשי" },
  toMainBrand: { href: SITES.main, label: "אתר אומנות הקשר" },
  toMainBook: { href: `${SITES.main}/book`, label: "הספר" },
  toMainCoaching: { href: `${SITES.main}/coaching`, label: "ליווי אישי" },
  toMainProgram: { href: `${SITES.main}/programs/the-way`, label: "תוכנית הדרך" },
  toMainPodcast: { href: `${SITES.main}/podcast`, label: "פודקאסט" },
  toBookSite: { href: SITES.book, label: "אתר הספר" },
  toCourse: { href: `${SITES.course}/dashboard`, label: "אזור הלמידה" },
  toCourseSignup: { href: `${SITES.course}/courses`, label: "הקורסים" },
} as const;
