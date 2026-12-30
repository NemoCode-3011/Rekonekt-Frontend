// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Link, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Section } from "../types/sections";

const narrationApi = vi.hoisted(() => ({ getExhibitionNarration: vi.fn() }));
vi.mock("../api/narration", () => narrationApi);

import { AudioGuideProvider } from "./AudioGuideProvider";
import AudioMiniPlayer from "./AudioMiniPlayer";
import { useAudioGuide } from "./audio-guide-context";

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
];

const tour = { slug: "reko-exhibition", title: "The Exhibition", sections };

function ExhibitionPage() {
  const { listen } = useAudioGuide();
  return (
    <>
      <button type="button" onClick={() => listen(tour, 0)}>
        Listen
      </button>
      <Link to="/stories">Go to stories</Link>
      <Link to="/admin/dashboard">Go to admin</Link>
    </>
  );
}

function renderSite() {
  return render(
    <MemoryRouter initialEntries={["/exhibitions/reko-exhibition"]}>
      <AudioGuideProvider>
        <Routes>
          <Route path="/exhibitions/:slug" element={<ExhibitionPage />} />
          <Route path="/stories" element={<p>Stories page</p>} />
          <Route path="/admin/dashboard" element={<p>Admin page</p>} />
        </Routes>
        <AudioMiniPlayer />
      </AudioGuideProvider>
    </MemoryRouter>,
  );
}

let audio: MockAudio;

describe("site-wide audio guide", () => {
  beforeEach(() => {
    narrationApi.getExhibitionNarration.mockReset();
    narrationApi.getExhibitionNarration.mockResolvedValue({
      sectionId: 11,
      sectionTitle: "The First Chapter",
      audioUrls: ["https://cdn.example/first.mp3"],
    });
    audio = new MockAudio();
    vi.stubGlobal("Audio", function AudioMock() {
      return audio as unknown as HTMLAudioElement;
    });
    // jsdom has no matchMedia; the player's animation asks it about reduced motion.
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
    }));
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("keeps playing when the visitor moves to another page", async () => {
    renderSite();

    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    await screen.findByRole("button", { name: "Pause audio guide" });
    expect(narrationApi.getExhibitionNarration).toHaveBeenCalledWith(
      "reko-exhibition",
      11,
      expect.any(AbortSignal),
    );

    // Starting a chapter pauses the old one; only count pauses after this.
    audio.pause.mockClear();
    fireEvent.click(screen.getByRole("link", { name: "Go to stories" }));

    expect(screen.getByText("Stories page")).toBeTruthy();
    expect(audio.pause).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Pause audio guide" })).toBeTruthy();
  });

  it("stops and hides on admin pages", async () => {
    renderSite();

    fireEvent.click(screen.getByRole("button", { name: "Listen" }));
    await screen.findByRole("button", { name: "Pause audio guide" });

    audio.pause.mockClear();
    fireEvent.click(screen.getByRole("link", { name: "Go to admin" }));

    await waitFor(() => expect(audio.pause).toHaveBeenCalled());
    expect(screen.queryByRole("region", { name: "Audio guide" })).toBeNull();
  });
});
