"use client";

import { useState, useCallback, useEffect, useId, useRef } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/../convex/_generated/api";
import type { Id } from "@/../convex/_generated/dataModel";

interface LessonNotesProps {
  lessonId: Id<"lessons">;
  courseId: Id<"courses">;
  userId: Id<"users"> | null;
}

interface PendingNote {
  userId: Id<"users">;
  lessonId: Id<"lessons">;
  courseId: Id<"courses">;
  content: string;
  revision: number;
}

interface StoredUnsentNote {
  lessonId: Id<"lessons">;
  courseId: Id<"courses">;
  content: string;
}

function noteStorageKey(userId: Id<"users">, lessonId: Id<"lessons">): string {
  return `haderech:unsent-note:${userId}:${lessonId}`;
}

function readUnsentNote(key: string): StoredUnsentNote | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredUnsentNote>;
    if (
      typeof parsed.content === "string" &&
      typeof parsed.lessonId === "string" &&
      typeof parsed.courseId === "string"
    ) {
      return {
        lessonId: parsed.lessonId as Id<"lessons">,
        courseId: parsed.courseId as Id<"courses">,
        content: parsed.content,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeUnsentNote(key: string, note: StoredUnsentNote): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(note));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function removeUnsentNote(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function removeUnsentNoteIfMatching(key: string, content: string): void {
  const existing = readUnsentNote(key);
  if (existing && existing.content === content) {
    removeUnsentNote(key);
  }
}

export function LessonNotes({ lessonId, courseId, userId }: LessonNotesProps) {
  const existingNote = useQuery(
    api.notes.getForLesson,
    userId ? { userId, lessonId } : "skip"
  );
  const saveNote = useMutation(api.notes.save);

  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<number | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revisionRef = useRef(0);
  const pendingNoteRef = useRef<PendingNote | null>(null);
  const currentContextRef = useRef({ userId, lessonId });
  currentContextRef.current = { userId, lessonId };
  const saveNoteRef = useRef(saveNote);
  saveNoteRef.current = saveNote;
  const panelId = useId();
  const notesLabelId = useId();
  const content = draft ?? existingNote?.content ?? "";

  const sendPendingNote = useCallback(
    async (pending: PendingNote, trackSaving: boolean) => {
      if (!pending.content.trim()) return;
      const key = noteStorageKey(pending.userId, pending.lessonId);
      // Keep an unsent copy on the device before sending; clear only after server confirms.
      if (revisionRef.current === pending.revision) {
        writeUnsentNote(key, {
          lessonId: pending.lessonId,
          courseId: pending.courseId,
          content: pending.content,
        });
      }
      if (trackSaving) setSaving(true);
      try {
        await saveNoteRef.current({
          lessonId: pending.lessonId,
          courseId: pending.courseId,
          content: pending.content,
        });
        removeUnsentNoteIfMatching(key, pending.content);
        if (
          pendingNoteRef.current?.revision === pending.revision &&
          pendingNoteRef.current?.lessonId === pending.lessonId &&
          pendingNoteRef.current?.userId === pending.userId
        ) {
          pendingNoteRef.current = null;
        }
        if (
          trackSaving &&
          currentContextRef.current.lessonId === pending.lessonId &&
          currentContextRef.current.userId === pending.userId
        ) {
          setLastSaved(Date.now());
        }
      } catch {
        // Never let an older failed save overwrite a newer pending draft in memory or storage.
        if (
          pendingNoteRef.current === null &&
          revisionRef.current === pending.revision &&
          currentContextRef.current.lessonId === pending.lessonId &&
          currentContextRef.current.userId === pending.userId
        ) {
          pendingNoteRef.current = pending;
        }
      } finally {
        if (
          trackSaving &&
          currentContextRef.current.lessonId === pending.lessonId &&
          currentContextRef.current.userId === pending.userId
        ) {
          setSaving(false);
        }
      }
    },
    []
  );

  const flushPendingNote = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingNoteRef.current;
    if (!pending) return;
    pendingNoteRef.current = null;
    if (!pending.content.trim()) return;
    void sendPendingNote(pending, false);
  }, [sendPendingNote]);

  // Restore any unsent note from localStorage on opening, and flush on lesson switch/pagehide/unmount.
  useEffect(() => {
    setLastSaved(null);

    if (userId) {
      const key = noteStorageKey(userId, lessonId);
      const unsent = readUnsentNote(key);
      if (unsent && unsent.content.trim()) {
        setDraft(unsent.content);
        const revision = ++revisionRef.current;
        const restored: PendingNote = {
          userId,
          lessonId,
          courseId: unsent.courseId || courseId,
          content: unsent.content,
          revision,
        };
        pendingNoteRef.current = null;
        void sendPendingNote(restored, true);
      } else {
        setDraft(null);
      }
    } else {
      setDraft(null);
    }

    const handlePageHide = () => flushPendingNote();
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      flushPendingNote();
    };
  }, [userId, lessonId, courseId, flushPendingNote, sendPendingNote]);

  // Auto-save after 2 seconds of inactivity
  const triggerAutoSave = useCallback(
    (newContent: string) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      const revision = ++revisionRef.current;

      if (userId && newContent.trim()) {
        const key = noteStorageKey(userId, lessonId);
        const pending: PendingNote = {
          userId,
          lessonId,
          courseId,
          content: newContent,
          revision,
        };
        writeUnsentNote(key, { lessonId, courseId, content: newContent });
        pendingNoteRef.current = pending;

        saveTimerRef.current = setTimeout(() => {
          saveTimerRef.current = null;
          const currentPending = pendingNoteRef.current;
          if (!currentPending || currentPending.revision !== revision) return;
          pendingNoteRef.current = null;
          void sendPendingNote(currentPending, true);
        }, 2000);
      } else {
        pendingNoteRef.current = null;
        if (userId) {
          removeUnsentNote(noteStorageKey(userId, lessonId));
        }
      }
    },
    [userId, lessonId, courseId, sendPendingNote]
  );

  const handleChange = useCallback(
    (value: string) => {
      setDraft(value);
      triggerAutoSave(value);
    },
    [triggerAutoSave]
  );

  const handleManualSave = useCallback(async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (!userId || !content.trim()) return;
    const revision = ++revisionRef.current;
    const pending: PendingNote = {
      userId,
      lessonId,
      courseId,
      content,
      revision,
    };
    pendingNoteRef.current = null;
    await sendPendingNote(pending, true);
  }, [userId, content, lessonId, courseId, sendPendingNote]);

  if (!userId) return null;

  return (
    <div className="mb-8">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-4 py-3 text-right transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800/70"
        aria-expanded={isOpen}
        aria-controls={panelId}
      >
        <div className="flex items-center gap-2">
          <svg
            className="h-5 w-5 text-amber-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125"
            />
          </svg>
          <span id={notesLabelId} className="text-sm font-medium text-zinc-900 dark:text-white">
            ההערות שלי
          </span>
          {existingNote && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700 dark:bg-amber-900/20 dark:text-amber-400">
              יש הערות
            </span>
          )}
        </div>
        <svg
          className={`h-4 w-4 text-zinc-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19.5 8.25l-7.5 7.5-7.5-7.5"
          />
        </svg>
      </button>

      {isOpen && (
        <div id={panelId} className="mt-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <textarea
            value={content}
            onChange={(e) => handleChange(e.target.value)}
            aria-labelledby={notesLabelId}
            placeholder="רשום הערות לשיעור זה... (נשמר אוטומטית)"
            rows={6}
            maxLength={10000}
            className="w-full resize-y rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-amber-400 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-amber-500 dark:focus:bg-zinc-900"
            dir="rtl"
          />
          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-zinc-500" aria-live="polite">
              {saving && (
                <span className="flex items-center gap-1">
                  <svg
                    className="h-3 w-3 animate-spin"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="3"
                      className="opacity-25"
                    />
                    <path
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                      className="opacity-75"
                    />
                  </svg>
                  שומר...
                </span>
              )}
              {!saving && lastSaved && (
                <span className="text-emerald-500">נשמר בהצלחה</span>
              )}
              <span>{content.length}/10,000</span>
            </div>
            <button
              type="button"
              onClick={handleManualSave}
              disabled={!content.trim() || saving}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              שמור עכשיו
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
