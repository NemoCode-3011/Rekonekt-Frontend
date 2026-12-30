import { createContext, useContext } from "react";
import type { useExhibitionAudioGuide } from "../hooks/useExhibitionAudioGuide";
import type { Section } from "../types/sections";

// The exhibition the audio guide is reading from.
export interface AudioTour {
  slug: string;
  title: string;
  sections: Section[];
}

export interface AudioGuideValue {
  tour: AudioTour | null;
  player: ReturnType<typeof useExhibitionAudioGuide>;
  // Plays one chapter of an exhibition, switching exhibitions if needed.
  listen: (tour: AudioTour, chapterIndex: number) => void;
}

export const AudioGuideContext = createContext<AudioGuideValue | null>(null);

export function useAudioGuide() {
  const value = useContext(AudioGuideContext);
  if (!value) throw new Error("useAudioGuide must be used inside AudioGuideProvider");
  return value;
}
