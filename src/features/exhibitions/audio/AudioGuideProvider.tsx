import { useEffect, useRef, useState, type ReactNode } from "react";
import { useExhibitionAudioGuide } from "../hooks/useExhibitionAudioGuide";
import type { Section } from "../types/sections";
import { AudioGuideContext, type AudioTour } from "./audio-guide-context";

const noSections: Section[] = [];

// One audio guide for the whole site. It sits above the pages, so the
// narration keeps playing while the visitor moves from page to page.
export function AudioGuideProvider({ children }: { children: ReactNode }) {
  const [tour, setTour] = useState<AudioTour | null>(null);
  const player = useExhibitionAudioGuide(
    tour?.slug ?? "",
    tour?.sections ?? noSections,
  );

  // The chapter to start once the player has switched to a new exhibition.
  const pendingChapter = useRef<number | null>(null);

  useEffect(() => {
    if (pendingChapter.current === null) return;
    const index = pendingChapter.current;
    pendingChapter.current = null;
    player.playSection(index);
  }, [player]);

  function listen(next: AudioTour, chapterIndex: number) {
    if (tour?.slug === next.slug) {
      player.playSection(chapterIndex);
      return;
    }
    // A different exhibition: switch first, then start the chapter (above).
    pendingChapter.current = chapterIndex;
    setTour(next);
  }

  return (
    <AudioGuideContext.Provider value={{ tour, player, listen }}>
      {children}
    </AudioGuideContext.Provider>
  );
}
