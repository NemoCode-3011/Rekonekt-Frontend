import { useMemo } from "react";
import { sanitizeStoryHtml } from "../../lib/richText";

interface RichTextProps {
  html: string | null | undefined;
  className?: string;
}

export default function RichText({ html, className = "" }: RichTextProps) {
  const clean = useMemo(() => sanitizeStoryHtml(html), [html]);
  return (
    <div
      className={`rich-text ${className}`}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}