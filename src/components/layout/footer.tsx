"use client";

import Link from "next/link";
import { CROSS_LINKS } from "@/lib/links";

const courseNavLinks = [
  { href: "/courses", label: "קורסים" },
  { href: "/dashboard", label: "האזור שלי" },
  { href: "/community", label: "קהילה" },
  { href: "/daily", label: "יומי" },
  { href: "/blog", label: "בלוג" },
  { href: "/pricing", label: "מחירים" },
  { href: "/course-safety", label: "בטיחות ופרטי סיוע" },
  { href: "/help", label: "עזרה" },
  { href: "/contact", label: "צור קשר" },
];

const ecosystemLinks = [
  CROSS_LINKS.toMainBrand,
  CROSS_LINKS.toMainBook,
  CROSS_LINKS.toMainCoaching,
  CROSS_LINKS.toMainProgram,
  CROSS_LINKS.toMainPodcast,
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[var(--footer-bg)] text-[var(--footer-fg)]/90 [&_a]:min-h-11 [&_a]:inline-flex [&_a]:items-center">
      {/* Main Footer Content */}
      <div className="container mx-auto px-4 py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          {/* Brand block (col 1-2) */}
          <div className="md:col-span-2">
            <Link
              href="/"
              className="inline-flex items-baseline gap-2 text-2xl font-bold text-primary-light transition-colors hover:text-white"
            >
              <span>אומנות הקשר</span>
              <span className="text-base font-medium text-white/70">· הדרך</span>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75">
              תוכנית &quot;הדרך&quot; של אומנות הקשר — 12 שבועות, 6 שלבים, 75
              שיעורים ו-8 מסמכי PDF לתרגול תקשורת, היכרות ובחירה בקשר מתוך
              בהירות, הדדיות וכבוד.
            </p>

            {/* Verified Social Links (WhatsApp, Telegram, Facebook group, Spotify — no dead YouTube link) */}
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="https://wa.me/972512518025"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-primary"
                aria-label="וואטסאפ"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
              </a>
              <a
                href="https://t.me/MatimLiZugiut"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-primary"
                aria-label="טלגרם"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.248l-2.01 9.463c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L6.16 14.26l-2.95-.924c-.64-.203-.654-.64.136-.95l11.5-4.431c.533-.194 1.001.13.716.293z" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/groups/mateemlizugiut"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-primary"
                aria-label="פייסבוק"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>
              <a
                href="https://open.spotify.com/show/2mXzv3AS0rZw7eTCVjEbyZ"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-primary"
                aria-label="ספוטיפיי"
              >
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Course Navigation (col 3) */}
          <nav aria-label="ניווט תחתון">
            <h3 className="mb-4 text-lg font-bold text-white">ניווט</h3>
            <ul className="space-y-2.5">
              {courseNavLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-white/75 transition-colors hover:text-primary-light"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Cross-site Ecosystem + Contact (col 4) */}
          <div>
            <h3 className="mb-4 text-lg font-bold text-white">שירותים</h3>
            <ul className="space-y-2.5">
              {ecosystemLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-white/75 transition-colors hover:text-primary-light"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>

            <h3 className="mb-3 mt-8 text-lg font-bold text-white">צרו קשר</h3>
            <ul className="space-y-2 text-sm text-white/75">
              <li>
                <a
                  href="tel:+972512518025"
                  dir="ltr"
                  className="inline-block transition-colors hover:text-primary-light [font-variant-numeric:tabular-nums]"
                >
                  051-251-8025
                </a>
              </li>
              <li>
                <a
                  href="mailto:omanut-hakesher@eladjak.com"
                  dir="ltr"
                  className="inline-block transition-colors hover:text-primary-light"
                >
                  omanut-hakesher@eladjak.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-white/75 md:flex-row">
          <p>&copy; {currentYear} אומנות הקשר · הדרך. כל הזכויות שמורות.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/course-safety"
              className="transition-colors hover:text-primary-light"
            >
              בטיחות ופרטי סיוע
            </Link>
            <span className="text-white/30" aria-hidden="true">|</span>
            <Link
              href="/about"
              className="transition-colors hover:text-primary-light"
            >
              אודות
            </Link>
            <span className="text-white/30" aria-hidden="true">|</span>
            <Link href="/privacy">פרטיות</Link>
            <Link href="/terms">תנאי שימוש</Link>
            <Link href="/accessibility">נגישות</Link>
            <span>נבנה באהבה לקשרים טובים יותר</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
