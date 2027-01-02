export function toParagraphs(text: string | null | undefined) {
  return text?.split(/\n+/).filter(Boolean) ?? [];
}

// "National Archives · CC BY 4.0", or null when neither is known.
export function imageCredit(credit?: string | null, license?: string | null) {
  const parts = [credit?.trim(), license?.trim()].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}
