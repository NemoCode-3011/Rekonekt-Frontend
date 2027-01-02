import type { ExperienceEvent } from "../types";
import ImageReveal from "./ImageReveal";
import RichText from "../../../components/ui/RichText";
import { imageCredit } from "../../../lib/text";

interface EventMomentProps {
  event: ExperienceEvent;
}

function anchorLabel(event: ExperienceEvent) {
  if (event.date_display) return event.date_display;
  if (event.event_date) return event.event_date.slice(0, 4);
  return null;
}

function EventMoment({ event }: EventMomentProps) {
  const label = anchorLabel(event);
  const credit = imageCredit(event.image_credit, event.image_license);

  return (
    <article className="border-t border-line py-14 md:py-20">
      <div className="grid gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,2fr)] md:gap-16">
        <div>
          {label && (
            <p className="font-display text-[clamp(2.25rem,4.6vw,4.25rem)] leading-[0.95] tracking-[-0.04em] text-ochre-deep md:sticky md:top-28">
              {label}
            </p>
          )}
        </div>

        <div>
          <h3 className="max-w-xl font-display text-heading-m leading-[1.15]">
            {event.title}
          </h3>

          <RichText
            html={event.description}
            className="mt-5 max-w-176 font-sans text-body-m leading-[1.8] text-ink/80"
          />

          {event.image_url && (
            <figure className="mt-10 max-w-3xl">
              <ImageReveal src={event.image_url} alt={event.title} />
              {credit && (
                <figcaption className="mt-2 font-sans text-label text-muted">
                  Image: {credit}
                </figcaption>
              )}
            </figure>
          )}
        </div>
      </div>
    </article>
  );
}

export default EventMoment;
