import { beforeEach, describe, expect, it, vi } from "vitest";

const httpMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("../../../services/api/client", () => ({ http: httpMock }));

import { updateAdminStory } from "./stories";
import { updateChapter, updateExhibition } from "./workspace";

describe("emptying a field in an edit form clears it", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends blank exhibition fields as null", async () => {
    await updateExhibition(4, {
      title: " Benin ",
      subtitle: "",
      description: "Kept",
      coverImageUrl: "  ",
    });

    expect(httpMock.patch).toHaveBeenCalledWith("/exhibitions/4", {
      title: "Benin",
      subtitle: null,
      description: "Kept",
      coverImageUrl: null,
    });
  });

  it("sends blank chapter fields as null", async () => {
    await updateChapter(9, { title: "Chapter", introduction: "", heroImageUrl: "" });

    expect(httpMock.patch).toHaveBeenCalledWith("/sections/9", {
      title: "Chapter",
      introduction: null,
      heroImageUrl: null,
    });
  });

  it("sends image credits the form has, and clears blank ones", async () => {
    await updateChapter(9, {
      title: "Chapter",
      heroImageUrl: "https://cdn.example/hero.jpg",
      heroImageCredit: "National Archives",
      heroImageLicense: "",
    });

    expect(httpMock.patch).toHaveBeenCalledWith("/sections/9", {
      title: "Chapter",
      heroImageUrl: "https://cdn.example/hero.jpg",
      heroImageCredit: "National Archives",
      heroImageLicense: null,
    });
  });

  it("leaves out story fields the form doesn't have, so they aren't wiped", async () => {
    await updateAdminStory(3, {
      title: "Story",
      content: "Body",
      category: "history",
      excerpt: "",
      imageCredit: "Photo by Ade",
    });

    const sent = httpMock.patch.mock.calls[0][1];
    expect(sent).toMatchObject({ title: "Story", excerpt: null, coverImageCredit: "Photo by Ade" });
    expect(sent).not.toHaveProperty("bodyImageAlt");
    expect(sent).not.toHaveProperty("bodyImageCredit");
  });
});
