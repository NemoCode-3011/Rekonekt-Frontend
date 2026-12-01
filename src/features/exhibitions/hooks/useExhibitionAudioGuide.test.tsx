// @vitest-environment jsdom

import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Section } from "../types/sections";

const narrationApi = vi.hoisted(() => ({ getExhibitionNarration: vi.fn() }));
vi.mock("../api/narration", () => narrationApi);

import { useExhibitionAudioGuide } from "./useExhibitionAudioGuide";
import { ApiError } from "../../../services/api/client";

class MockAudio {
  src = "";
  currentTime = 0;
  duration = 12;
  playbackRate = 1;
  preload = "";
  onended: ((event: Event) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  ontimeupdate: (() => void) | null = null;
  onloadedmetadata: (() => void) | null = null;
  play = vi.fn(async () => undefined);
  pause = vi.fn();

  removeAttribute(name: string) {
    if (name === "src") this.src = "";
  }

  getAttribute(name: string) {
    return name === "src" && this.src ? this.src : null;
  }

  finish() {
    this.onended?.(new Event("ended"));
  }
}

const sections: Section[] = [
  {
    id: 11,
    exhibition_id: 1,
    title: "The First Chapter",
    slug: "first-chapter",
    introduction: null,
    section_order: 0,
    hero_image_url: null,
  },
  {
    id: 12,
    exhibition_id: 1,
    title: "The Next Chapter",
    slug: "next-chapter",
    introduction: null,
    section_order: 1,
    hero_image_url: null,
  },
];

let audio: MockAudio;

function renderGuide() {
  return renderHook(() => useExhibitionAudioGuide("rekò-exhibition", sections));
}

describe("exhibition audio guide", () => {
  beforeEach(() => {
    narrationApi.getExhibitionNarration.mockReset();
    audio = new MockAudio();
    vi.stubGlobal("Audio", function AudioMock() {
      return audio as unknown as HTMLAudioElement;
    });
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("requests each next section only after the current section finishes", async () => {
    narrationApi.getExhibitionNarration.mockImplementation(
      async (_slug: string, sectionId: number) => ({
        sectionId,
        sectionTitle: `Narration ${sectionId}`,
        audioUrls: [`/audio/${sectionId}.mp3`],
      }),
    );
    const { result } = renderGuide();

    act(() => result.current.play());
    await waitFor(() => expect(audio.src).toBe("/audio/11.mp3"));
    expect(narrationApi.getExhibitionNarration).toHaveBeenCalledTimes(1);

    act(() => audio.finish());
    await waitFor(() => expect(audio.src).toBe("/audio/12.mp3"));
    expect(narrationApi.getExhibitionNarration).toHaveBeenNthCalledWith(
      2,
      "rekò-exhibition",
      12,
      expect.any(AbortSignal),
    );

    act(() => audio.finish());
    await waitFor(() => expect(result.current.status).toBe("idle"));
  });

  it("plays audio chunks in order before requesting the next section", async () => {
    narrationApi.getExhibitionNarration.mockImplementation(
      async (_slug: string, sectionId: number) => ({
        sectionId,
        sectionTitle: "Chapter",
        audioUrls:
          sectionId === 11
            ? ["/audio/part-1.mp3", "/audio/part-2.mp3"]
            : ["/audio/next.mp3"],
      }),
    );
    const { result } = renderGuide();

    act(() => result.current.play());
    await waitFor(() => expect(audio.src).toBe("/audio/part-1.mp3"));
    act(() => audio.finish());
    await waitFor(() => expect(audio.src).toBe("/audio/part-2.mp3"));
    expect(narrationApi.getExhibitionNarration).toHaveBeenCalledTimes(1);

    act(() => audio.finish());
    await waitFor(() => expect(audio.src).toBe("/audio/next.mp3"));
    expect(narrationApi.getExhibitionNarration).toHaveBeenCalledTimes(2);
  });

  it("cancels the current request and switches immediately on manual selection", async () => {
    narrationApi.getExhibitionNarration.mockImplementation(
      async (_slug: string, sectionId: number) => ({
        sectionId,
        sectionTitle: `Narration ${sectionId}`,
        audioUrls: [`/audio/${sectionId}.mp3`],
      }),
    );
    const { result } = renderGuide();

    act(() => result.current.play());
    await waitFor(() => expect(audio.src).toBe("/audio/11.mp3"));
    const firstSignal = narrationApi.getExhibitionNarration.mock.calls[0][2];

    act(() => result.current.playSection(1));
    await waitFor(() => expect(audio.src).toBe("/audio/12.mp3"));

    expect(firstSignal.aborted).toBe(true);
    expect(result.current.activeSection?.id).toBe(12);
  });

  it("aborts pending narration and stops audio when stopped or unmounted", async () => {
    narrationApi.getExhibitionNarration.mockImplementation(
      (_slug: string, _sectionId: number, signal: AbortSignal) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        }),
    );
    const { result, unmount } = renderGuide();

    act(() => result.current.play());
    const signal = narrationApi.getExhibitionNarration.mock.calls[0][2];
    act(() => result.current.stop());

    expect(signal.aborted).toBe(true);
    expect(audio.pause).toHaveBeenCalled();
    expect(result.current.status).toBe("idle");

    act(() => result.current.play());
    const unmountSignal = narrationApi.getExhibitionNarration.mock.calls[1][2];
    audio.pause.mockClear();
    act(() => unmount());
    expect(unmountSignal.aborted).toBe(true);
    expect(audio.pause).toHaveBeenCalledOnce();
  });

  it("explains rate limiting and offers the retry delay", async () => {
    narrationApi.getExhibitionNarration.mockRejectedValue(
      new ApiError(429, "Too many requests.", undefined, 20),
    );
    const { result } = renderGuide();

    act(() => result.current.play());
    await waitFor(() => expect(result.current.status).toBe("error"));

    expect(result.current.errorMessage).toBe(
      "The audio guide is busy. Please try again in 20 seconds.",
    );
  });
});
