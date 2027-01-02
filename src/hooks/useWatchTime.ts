"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/../convex/_generated/api";
import type { Id } from "@/../convex/_generated/dataModel";

const REPORT_INTERVAL_MS = 10_000; // Report every 10 seconds

interface StoredWatchTime {
  lessonId: Id<"lessons">;
  courseId: Id<"courses">;
  watchTimeSeconds: number;
  progressPercent: number;
}

function watchTimeStorageKey(
  userId: Id<"users"> | string | null | undefined,
  lessonId: Id<"lessons">
): string {
  return `haderech:unsent-watch-time:${userId ?? "anonymous"}:${lessonId}`;
}

function readUnsentWatchTime(key: string): StoredWatchTime | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredWatchTime>;
    if (
      typeof parsed.watchTimeSeconds === "number" &&
      parsed.watchTimeSeconds > 0 &&
      typeof parsed.progressPercent === "number" &&
      typeof parsed.lessonId === "string" &&
      typeof parsed.courseId === "string"
    ) {
      return {
        lessonId: parsed.lessonId as Id<"lessons">,
        courseId: parsed.courseId as Id<"courses">,
        watchTimeSeconds: parsed.watchTimeSeconds,
        progressPercent: parsed.progressPercent,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function writeUnsentWatchTime(key: string, payload: StoredWatchTime): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function removeUnsentWatchTime(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

export function useWatchTime(
  lessonId: Id<"lessons">,
  courseId: Id<"courses">,
  userId?: Id<"users"> | string | null
) {
  const [watchTime, setWatchTime] = useState(0);
  const [isTracking, setIsTracking] = useState(false);

  const updateWatchTime = useMutation(api.progress.updateWatchTime);

  const accumulatedSecondsRef = useRef(0);
  const inFlightSecondsRef = useRef(0);
  const lastTickRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const latestProgressRef = useRef(0);

  const syncStorage = useCallback(
    (key: string, targetLessonId: Id<"lessons">, targetCourseId: Id<"courses">) => {
      const totalUnsent = accumulatedSecondsRef.current + inFlightSecondsRef.current;
      if (totalUnsent > 0) {
        writeUnsentWatchTime(key, {
          lessonId: targetLessonId,
          courseId: targetCourseId,
          watchTimeSeconds: totalUnsent,
          progressPercent: latestProgressRef.current,
        });
      } else {
        removeUnsentWatchTime(key);
      }
    },
    []
  );

  const flush = useCallback(async () => {
    const seconds = accumulatedSecondsRef.current;
    if (seconds <= 0) return;

    const progressPercent = latestProgressRef.current;
    const key = watchTimeStorageKey(userId, lessonId);

    accumulatedSecondsRef.current = 0;
    inFlightSecondsRef.current += seconds;
    // Persist unsent watch time before sending; clear only after server confirms.
    syncStorage(key, lessonId, courseId);

    try {
      await updateWatchTime({
        lessonId,
        courseId,
        watchTimeSeconds: seconds,
        progressPercent,
      });
      inFlightSecondsRef.current = Math.max(0, inFlightSecondsRef.current - seconds);
      syncStorage(key, lessonId, courseId);
    } catch {
      // Restore seconds in memory AND keep them persisted in localStorage
      inFlightSecondsRef.current = Math.max(0, inFlightSecondsRef.current - seconds);
      accumulatedSecondsRef.current += seconds;
      syncStorage(key, lessonId, courseId);
    }
  }, [lessonId, courseId, userId, updateWatchTime, syncStorage]);

  const startTracking = useCallback(() => {
    if (intervalRef.current) return;
    setIsTracking(true);
    lastTickRef.current = Date.now();

    intervalRef.current = setInterval(() => {
      const now = Date.now();
      if (lastTickRef.current) {
        const elapsed = Math.round((now - lastTickRef.current) / 1000);
        accumulatedSecondsRef.current += elapsed;
        setWatchTime((prev) => prev + elapsed);
      }
      lastTickRef.current = now;
      void flush();
    }, REPORT_INTERVAL_MS);
  }, [flush]);

  const stopTracking = useCallback(() => {
    setIsTracking(false);

    // Account for time since last tick
    if (lastTickRef.current) {
      const elapsed = Math.round((Date.now() - lastTickRef.current) / 1000);
      accumulatedSecondsRef.current += elapsed;
      setWatchTime((prev) => prev + elapsed);
      lastTickRef.current = null;
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // Send remaining data
    void flush();
  }, [flush]);

  const setProgress = useCallback((percent: number) => {
    latestProgressRef.current = percent;
  }, []);

  // Re-send any unsent watch time left on device from a previous interrupted session.
  useEffect(() => {
    const key = watchTimeStorageKey(userId, lessonId);
    const unsent = readUnsentWatchTime(key);
    if (unsent && unsent.watchTimeSeconds > 0) {
      accumulatedSecondsRef.current += unsent.watchTimeSeconds;
      latestProgressRef.current = Math.max(
        latestProgressRef.current,
        unsent.progressPercent
      );
      void flush();
    }
  }, [userId, lessonId, flush]);

  // Flush elapsed watch time on tab hide, pagehide, or unmount so progress is never lost
  useEffect(() => {
    const flushElapsed = (stopClock: boolean) => {
      if (lastTickRef.current !== null) {
        const now = Date.now();
        const elapsed = Math.round((now - lastTickRef.current) / 1000);
        if (elapsed > 0) {
          accumulatedSecondsRef.current += elapsed;
        }
        lastTickRef.current = stopClock ? null : now;
      }
      if (accumulatedSecondsRef.current > 0) {
        void flush();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushElapsed(false);
      }
    };

    const handlePageHide = () => {
      flushElapsed(true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      flushElapsed(true);
    };
  }, [flush]);

  return {
    watchTime,
    isTracking,
    startTracking,
    stopTracking,
    setProgress,
  };
}
