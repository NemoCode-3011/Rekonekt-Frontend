// Builds the small page that WhatsApp, X, LinkedIn and the like read when
// someone shares a REKÒ link. They don't run JavaScript, so without this every
// link would preview as the same bare site title. Used by /middleware.ts.

export const SITE_URL = "https://reko-tan.vercel.app";

// Apps that fetch a page only to draw its preview card.
const PREVIEW_BOTS =
  /facebookexternalhit|facebot|twitterbot|whatsapp|linkedinbot|slackbot|telegrambot|discordbot|pinterest|redditbot|applebot|skypeuripreview|embedly|vkshare|snapchat/i;

export function isPreviewBot(userAgent: string | null) {
  return PREVIEW_BOTS.test(userAgent ?? "");
}

export interface PreviewExperience {
  title: string;
  subtitle: string | null;
  description: string | null;
  cover_image_url: string | null;
  sections?: {
    slug: string;
    title: string;
    introduction: string | null;
    hero_image_url: string | null;
  }[];
}

export interface PreviewTags {
  title: string;
  description: string;
  image: string;
  url: string;
}

const FALLBACK: Omit<PreviewTags, "url"> = {
  title: "REKÒ — Know Your Roots. Own Your Future.",
  description: "Explore Nigeria's history through free exhibitions, stories, 3D objects and audio guides.",
  image: `${SITE_URL}/share-card.png`,
};

// Rich text to a short plain sentence for a preview card.
export function plainText(html: string | null | undefined, max = 180) {
  if (!html) return "";
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    // A tag next to punctuation ("sacred</strong>.") leaves a stray space.
    .replace(/ ([.,;:!?])/g, "$1")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : max)}…`;
}

// Picks the title, words and picture for an exhibition, or one of its chapters.
export function previewTags(
  experience: PreviewExperience | null,
  chapterSlug: string | null,
  url: string,
): PreviewTags {
  if (!experience) return { ...FALLBACK, url };

  const chapter = chapterSlug
    ? experience.sections?.find((section) => section.slug === chapterSlug)
    : undefined;

  const description =
    plainText(chapter?.introduction) ||
    plainText(experience.subtitle) ||
    plainText(experience.description) ||
    FALLBACK.description;

  return {
    title: chapter ? `${chapter.title} · ${experience.title}` : experience.title,
    description,
    image: chapter?.hero_image_url || experience.cover_image_url || FALLBACK.image,
    url,
  };
}

function escape(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function previewPage(tags: PreviewTags) {
  const title = escape(`${tags.title} | REKÒ`);
  const description = escape(tags.description);
  const image = escape(tags.image);
  const url = escape(tags.url);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<meta name="description" content="${description}" />
<link rel="canonical" href="${url}" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="REKÒ" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${description}" />
<meta property="og:image" content="${image}" />
<meta property="og:url" content="${url}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${title}" />
<meta name="twitter:description" content="${description}" />
<meta name="twitter:image" content="${image}" />
</head>
<body><a href="${url}">${title}</a></body>
</html>`;
}
