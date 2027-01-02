export function toParagraphs(text: string | null | undefined) {
  return text?.split(/\n+/).filter(Boolean) ?? [];
}
