import { Link } from "react-router-dom";
import { Headphones } from "lucide-react";
import { getObjectsFor } from "../../object-viewer/objects";
import type { Section } from "../types/sections";

interface ChapterListProps {
  experienceSlug: string;
  sections: Section[];
  activeSectionId?: number | null;
  onPlaySection?: (index: number) => void;
}

// The blurb is the first paragraph of the section introduction.
function blurb(section: Section) {
  return section.introduction?.split(/\n+/).find(Boolean) ?? null;
}

function ChapterList({
  experienceSlug,
  sections,
  activeSectionId = null,
  onPlaySection,
}: ChapterListProps) {
  if (sections.length === 0) return null;

  return (
    <section
      aria-labelledby="chapters-heading"
      className="border-t border-line"
    >
      <div className="container grid gap-10 py-16 md:grid-cols-12 md:gap-12 md:py-24 lg:gap-16">
        <div className="md:col-span-4">
          <div className="md:sticky md:top-12">
            <h2 id="chapters-heading" className="text-heading-l leading-[1.05]">
              Chapters
            </h2>
            <p className="mt-4 max-w-xs font-sans text-body-m text-muted">
              Start at the beginning, or step in at any chapter.
            </p>
          </div>
        </div>

        <ol className="divide-y divide-line border-y border-line md:col-span-8">
          {sections.map((section, index) => {
            const text = blurb(section);
            const hasObject = getObjectsFor(experienceSlug, section.slug).length > 0;
            const isActive = section.id === activeSectionId;

            return (
              <li
                key={section.id}
                aria-current={isActive ? "step" : undefined}
                className={`relative transition-colors motion-reduce:transition-none ${
                  isActive
                    ? "bg-heritage-green/4.5 before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-heritage-green"
                    : ""
                }`}
              >
                <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3 py-8 pl-4 md:grid-cols-[4.5rem_minmax(0,1fr)_auto] md:gap-8 md:py-10 md:pl-6">
                  <span className="font-display text-heading-m leading-none text-ochre-deep">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <Link
                    to={`/experiences/${experienceSlug}?chapter=${section.slug}`}
                    className="group flex min-w-0 items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <h3 className="font-display text-heading-m leading-[1.1] transition-colors group-hover:text-heritage-green">
                        {section.title}
                      </h3>
                      {isActive && (
                        <p className="mt-2 font-sans text-label font-medium uppercase tracking-[0.14em] text-heritage-green">
                          Current chapter
                        </p>
                      )}
                      {text && (
                        <p className="mt-3 line-clamp-2 max-w-xl font-sans text-body-m leading-relaxed text-muted">
                          {text}
                        </p>
                      )}
                      {hasObject && (
                        <p className="mt-4 inline-flex items-center gap-3 font-sans text-label font-medium uppercase tracking-[0.16em] text-ochre-deep">
                          <span className="rounded-full border border-ochre/50 px-2 py-0.5">
                            3D
                          </span>
                          Includes an object to examine
                        </p>
                      )}
                    </div>

                    <span
                      aria-hidden="true"
                      className="shrink-0 text-heading-s text-ink/40 transition-all duration-300 group-hover:translate-x-1 group-hover:text-heritage-green"
                    >
                      →
                    </span>
                  </Link>

                  {onPlaySection && (
                    <button
                      type="button"
                      aria-label={`Play ${section.title}`}
                      onClick={() => onPlaySection(index)}
                      className={`grid min-h-11 min-w-11 place-items-center border transition-colors motion-reduce:transition-none md:flex md:items-center md:gap-2 md:px-3 ${
                        isActive
                          ? "border-heritage-green bg-heritage-green text-ivory"
                          : "border-line text-heritage-green hover:border-heritage-green hover:bg-heritage-green hover:text-ivory"
                      }`}
                    >
                      <Headphones size={17} strokeWidth={1.7} aria-hidden />
                      <span className="sr-only md:not-sr-only md:font-sans md:text-label md:font-medium md:uppercase md:tracking-widest">
                        Listen
                      </span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export default ChapterList;