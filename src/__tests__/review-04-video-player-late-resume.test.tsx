import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Id } from "../../convex/_generated/dataModel";

vi.mock("convex/react", () => ({
  useMutation: () => vi.fn(async () => undefined),
}));

import { VideoPlayer } from "@/components/lesson/video-player";

afterEach(() => {
  cleanup();
});

describe("Review 04: VideoPlayer resumes even when loadedmetadata fires before initialProgress arrives", () => {
  it("seeks to the saved position when initialProgress resolves after video metadata has already loaded", () => {
    const { container, rerender } = render(
      <VideoPlayer
        videoUrl="https://example.com/lesson.mp4"
        lessonId={"lesson_1" as Id<"lessons">}
        courseId={"course_1" as Id<"courses">}
        initialProgress={undefined}
      />
    );

    const video = container.querySelector("video") as HTMLVideoElement;
    expect(video).toBeTruthy();

    Object.defineProperty(video, "duration", {
      configurable: true,
      value: 200,
    });

    // Metadata loads BEFORE saved progress query returns
    fireEvent.loadedMetadata(video);
    expect(video.currentTime).toBe(0);

    // Saved progress query returns 45%
    rerender(
      <VideoPlayer
        videoUrl="https://example.com/lesson.mp4"
        lessonId={"lesson_1" as Id<"lessons">}
        courseId={"course_1" as Id<"courses">}
        initialProgress={45}
      />
    );

    expect(video.currentTime).toBe(90);
  });

  it("does not move a learner who already started or sought before the saved position arrived", () => {
    const player = (progress?: number) => (
      <VideoPlayer
        videoUrl="https://example.com/lesson.mp4"
        lessonId={"lesson_1" as Id<"lessons">}
        courseId={"course_1" as Id<"courses">}
        initialProgress={progress}
      />
    );
    const { container, rerender } = render(player());
    const video = container.querySelector("video") as HTMLVideoElement;
    Object.defineProperty(video, "duration", {
      configurable: true,
      value: 200,
    });
    fireEvent.loadedMetadata(video);
    video.currentTime = 30;

    rerender(player(45));

    expect(video.currentTime).toBe(30);
  });
});
