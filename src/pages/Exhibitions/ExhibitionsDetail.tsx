import { useParams } from "react-router-dom";
import ArrowLink from "../../components/ui/ArrowLink";
import ChapterList from "../../features/exhibitions/components/ChapterList";
import ExhibitionHero from "../../features/exhibitions/components/ExhibitionHero";
import { useExhibitionDetail } from "../../features/exhibitions/hooks/useExhibitionDetail";
import { useAudioGuide } from "../../features/exhibitions/audio/audio-guide-context";

function LoadingState() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading exhibition"
      className="container grid gap-10 py-10 md:grid-cols-12 md:gap-12 md:py-16"
    >
      <div className="order-first aspect-4/3 animate-pulse bg-sand/50 motion-reduce:animate-none md:order-last md:col-span-7 md:aspect-auto md:min-h-136" />
      <div className="flex flex-col justify-end gap-5 md:col-span-5">
        <div className="h-8 w-32 animate-pulse bg-sand/50 motion-reduce:animate-none" />
        <div className="h-24 w-full animate-pulse bg-sand/50 motion-reduce:animate-none" />
        <div className="h-20 w-5/6 animate-pulse bg-sand/50 motion-reduce:animate-none" />
      </div>
    </div>
  );
}

function MessageState({ title, body }: { title: string; body: string }) {
  return (
    <div className="container flex min-h-[50svh] flex-col items-start justify-center gap-6 py-20">
      <h1 className="text-heading-l">{title}</h1>
      <p className="max-w-md font-sans text-body-m text-muted">{body}</p>
      <ArrowLink to="/explore/exhibitions">Browse exhibitions</ArrowLink>
    </div>
  );
}

function ExhibitionDetail() {
  const { slug } = useParams<{ slug: string }>();
  const state = useExhibitionDetail(slug);
  const { tour, player, listen } = useAudioGuide();

  if (state.status === "loading") return <LoadingState />;

  if (state.status === "not-found") {
    return (
      <MessageState
        title="Exhibition not found"
        body="It may have been moved, or it isn't published yet."
      />
    );
  }

  if (state.status === "error") {
    return (
      <MessageState
        title="Something went wrong"
        body={state.message}
      />
    );
  }

  const { exhibition, sections } = state;
  const thisTour = { slug: exhibition.slug, title: exhibition.title, sections };

  // Only light up a chapter when the guide is playing this exhibition.
  const playingHere = tour?.slug === exhibition.slug && player.status !== "idle";

  return (
    <div>
      <ExhibitionHero
        exhibition={exhibition}
        chapterCount={sections.length}
        onListen={() => listen(thisTour, 0)}
      />
      <ChapterList
        experienceSlug={exhibition.slug}
        sections={sections}
        activeSectionId={playingHere ? (player.activeSection?.id ?? null) : null}
        onPlaySection={(index) => listen(thisTour, index)}
      />
    </div>
  );
}

export default ExhibitionDetail;