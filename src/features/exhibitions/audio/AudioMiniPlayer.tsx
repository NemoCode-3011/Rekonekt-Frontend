import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import type { PlaybackSpeed } from "../hooks/useExhibitionAudioGuide";
import { useAudioGuide } from "./audio-guide-context";

const speeds: PlaybackSpeed[] = [0.75, 1, 1.25, 1.5, 2];

function statusLabel(status: string) {
  if (status === "loading") return "Preparing narration";
  if (status === "playing") return "Now playing";
  if (status === "paused") return "Paused";
  if (status === "error") return "Audio guide unavailable";
  return "";
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

// Staff and sign-in pages are no place for a museum audio guide.
function isQuietPage(pathname: string) {
  return pathname.startsWith("/admin") || pathname.startsWith("/auth");
}

// The audio guide's only player: a slim bar along the bottom of the screen.
// It shows up once something is playing and stays put between pages.
function AudioMiniPlayer() {
  const { tour, player } = useAudioGuide();
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();

  const quiet = isQuietPage(pathname);
  const { status, stop } = player;

  // Leaving for the admin or sign-in pages ends the tour.
  useEffect(() => {
    if (quiet && status !== "idle") stop();
  }, [quiet, status, stop]);

  if (!tour || quiet || status === "idle") return null;

  const sections = tour.sections;
  const index = player.activeIndex ?? 0;
  const chapter = player.activeSection;
  const isPlaying = status === "playing" || status === "loading";

  const iconButton =
    "grid size-11 shrink-0 place-items-center text-ivory/75 transition-colors hover:text-ochre-light disabled:cursor-not-allowed disabled:opacity-35 motion-reduce:transition-none";

  return (
    <>
      {/* Room at the end of the page, so the bar never hides the last lines */}
      <div aria-hidden="true" className="h-24" />

      <motion.section
        aria-label="Audio guide"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.24, ease: "easeOut" }}
        className="fixed inset-x-0 bottom-0 z-50 border-t border-ochre/60 bg-deep-forest text-ivory shadow-[0_-8px_32px_rgba(23,25,20,0.12)]"
      >
        {/* The progress line doubles as a seek bar */}
        <label className="sr-only" htmlFor="audio-guide-progress">
          Audio progress
        </label>
        <input
          id="audio-guide-progress"
          type="range"
          min={0}
          max={player.duration || 0}
          step={0.1}
          value={Math.min(player.currentTime, player.duration || 0)}
          onChange={(event) => player.seek(Number(event.currentTarget.value))}
          disabled={player.duration <= 0}
          className="block h-1 w-full cursor-pointer accent-ochre-light disabled:cursor-default"
        />

        <div className="container flex min-h-20 items-center gap-3 py-3 md:gap-6">
          <div className="min-w-0 flex-1">
            <p
              aria-live="polite"
              className="font-sans text-[0.65rem] font-medium uppercase tracking-[0.16em] text-ochre-light"
            >
              {statusLabel(status)}
              {chapter &&
                ` · Chapter ${index + 1} of ${sections.length}`}
            </p>
            {chapter ? (
              <Link
                to={`/experiences/${tour.slug}?chapter=${chapter.slug}`}
                className="mt-1 block truncate font-display text-body-m leading-tight hover:text-ochre-light"
              >
                {player.sectionTitle}
              </Link>
            ) : (
              <p className="mt-1 truncate font-display text-body-m leading-tight">
                {player.sectionTitle}
              </p>
            )}
            <p className="mt-0.5 truncate font-sans text-meta text-ivory/55">
              {player.errorMessage ?? tour.title}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous chapter"
              onClick={player.previousSection}
              disabled={index <= 0}
              className={iconButton}
            >
              <SkipBack size={17} strokeWidth={1.7} aria-hidden />
            </button>
            <button
              type="button"
              aria-label={isPlaying ? "Pause audio guide" : "Play audio guide"}
              onClick={isPlaying ? player.pause : player.play}
              className="grid size-11 shrink-0 place-items-center rounded-full bg-ivory text-deep-forest transition-colors hover:bg-ochre-light motion-reduce:transition-none"
            >
              {isPlaying ? (
                <Pause size={18} fill="currentColor" aria-hidden />
              ) : (
                <Play size={18} fill="currentColor" className="translate-x-0.5" aria-hidden />
              )}
            </button>
            <button
              type="button"
              aria-label="Next chapter"
              onClick={player.nextSection}
              disabled={index >= sections.length - 1}
              className={iconButton}
            >
              <SkipForward size={17} strokeWidth={1.7} aria-hidden />
            </button>
          </div>

          <span className="hidden font-sans text-meta tabular-nums text-ivory/60 md:block">
            {formatTime(player.currentTime)} / {formatTime(player.duration)}
          </span>

          <select
            aria-label="Playback speed"
            value={player.playbackRate}
            onChange={(event) =>
              player.changePlaybackRate(Number(event.currentTarget.value) as PlaybackSpeed)
            }
            className="hidden min-h-11 border border-ivory/25 bg-deep-forest px-2 text-body-s text-ivory focus-visible:outline-2 focus-visible:outline-ochre-light md:block"
          >
            {speeds.map((speed) => (
              <option key={speed} value={speed}>
                {speed}×
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-label="Close audio guide"
            onClick={player.stop}
            className={iconButton}
          >
            <X size={18} strokeWidth={1.7} aria-hidden />
          </button>
        </div>
      </motion.section>
    </>
  );
}

export default AudioMiniPlayer;
