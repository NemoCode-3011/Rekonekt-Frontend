import type { PublishCheck } from "../api/workspace";

interface PublishChecksProps {
  checks: PublishCheck[] | null;
  checking: boolean;
  onRecheck: () => void;
}

// Groups the problems by chapter, keeping the exhibition's own first.
function byChapter(checks: PublishCheck[]) {
  const groups = new Map<string, PublishCheck[]>();
  for (const check of checks) {
    const heading =
      check.chapter_order == null
        ? "The exhibition"
        : `Chapter ${check.chapter_order}: ${check.chapter_title}`;
    groups.set(heading, [...(groups.get(heading) ?? []), check]);
  }
  return [...groups.entries()];
}

// A short to-do list of what a visitor could trust less: uncredited pictures,
// unsourced events and objects, empty chapters. It never blocks publishing.
export default function PublishChecks({ checks, checking, onRecheck }: PublishChecksProps) {
  if (checks === null) {
    return (
      <p className="font-sans text-body-s text-muted">
        {checking ? "Checking credits and sources…" : "Couldn't run the checks."}
      </p>
    );
  }

  const recheck = (
    <button
      type="button"
      onClick={onRecheck}
      disabled={checking}
      className="font-sans text-body-s underline underline-offset-4 hover:text-heritage-green disabled:opacity-50"
    >
      {checking ? "Checking…" : "Check again"}
    </button>
  );

  if (checks.length === 0) {
    return (
      <div className="flex flex-wrap items-center gap-4 border-l-2 border-heritage-green bg-heritage-green/5 px-4 py-3">
        <p className="font-sans text-body-s text-heritage-green">
          Every picture is credited and every event and object has a source.
        </p>
        {recheck}
      </div>
    );
  }

  return (
    <details className="border-l-2 border-ochre bg-ochre/5 px-4 py-3">
      <summary className="cursor-pointer font-sans text-body-s font-medium">
        {checks.length} {checks.length === 1 ? "thing" : "things"} to check before visitors see
        this
      </summary>

      <div className="mt-4 space-y-5">
        {byChapter(checks).map(([heading, items]) => (
          <div key={heading}>
            <h3 className="font-sans text-meta font-medium uppercase tracking-widest text-muted">
              {heading}
            </h3>
            <ul className="mt-2 space-y-1">
              {items.map((item) => (
                <li
                  key={`${item.kind}-${item.item_title}-${item.problem}`}
                  className="font-sans text-body-s"
                >
                  <span className="text-muted">{item.kind}:</span> {item.item_title}{" "}
                  <span className="text-ochre-deep">· {item.problem}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-4">{recheck}</div>
    </details>
  );
}
