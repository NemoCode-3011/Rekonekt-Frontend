import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Headphones,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
} from "lucide-react";
import ChapterList from "./ChapterList";
import {
  useExhibitionAudioGuide,
  type PlaybackSpeed,
} from "../hooks/useExhibitionAudioGuide";
import type { Section } from "../types/sections";

interface ExhibitionAudioGuideProps {
  slug: string;
  sections: Section[];
}

const speeds: PlaybackSpeed[] = [0.75, 1, 1.25, 1.5, 2];

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  if (minutes >= 60) {
    return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
  }
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
}

function statusLabel(status: string) {
  if (status === "loading") return "Preparing narration";
  if (status === "playing") return "Now playing";
  if (status === "paused") return "Paused";
  if (status === "error") return "Audio guide unavailable";
  return "Ready when you are";
}

function TransportControls({
  status,
  canGoPrevious,
  canGoNext,
  onPlay,
  onPause,
  onStop,
  onPrevious,
  onNext,
  compact = false,
}: {
  status: string;
  canGoPrevious: boolean;
  canGoNext: boolean;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onPrevious: () => void;
  onNext: () => void;
  compact?: boolean;
}) {
  const isPlaying = status === "playing" || status === "loading";

  return (
    <div className={`flex items-center ${compact ? "gap-1" : "gap-3"}`}>
      <button
        type="button"
        aria-label="Previous section"
        onClick={onPrevious}
        disabled={!canGoPrevious}
        className="grid size-11 shrink-0 place-items-center text-ivory/75 transition-colors hover:text-ochre-light disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transition-none"
      >
        <SkipBack size={compact ? 17 : 19} strokeWidth={1.7} aria-hidden />
      </button>
      <button
        type="button"
        aria-label={isPlaying ? "Pause audio guide" : "Play audio guide"}
        onClick={isPlaying ? onPause : onPlay}
        className={`grid shrink-0 place-items-center rounded-full bg-ivory text-deep-forest transition-colors hover:bg-ochre-light motion-reduce:transition-none ${
          compact ? "size-11" : "size-14"
        }`}
      >
        {isPlaying ? (
          <Pause size={compact ? 18 : 22} fill="currentColor" aria-hidden />
        ) : (
          <Play
            size={compact ? 18 : 22}
            fill="currentColor"
            className="translate-x-0.5"
            aria-hidden
          />
        )}
      </button>
      <button
        type="button"
        aria-label="Next section"
        onClick={onNext}
        disabled={!canGoNext}
        className="grid size-11 shrink-0 place-items-center text-ivory/75 transition-colors hover:text-ochre-light disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transition-none"
      >
        <SkipForward size={compact ? 17 : 19} strokeWidth={1.7} aria-hidden />
      </button>
      {!compact && (
        <button
          type="button"
          aria-label="Stop audio guide"
          onClick={onStop}
          disabled={status === "idle"}
          className="ml-1 grid size-11 shrink-0 place-items-center text-ivory/65 transition-colors hover:text-ivory disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transition-none"
        >
          <Square size={16} fill="currentColor" aria-hidden />
        </button>
      )}
    </div>
  );
}

function ExhibitionAudioGuide({ slug, sections }: ExhibitionAudioGuideProps) {
  const player = useExhibitionAudioGuide(slug, sections);
  const playerRef = useRef<HTMLDivElement>(null);
  const [playerVisible, setPlayerVisible] = useState(true);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const element = playerRef.current;
    if (!element || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => setPlayerVisible(entry.isIntersecting),
      { threshold: 0.05 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const sectionIndex = player.activeIndex ?? 0;
  const canGoPrevious = player.activeIndex !== null && sectionIndex > 0;
  const canGoNext = sectionIndex < sections.length - 1;
  const showMiniPlayer =
    !playerVisible && player.status !== "idle" && sections.length > 0;

  return (
    <>
      <section
        aria-label="Exhibition audio guide"
        className="container py-10 md:py-14"
      >
        <div
          ref={playerRef}
          className="overflow-hidden border border-deep-forest/20 border-t-4 border-t-ochre bg-deep-forest text-ivory"
        >
          <div className="p-6 md:p-9 lg:p-11">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ivory/20 pb-5">
              <p className="inline-flex items-center gap-2 font-sans text-label font-medium uppercase tracking-[0.18em] text-sand">
                <Headphones size={15} strokeWidth={1.7} aria-hidden />
                REKÒ audio guide
              </p>
              <p className="font-sans text-label uppercase tracking-[0.14em] text-ivory/60">
                {sections.length} {sections.length === 1 ? "chapter" : "chapters"}
              </p>
            </div>

            <div className="grid gap-8 py-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-10 md:py-9">
              <div className="min-w-0">
                <p
                  aria-live="polite"
                  className="font-sans text-label uppercase tracking-[0.16em] text-ochre-light"
                >
                  {statusLabel(player.status)}
                  {player.status === "loading" && (
                    <span className="ml-2 inline-block size-1.5 animate-pulse rounded-full bg-ochre-light motion-reduce:animate-none" />
                  )}
                </p>
                <h2 className="mt-3 max-w-3xl font-display text-heading-l leading-[1.05] tracking-tight text-ivory">
                  {player.sectionTitle}
                </h2>
                {player.activeSection && (
                  <p className="mt-3 font-sans text-body-s text-ivory/65">
                    Chapter {String(sectionIndex + 1).padStart(2, "0")} of{" "}
                    {String(sections.length).padStart(2, "0")}
                    {player.chunkCount > 1 &&
                      ` · Part ${player.chunkIndex + 1} of ${player.chunkCount}`}
                  </p>
                )}
              </div>

              <TransportControls
                status={player.status}
                canGoPrevious={canGoPrevious}
                canGoNext={canGoNext}
                onPlay={player.play}
                onPause={player.pause}
                onStop={player.stop}
                onPrevious={player.previousSection}
                onNext={player.nextSection}
              />
            </div>

            <div className="border-t border-ivory/20 pt-5">
              <label className="sr-only" htmlFor="exhibition-audio-progress">
                Audio progress
              </label>
              <input
                id="exhibition-audio-progress"
                type="range"
                min={0}
                max={player.duration || 0}
                step={0.1}
                value={Math.min(player.currentTime, player.duration || 0)}
                onChange={(event) => player.seek(Number(event.currentTarget.value))}
                disabled={player.duration <= 0}
                className="h-1.5 w-full cursor-pointer accent-ochre-light disabled:cursor-default"
              />
              <div className="mt-2 flex items-center justify-between font-sans text-meta tabular-nums text-ivory/65">
                <span>{formatTime(player.currentTime)}</span>
                <span>{formatTime(player.duration)}</span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <label className="flex items-center gap-3 font-sans text-meta text-ivory/70">
                <span>Playback speed</span>
                <select
                  aria-label="Playback speed"
                  value={player.playbackRate}
                  onChange={(event) =>
                    player.changePlaybackRate(
                      Number(event.currentTarget.value) as PlaybackSpeed,
                    )
                  }
                  className="min-h-11 border border-ivory/25 bg-deep-forest px-3 text-body-s text-ivory focus-visible:outline-2 focus-visible:outline-ochre-light"
                >
                  {speeds.map((speed) => (
                    <option key={speed} value={speed}>
                      {speed}×
                    </option>
                  ))}
                </select>
              </label>
              <p className="font-sans text-meta text-ivory/55">
                {player.status === "error"
                  ? "Your place in the exhibition is saved."
                  : "Listen at your own pace"}
              </p>
            </div>

            {player.errorMessage && (
              <div
                role="alert"
                className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-ivory/20 pt-4 font-sans text-body-s text-ivory"
              >
                <span>{player.errorMessage}</span>
                <button
                  type="button"
                  onClick={player.play}
                  className="min-h-11 px-3 font-medium text-ochre-light underline decoration-ochre-light/50 underline-offset-4 hover:text-ivory"
                >
                  Try again
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <ChapterList
        experienceSlug={slug}
        sections={sections}
        activeSectionId={player.activeSection?.id ?? null}
        onPlaySection={player.playSection}
      />

      {showMiniPlayer && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.24, ease: "easeOut" }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-ochre/60 bg-deep-forest text-ivory shadow-[0_-8px_32px_rgba(23,25,20,0.12)]"
        >
          <div className="container flex min-h-20 items-center gap-3 py-3 md:gap-6">
            <div className="min-w-0 flex-1">
              <p className="font-sans text-[0.65rem] font-medium uppercase tracking-[0.16em] text-ochre-light">
                {statusLabel(player.status)}
              </p>
              <p className="mt-1 truncate font-display text-body-m leading-tight">
                {player.sectionTitle}
              </p>
            </div>
            <TransportControls
              compact
              status={player.status}
              canGoPrevious={canGoPrevious}
              canGoNext={canGoNext}
              onPlay={player.play}
              onPause={player.pause}
              onStop={player.stop}
              onPrevious={player.previousSection}
              onNext={player.nextSection}
            />
            <button
              type="button"
              aria-label="Stop audio guide"
              onClick={player.stop}
              className="grid size-11 shrink-0 place-items-center text-ivory/65 transition-colors hover:text-ivory"
            >
              <Square size={15} fill="currentColor" aria-hidden />
            </button>
          </div>
          <div className="h-0.5 bg-ivory/15">
            <div
              className="h-full bg-ochre-light transition-[width] motion-reduce:transition-none"
              style={{
                width: `${player.duration ? (player.currentTime / player.duration) * 100 : 0}%`,
              }}
            />
          </div>
        </motion.div>
      )}
    </>
  );
}

export default ExhibitionAudioGuide;
