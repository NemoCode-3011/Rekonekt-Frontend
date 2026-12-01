import { beforeEach, describe, expect, it, vi } from "vitest";

const httpMock = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("../../../services/api/client", () => ({ http: httpMock }));

import { getExhibitionNarration } from "./narration";

describe("exhibition narration API", () => {
  beforeEach(() => {
    httpMock.get.mockReset();
  });

  it("uses the exhibition narration endpoint and returns the wrapped data", async () => {
    const narration = {
      sectionId: 7,
      sectionTitle: "The bronze court",
      audioUrls: ["https://audio.example/chunk-1.mp3"],
    };
    const controller = new AbortController();
    httpMock.get.mockResolvedValue({ data: { message: "OK", data: narration } });

    await expect(
      getExhibitionNarration("rekò-exhibition", 7, controller.signal),
    ).resolves.toEqual(narration);

    expect(httpMock.get).toHaveBeenCalledWith(
      "/exhibitions/rek%C3%B2-exhibition/narration/7",
      { signal: controller.signal },
    );
  });
});
