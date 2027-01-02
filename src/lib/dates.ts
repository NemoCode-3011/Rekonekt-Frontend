// Years are read with `new Date(...)`, the same way the Explore page does it.
// A DATE column can arrive a day off depending on the server timezone, which
// only matters for dates right on 1 January or 31 December.
export function formatYear(date: string) {
  return new Date(date).getFullYear();
}

export function formatYearRange(start: string | null, end: string | null) {
  const from = start ? formatYear(start) : null;
  const to = end ? formatYear(end) : null;

  if (from && to) return from === to ? String(from) : `${from}–${to}`;
  if (from || to) return String(from ?? to);
  return null;
}

export function formatLongDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

interface LifeDates {
  birth_date: string | null;
  death_date: string | null;
  birth_display?: string | null;
  death_display?: string | null;
}

// How a life reads on the page: "1933–1999", "c. 1905–1960", "Born 1933",
// "Died 1999", or nothing at all. Written text ("c. 1905", "unknown") wins
// over the exact date, for people with no exact record.
export function lifeSpan(person: LifeDates) {
  const born =
    person.birth_display?.trim() ||
    (person.birth_date ? String(formatYear(person.birth_date)) : null);
  const died =
    person.death_display?.trim() ||
    (person.death_date ? String(formatYear(person.death_date)) : null);

  if (born && died) return `${born}–${died}`;
  if (born) return `Born ${born}`;
  if (died) return `Died ${died}`;
  return null;
}
