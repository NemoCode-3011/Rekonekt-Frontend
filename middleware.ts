import { next } from "@vercel/functions";
import { isPreviewBot, previewPage, previewTags, SITE_URL, type PreviewExperience } from "./src/lib/linkPreview.js";

// Only exhibition and chapter links get their own preview card.
export const config = {
  matcher: ["/exhibitions/:slug", "/experiences/:slug"],
};

const API = "https://reko-backend-yuqz.onrender.com";

async function loadExperience(slug: string) {
  try {
    // The backend can be slow to wake up; a preview app won't wait long, so
    // give up after a few seconds and show the general REKÒ card instead.
    const response = await fetch(`${API}/experiences/${encodeURIComponent(slug)}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: PreviewExperience };
    return body.data ?? null;
  } catch {
    return null;
  }
}

export default async function middleware(request: Request) {
  // People get the normal app; only preview apps get the small tag page.
  if (!isPreviewBot(request.headers.get("user-agent"))) return next();

  const url = new URL(request.url);
  const slug = url.pathname.split("/")[2] ?? "";
  const experience = slug ? await loadExperience(slug) : null;
  const pageUrl = `${SITE_URL}${url.pathname}${url.search}`;

  return new Response(previewPage(previewTags(experience, url.searchParams.get("chapter"), pageUrl)), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300",
    },
  });
}
