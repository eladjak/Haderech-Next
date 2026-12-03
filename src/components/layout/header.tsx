"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from "@clerk/nextjs";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { SearchButton } from "@/components/layout/search-button";
import { DEMO_MODE } from "@/components/providers/demo-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { CROSS_LINKS } from "@/lib/links";

function SignedInContent({ children }: { children: React.ReactNode }) {
  if (DEMO_MODE) return <>{children}</>;
  return <SignedIn>{children}</SignedIn>;
}

function SignedOutContent({ children }: { children: React.ReactNode }) {
  if (DEMO_MODE) return null;
  return <SignedOut>{children}</SignedOut>;
}

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const menu = document.getElementById("mobile-nav-menu");
    menu?.querySelector<HTMLElement>("a, button")?.focus();

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMobileMenuOpen(false);
      mobileMenuButtonRef.current?.focus();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mobileMenuOpen]);

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b transition-colors duration-200 ${
        scrolled
          ? "border-border bg-background/95 shadow-sm shadow-primary/5"
          : "border-border/60 bg-background/85"
      } glass`}
    >
      <div className="container mx-auto flex h-16 items-center justify-between gap-2 px-4">
        {/* Canonical Omanut HaKesher Logo + HaDerech wordmark */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 transition-opacity hover:opacity-90"
          aria-label="הדרך · מבית אומנות הקשר — דף הבית"
        >
          <Image
            src="/images/logo.png"
            alt="לוגו אומנות הקשר"
            width={140}
            height={50}
            className="h-9 w-auto md:h-11"
            priority
          />
          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-border sm:inline-block"
          />
          <div className="hidden flex-col sm:flex">
            <span className="text-sm font-bold leading-tight text-secondary dark:text-white">
              הדרך
            </span>
            <span className="text-[11px] leading-tight text-muted-foreground">
              מבית אומנות הקשר
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav
          className="hidden items-center gap-0.5 lg:flex"
          aria-label="ניווט ראשי"
        >
          <NavLink href="/courses">קורסים</NavLink>
          <NavLink href="/blog">בלוג</NavLink>
          <NavLink href="/pricing">מחירים</NavLink>
          <SignedInContent>
            <NavLink href="/dashboard">האזור שלי</NavLink>
            <NavLink href="/daily">יומי</NavLink>
            <NavLink href="/community">קהילה</NavLink>
            <NavLink href="/chat">צ&apos;אט AI</NavLink>
            <NavLink href="/simulator">סימולטור</NavLink>
            <NavLink href="/tools">כלים</NavLink>
            <NavLink href="/mentoring">ייעוץ אישי</NavLink>
          </SignedInContent>
          <a
            href={CROSS_LINKS.toMain.href}
            target="_blank"
            rel="noopener noreferrer"
            className="nav-underline relative inline-flex min-h-[44px] items-center rounded-full px-3 py-2 text-sm font-medium text-secondary transition-colors hover:bg-brand-50 hover:text-brand-600 dark:text-foreground/80 dark:hover:bg-muted dark:hover:text-primary"
          >
            {CROSS_LINKS.toMain.label}
          </a>
        </nav>

        {/* Actions: Search + Theme Toggle + Auth + Pill CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <SearchButton />

          {/* Theme toggle (Gender toggle deliberately omitted on LMS per BRAND.md) */}
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
            aria-label={theme === "dark" ? "עבור למצב בהיר" : "עבור למצב כהה"}
          >
            {theme === "dark" ? (
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
            ) : (
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                />
              </svg>
            )}
          </button>

          {DEMO_MODE && (
            <span className="hidden items-center gap-1.5 rounded-full bg-accent-300/30 px-3 py-1 text-xs font-medium text-foreground lg:inline-flex">
              Demo Admin
            </span>
          )}

          <SignedOutContent>
            <SignInButton mode="modal">
              <button
                type="button"
                className="hidden min-h-[44px] items-center rounded-full px-4 py-2 text-sm font-medium text-foreground/75 transition-colors hover:bg-muted hover:text-foreground lg:inline-flex"
              >
                התחברות
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button
                type="button"
                className="hidden min-h-[44px] items-center rounded-full bg-brand-500 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-primary/20 transition-all hover:bg-brand-600 active:scale-[0.97] lg:inline-flex"
              >
                הרשמה חינמית
              </button>
            </SignUpButton>
          </SignedOutContent>

          <SignedInContent>
            {!DEMO_MODE && <NotificationBell />}
            {!DEMO_MODE && (
              <UserButton
                afterSignOutUrl="/"
                appearance={{
                  elements: {
                    avatarBox: "h-9 w-9 ring-2 ring-brand-200 dark:ring-border",
                  },
                }}
              />
            )}
            <Link
              href="/dashboard"
              className="hidden min-h-[44px] items-center rounded-full bg-brand-500 px-5 py-2 text-sm font-semibold text-white shadow-md shadow-primary/20 transition-all hover:bg-brand-600 active:scale-[0.97] lg:inline-flex"
            >
              המשך לימוד
            </Link>
          </SignedInContent>

          {/* Mobile Menu Button */}
          <button
            ref={mobileMenuButtonRef}
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-muted lg:hidden"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileMenuOpen ? "סגירת תפריט ניווט" : "פתיחת תפריט ניווט"}
          >
            {mobileMenuOpen ? (
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <div
        id="mobile-nav-menu"
        hidden={!mobileMenuOpen}
        className={`glass overflow-hidden border-t border-border bg-background/95 px-4 transition-opacity duration-200 ease-out lg:hidden ${
          mobileMenuOpen
            ? "max-h-[82vh] overflow-y-auto py-4 opacity-100"
            : "pointer-events-none max-h-0 py-0 opacity-0"
        }`}
      >
        <nav className="flex flex-col gap-1" aria-label="תפריט ניווט נייד">
          <MobileNavLink href="/search" onClick={closeMobileMenu}>
            חיפוש
          </MobileNavLink>
          <MobileNavLink href="/courses" onClick={closeMobileMenu}>
            קורסים
          </MobileNavLink>
          <MobileNavLink href="/blog" onClick={closeMobileMenu}>
            בלוג
          </MobileNavLink>
          <MobileNavLink href="/pricing" onClick={closeMobileMenu}>
            מחירים
          </MobileNavLink>
          <SignedInContent>
            <MobileNavLink href="/dashboard" onClick={closeMobileMenu}>
              האזור שלי
            </MobileNavLink>
            <MobileNavLink href="/daily" onClick={closeMobileMenu}>
              תוכן יומי
            </MobileNavLink>
            <MobileNavLink href="/community" onClick={closeMobileMenu}>
              קהילה
            </MobileNavLink>
            <MobileNavLink href="/chat" onClick={closeMobileMenu}>
              צ&apos;אט AI
            </MobileNavLink>
            <MobileNavLink href="/simulator" onClick={closeMobileMenu}>
              סימולטור דייטים
            </MobileNavLink>
            <MobileNavLink href="/tools" onClick={closeMobileMenu}>
              כלים
            </MobileNavLink>
            <MobileNavLink href="/mentoring" onClick={closeMobileMenu}>
              ייעוץ אישי
            </MobileNavLink>
            <MobileNavLink href="/notifications" onClick={closeMobileMenu}>
              התראות
            </MobileNavLink>
            <MobileNavLink href="/student/dashboard" onClick={closeMobileMenu}>
              מעקב התקדמות
            </MobileNavLink>
            <MobileNavLink href="/certificates" onClick={closeMobileMenu}>
              תעודות
            </MobileNavLink>
          </SignedInContent>
          <a
            href={CROSS_LINKS.toMain.href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={closeMobileMenu}
            className="flex min-h-[44px] items-center rounded-xl px-3 py-2.5 text-sm font-semibold text-secondary transition-colors hover:bg-brand-50 hover:text-brand-600 dark:text-foreground"
          >
            {CROSS_LINKS.toMain.label}
          </a>
          <SignedOutContent>
            <div className="flex gap-3 pt-3">
              <SignInButton mode="modal">
                <button
                  type="button"
                  className="min-h-[44px] flex-1 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  התחברות
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button
                  type="button"
                  className="min-h-[44px] flex-1 rounded-full bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-600"
                >
                  הרשמה
                </button>
              </SignUpButton>
            </div>
          </SignedOutContent>
          <SignedInContent>
            <div className="pt-3">
              <Link
                href="/dashboard"
                onClick={closeMobileMenu}
                className="flex min-h-[44px] w-full items-center justify-center rounded-full bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-600"
              >
                המשך לימוד
              </Link>
            </div>
          </SignedInContent>
        </nav>
      </div>
    </header>
  );
}

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(href + "/");

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`nav-underline relative inline-flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
        isActive
          ? "bg-brand-50 text-brand-700 dark:bg-muted dark:text-primary"
          : "text-foreground/75 hover:bg-brand-50/70 hover:text-brand-700 dark:text-foreground/75 dark:hover:bg-muted dark:hover:text-primary"
      }`}
    >
      {children}
    </Link>
  );
}

function MobileNavLink({
  href,
  onClick,
  children,
}: {
  href: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(href + "/");

  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={`flex min-h-[44px] items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
        isActive
          ? "bg-brand-50 text-brand-700 dark:bg-muted dark:text-primary"
          : "text-foreground/80 hover:bg-brand-50/70 hover:text-brand-700 dark:hover:bg-muted dark:hover:text-primary"
      }`}
    >
      {children}
    </Link>
  );
}
