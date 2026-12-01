import { useEffect, useRef, useState } from "react";
import { ApiError } from "../../../services/api/client";
import { getExhibitionNarration } from "../api/narration";
import type { Section } from "../types/sections";

export type AudioGuideStatus =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "error";

export type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5 | 2;

const playbackSpeeds: PlaybackSpeed[] = [0.75, 1, 1.25, 1.5, 2];

function narrationErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return "We can’t reach the audio guide. Check your connection and try again.";
    }
    if (error.status === 429) {
      return error.retryAfterSeconds
        ? `The audio guide is busy. Please try again in ${error.retryAfterSeconds} seconds.`
        : "The audio guide is busy. Please wait a moment and try again.";
    }
    if (/provider|config|narration/i.test(error.code ?? "")) {
      return "The narration service is temporarily unavailable. Please try again later.";
    }
    if (error.status >= 500) {
      return "Audio narration is temporarily unavailable. Please try again shortly.";
    }
    return error.message || "We couldn’t load this narration.";
  }

  if (error instanceof Error && error.message) return error.message;
  return "We couldn’t load this narration. Please try again.";
}

export function useExhibitionAudioGuide(
  slug: string,
  sections: Section[],
) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [status, setStatus] = useState<AudioGuideStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [chunkIndex, setChunkIndex] = useState(0);
  const [chunkCount, setChunkCount] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<PlaybackSpeed>(1);
  const [narrationTitle, setNarrationTitle] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const playbackIdRef = useRef(0);
  const activeIndexRef = useRef<number | null>(null);
  const statusRef = useRef<AudioGuideStatus>("idle");
  const playbackRateRef = useRef<PlaybackSpeed>(1);
  const audioUrlsRef = useRef<string[]>([]);
  const playChunkRef = useRef<(sectionIndex: number, partIndex: number, id: number) => void>(
    () => undefined,
  );
  const startSectionRef = useRef<(sectionIndex: number) => Promise<void>>(
    async () => undefined,
  );

  function updateStatus(nextStatus: AudioGuideStatus) {
    statusRef.current = nextStatus;
    setStatus(nextStatus);
  }

  function updateActiveIndex(index: number | null) {
    activeIndexRef.current = index;
    setActiveIndex(index);
  }

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audioRef.current = audio;

    return () => {
      playbackIdRef.current += 1;
      controllerRef.current?.abort();
      controllerRef.current = null;
      audio.pause();
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      audio.onloadedmetadata = null;
      audio.removeAttribute("src");
      audioRef.current = null;
    };
  }, [slug]);

  function playChunk(sectionIndex: number, partIndex: number, id: number) {
    const audio = audioRef.current;
    const url = audioUrlsRef.current[partIndex];
    if (!audio || !url || id !== playbackIdRef.current) return;

    setChunkIndex(partIndex);
    setCurrentTime(0);
    setDuration(0);
    audio.playbackRate = playbackRateRef.current;
    audio.ontimeupdate = () => setCurrentTime(audio.currentTime);
    audio.onloadedmetadata = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    audio.onerror = () => {
      if (id !== playbackIdRef.current) return;
      updateStatus("error");
      setErrorMessage("This audio part couldn’t be played. Please try again.");
    };
    audio.onended = () => {
      if (id !== playbackIdRef.current) return;
      if (partIndex + 1 < audioUrlsRef.current.length) {
        playChunkRef.current(sectionIndex, partIndex + 1, id);
      } else if (sectionIndex + 1 < sections.length) {
        void startSectionRef.current(sectionIndex + 1);
      } else {
        updateStatus("idle");
      }
    };
    audio.src = url;
    updateStatus("loading");

    void audio.play().then(
      () => {
        if (
          id === playbackIdRef.current &&
          statusRef.current !== "paused"
        ) {
          updateStatus("playing");
        }
      },
      (error: unknown) => {
        if (id !== playbackIdRef.current) return;
        if (statusRef.current === "paused") return;
        updateStatus("error");
        setErrorMessage(narrationErrorMessage(error));
      },
    );
  }

  async function startSection(sectionIndex: number) {
    const section = sections[sectionIndex];
    if (!section) return;

    const id = ++playbackIdRef.current;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      audio.onloadedmetadata = null;
      audio.removeAttribute("src");
    }

    updateActiveIndex(sectionIndex);
    setNarrationTitle(null);
    setCurrentTime(0);
    setDuration(0);
    setChunkIndex(0);
    setChunkCount(0);
    setErrorMessage(null);
    updateStatus("loading");

    try {
      const narration = await getExhibitionNarration(
        slug,
        section.id,
        controller.signal,
      );
      if (id !== playbackIdRef.current || controller.signal.aborted) return;

      const urls = narration.audioUrls.filter(
        (url) => typeof url === "string" && url.trim().length > 0,
      );
      if (urls.length === 0) {
        throw new Error("No audio is available for this section yet.");
      }

      audioUrlsRef.current = urls;
      setChunkCount(urls.length);
      setNarrationTitle(narration.sectionTitle || null);
      playChunkRef.current(sectionIndex, 0, id);
    } catch (error) {
      if (id !== playbackIdRef.current || controller.signal.aborted) return;
      updateStatus("error");
      setErrorMessage(narrationErrorMessage(error));
    }
  }

  useEffect(() => {
    playChunkRef.current = playChunk;
    startSectionRef.current = startSection;
  });

  function play() {
    if (statusRef.current === "playing" || statusRef.current === "loading") return;

    const audio = audioRef.current;
    if (
      statusRef.current === "paused" &&
      audio?.getAttribute("src") &&
      activeIndexRef.current !== null
    ) {
      updateStatus("loading");
      void audio.play().then(
        () => {
          if (statusRef.current !== "paused") updateStatus("playing");
        },
        (error: unknown) => {
          if (statusRef.current === "paused") return;
          updateStatus("error");
          setErrorMessage(narrationErrorMessage(error));
        },
      );
      return;
    }

    void startSection(activeIndexRef.current ?? 0);
  }

  function pause() {
    if (statusRef.current !== "playing" && statusRef.current !== "loading") return;

    if (
      statusRef.current === "loading" &&
      !audioRef.current?.getAttribute("src")
    ) {
      playbackIdRef.current += 1;
      controllerRef.current?.abort();
      controllerRef.current = null;
    }
    audioRef.current?.pause();
    updateStatus("paused");
  }

  function stop() {
    playbackIdRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      audio.onloadedmetadata = null;
      audio.removeAttribute("src");
    }
    audioUrlsRef.current = [];
    setChunkCount(0);
    setCurrentTime(0);
    setDuration(0);
    setChunkIndex(0);
    setNarrationTitle(null);
    setErrorMessage(null);
    updateStatus("idle");
  }

  function selectSection(index: number) {
    if (index < 0 || index >= sections.length) return;
    if (statusRef.current === "playing" || statusRef.current === "loading") {
      void startSection(index);
      return;
    }

    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
    }
    audioUrlsRef.current = [];
    setChunkCount(0);
    updateActiveIndex(index);
    setNarrationTitle(null);
    setCurrentTime(0);
    setDuration(0);
    setChunkIndex(0);
    setErrorMessage(null);
  }

  function playSection(index: number) {
    if (index < 0 || index >= sections.length) return;
    void startSection(index);
  }

  function navigateSection(offset: -1 | 1) {
    const currentIndex = activeIndexRef.current ?? (offset > 0 ? -1 : 0);
    const nextIndex = currentIndex + offset;
    if (nextIndex < 0 || nextIndex >= sections.length) return;
    selectSection(nextIndex);
  }

  function seek(time: number) {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(time) || duration <= 0) return;
    audio.currentTime = Math.min(Math.max(time, 0), duration);
    setCurrentTime(audio.currentTime);
  }

  function changePlaybackRate(rate: PlaybackSpeed) {
    if (!playbackSpeeds.includes(rate)) return;
    playbackRateRef.current = rate;
    setPlaybackRate(rate);
    if (audioRef.current) audioRef.current.playbackRate = rate;
  }

  const activeSection =
    activeIndex === null ? null : sections[activeIndex] ?? null;

  return {
    activeIndex,
    activeSection,
    sectionTitle: narrationTitle || activeSection?.title || "Choose a chapter",
    status,
    errorMessage,
    currentTime,
    duration,
    chunkIndex,
    chunkCount,
    playbackRate,
    play,
    pause,
    stop,
    selectSection,
    playSection,
    previousSection: () => navigateSection(-1),
    nextSection: () => navigateSection(1),
    seek,
    changePlaybackRate,
  };
}
