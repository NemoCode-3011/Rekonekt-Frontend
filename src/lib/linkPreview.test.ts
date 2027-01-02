import { describe, expect, it } from "vitest";
import { isPreviewBot, plainText, previewPage, previewTags } from "./linkPreview";

const benin = {
  title: "The Benin Empire",
  subtitle: "Eight centuries of kings, bronze and memory",
  description: "<p>The long story.</p>",
  cover_image_url: "https://cdn.example/cover.jpg",
  sections: [
    {
      slug: "the-sacred-court",
      title: "The Sacred Court",
      introduction: "<p>Inside the palace, the Oba&nbsp;was <strong>sacred</strong>.</p>",
      hero_image_url: null,
    },
  ],
};

describe("link previews", () => {
  it("knows preview apps from people", () => {
    expect(isPreviewBot("WhatsApp/2.23.20.0 A")).toBe(true);
    expect(isPreviewBot("facebookexternalhit/1.1")).toBe(true);
    expect(isPreviewBot("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari")).toBe(false);
    expect(isPreviewBot(null)).toBe(false);
  });

  it("describes a whole exhibition", () => {
    const tags = previewTags(benin, null, "https://reko-tan.vercel.app/exhibitions/the-benin-empire");
    expect(tags.title).toBe("The Benin Empire");
    expect(tags.description).toBe("Eight centuries of kings, bronze and memory");
    expect(tags.image).toBe("https://cdn.example/cover.jpg");
  });

  it("describes one chapter, falling back to the cover picture", () => {
    const tags = previewTags(benin, "the-sacred-court", "https://x");
    expect(tags.title).toBe("The Sacred Court · The Benin Empire");
    expect(tags.description).toBe("Inside the palace, the Oba was sacred.");
    expect(tags.image).toBe("https://cdn.example/cover.jpg");
  });

  it("uses the general REKÒ card when the exhibition can't be loaded", () => {
    const tags = previewTags(null, null, "https://x");
    expect(tags.title).toContain("REKÒ");
    expect(tags.image).toBe("https://reko-tan.vercel.app/share-card.png");
  });

  it("shortens long text at a word and escapes the page", () => {
    expect(plainText("one two three four", 9)).toBe("one two…");
    const page = previewPage({ title: 'Oba "Ewuare" <I>', description: "a & b", image: "https://i", url: "https://u" });
    expect(page).toContain('content="Oba &quot;Ewuare&quot; &lt;I&gt; | REKÒ"');
    expect(page).toContain("a &amp; b");
  });
});
