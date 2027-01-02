import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useLenis } from "lenis/react";
import ExperienceNav from "../../features/experience/components/ExperienceNav";
import ExperienceGuide from "../../features/experience/components/ExperienceGuide";
import CinematicImage from "../../features/experience/components/CinematicImage";
import ChapterContent from "../../features/experience/components/ChapterContent";
import ChapterFooter from "../../features/experience/components/ChapterFooter";
import ExperienceEnding from "../../features/experience/components/ExperienceEnding";
import { getExperienceBySlug } from "../../features/experience/api";
import type { Experience } from "../../features/experience/types";
import { useChapterDate } from "../../features/experience/useChapterDate";
import { useProgressSaver } from "../../features/progress/useProgressSaver";
import NotesWidget from "../../features/notes/noteWidget";
// Only used when a chapter and its exhibition bith have no image.
import ExamineObjectCard from "../../features/experience/components/ExamineObjectCard";
import UrnMark from "../../features/experience/components/UrnMark";
import { getObjectsFor } from "../../features/object-viewer/objects";
import PageLoader from "../../components/ui/PageLoader";
import PageError from "../../components/ui/PageError";
import ChapterBackdrop from "../../features/experience/components/ChapterBackdrop";
import { getApiErrorMessage } from "../../services/api/client";
import { Headphones, Pause } from "lucide-react";
import { useAudioGuide } from "../../features/exhibitions/audio/audio-guide-context";
import { imageCredit } from "../../lib/text";

function ExperienceDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const lenis = useLenis();
  const { tour, player, listen } = useAudioGuide();

  const [experience, setExperience] = useState<Experience | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;

    const experienceSlug = slug;

    async function loadExperience() {
      try {
        setLoading(true);
        setError(null);

        const data = await getExperienceBySlug(experienceSlug);

        setExperience({
          ...data,
          sections: [...data.sections].sort(
            (a, b) => a.section_order - b.section_order,
          ),
        });
      } catch (error) {
        setError(getApiErrorMessage(error, "Unable to load this experience."));
      } finally {
        setLoading(false);
      }
    }

    loadExperience();
  }, [slug]);

  // The current chapter lives in the URL,  so a
  // chapter can be linked to and survives a refresh. Unknown or missing
  // values open the first chapter.
  const sections = experience?.sections ?? [];
  const chapterSlug = searchParams.get("chapter");
  const chapterIndex = Math.max(
    0,
    sections.findIndex((item) => item.slug === chapterSlug),
  );

  // Remember where a signed-in visitor is. This does nothing for anonymous
  // visitors, who can read everything but have nowhere to save progress.
  useProgressSaver(
    experience?.id,
    sections[chapterIndex]?.id,
    sections.length > 0 && chapterIndex === sections.length - 1,
  );

  // The big date comes from this chapter's own events.
  const date = useChapterDate(sections[chapterIndex]?.id);

  if (loading) {
    return <PageLoader tone="dark" fullScreen label="Loading experience…" />;
  }

  if (error || !experience) {
    return (
      <PageError
        tone="dark"
        fullScreen
        title={error ? "Something went wrong" : "Experience not found"}
        message={error ?? "It may have moved, or it isn't published yet."}
      />
    );
  }

  if (sections.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ink px-5 text-white">
        <p className="font-sans text-sm text-white/75">
          This experience has no chapters yet.
        </p>
      </main>
    );
  }

  const section = sections[chapterIndex];
  const nextSection = sections[chapterIndex + 1]; // undefined on the last chapter

  // 3D objects that belong to this chapter, if any.
  const objects = slug ? getObjectsFor(slug, section.slug) : [];

  const goToChapter = (index: number) => {
    setSearchParams({ chapter: sections[index].slug }, { replace: true });
  };

  // Is the audio guide on this very chapter right now?
  const onThisChapter =
    tour?.slug === experience.slug && player.activeSection?.id === section.id;
  const chapterPlaying =
    onThisChapter && (player.status === "playing" || player.status === "loading");

  const heroCredit = section.hero_image_url
    ? imageCredit(section.hero_image_credit, section.hero_image_license)
    : null;

  const toggleChapterAudio = () => {
    if (chapterPlaying) return player.pause();
    if (onThisChapter && player.status === "paused") return player.play();
    listen(
      { slug: experience.slug, title: experience.title, sections },
      chapterIndex,
    );
  };

  const jumpToObject = (key: string) => {
    const target = document.getElementById(`examine-${key}`);
    if (!target) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (lenis) {
      // 80 matches the card's scroll margin (scroll-mt-20)
      lenis.scrollTo(target, { offset: -80, immediate: reduce });
    } else {
      target.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  return (
    <main className="bg-ink text-white">
      <ExperienceNav title={experience.title} />
      <ExperienceGuide />
      <NotesWidget />

      {/* When one chapter has faded out, jump to the top for the next one */}
      <AnimatePresence
        mode="wait"
        onExitComplete={() => {
          if (lenis) lenis.scrollTo(0, { immediate: true });
          else window.scrollTo({ top: 0, behavior: "instant" });
        }}
      >
        <motion.div
          key={section.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: "easeInOut" }}
        >
          <section className="relative flex min-h-screen items-end overflow-hidden">
            {section.hero_image_url ? (
              <CinematicImage
                src={section.hero_image_url}
                alt={`${experience.title} — ${section.title}`}
                focus="50% 30%"
              />
            ) : (
              <ChapterBackdrop number={chapterIndex + 1} />
            )}

            <div className="relative z-10 w-full px-5 pb-20 pt-32 md:px-10 md:pb-24">
              <motion.div
                initial={{ opacity: 0, y: 35 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.8,
                  delay: 0.15,
                  ease: "easeOut",
                }}
                className="max-w-7xl"
              >
                {date && (
                  <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="font-display text-[clamp(5rem,min(15vw,24svh),13rem)] leading-[0.85] tracking-tighter text-ivory/90"
                  >
                    {date}
                  </motion.p>
                )}

                <p className="mt-5 font-sans text-label uppercase tracking-[0.18em] text-ivory/75">
                  Chapter {String(chapterIndex + 1).padStart(2, "0")}
                </p>

                <h1 className="mt-3 max-w-4xl font-display text-[clamp(2.25rem,5vw,4.5rem)] leading-[0.95] tracking-[-0.03em] text-ivory">
                  {section.title}
                </h1>

                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={toggleChapterAudio}
                    aria-pressed={chapterPlaying}
                    className="inline-flex items-center gap-3 rounded-full border border-ivory/40 bg-ink/30 py-3 pl-4 pr-6 font-sans text-body-s backdrop-blur-sm transition-colors hover:border-sand hover:bg-ink/50"
                  >
                    {chapterPlaying ? (
                      <Pause size={18} className="text-sand" aria-hidden />
                    ) : (
                      <Headphones size={18} strokeWidth={1.7} className="text-sand" aria-hidden />
                    )}
                    {chapterPlaying ? "Pause this chapter" : "Listen to this chapter"}
                  </button>

                  {objects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => jumpToObject(objects[0].key)}
                      className="inline-flex items-center gap-3 rounded-full border border-ivory/40 bg-ink/30 py-3 pl-4 pr-6 font-sans text-body-s backdrop-blur-sm transition-colors hover:border-sand hover:bg-ink/50 motion-safe:animate-beacon-ring"
                    >
                      <UrnMark className="size-6 text-sand" />
                      Examine a 3D object from this chapter
                      <span aria-hidden>↓</span>
                    </button>
                  )}
                </div>

                {heroCredit && (
                  <p className="mt-6 font-sans text-label text-ivory/60">
                    Image: {heroCredit}
                  </p>
                )}

                <div className="mt-12 flex items-center gap-3">
                  {sections.map((chapter, index) => (
                    <button
                      key={chapter.id}
                      type="button"
                      aria-label={`Go to ${chapter.title}`}
                      aria-current={index === chapterIndex ? "step" : undefined}
                      onClick={() => goToChapter(index)}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        index === chapterIndex
                          ? "w-12 bg-white"
                          : "w-5 bg-white/30 hover:bg-white/60"
                      }`}
                    />
                  ))}
                </div>
              </motion.div>
            </div>
          </section>

          <ChapterContent
            section={section}
            date={date ?? ""}
            objectCards={objects.map((object) => (
              <ExamineObjectCard
                key={object.key}
                object={object}
                exhibitionSlug={object.exhibitionSlug}
              />
            ))}
          />

          {nextSection ? (
            <ChapterFooter
              chapterNumber={chapterIndex + 1}
              nextTitle={nextSection.title}
              onNext={() => goToChapter(chapterIndex + 1)}
            />
          ) : (
            <ExperienceEnding
              experienceTitle={experience.title}
              onRestart={() => goToChapter(0)}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </main>
  );
}

export default ExperienceDetail;
