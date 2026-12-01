// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ChapterList from "./ChapterList";
import type { Section } from "../types/sections";

const section: Section = {
  id: 21,
  exhibition_id: 3,
  title: "The bronze court",
  slug: "bronze-court",
  introduction: "A chapter in the exhibition.",
  section_order: 0,
  hero_image_url: null,
};

describe("exhibition chapter list", () => {
  afterEach(cleanup);

  it("plays a chapter without following its separate experience link", () => {
    const onPlaySection = vi.fn();
    render(
      <MemoryRouter initialEntries={["/exhibitions/test"]}>
        <Routes>
          <Route
            path="/exhibitions/test"
            element={
              <ChapterList
                experienceSlug="test"
                sections={[section]}
                onPlaySection={onPlaySection}
              />
            }
          />
          <Route path="/experiences/:slug" element={<p>Experience page</p>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Play The bronze court" }));

    expect(onPlaySection).toHaveBeenCalledWith(0);
    expect(screen.getByRole("heading", { name: "Chapters" })).toBeInTheDocument();
    expect(screen.queryByText("Experience page")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /The bronze court/ }),
    ).toHaveAttribute("href", "/experiences/test?chapter=bronze-court");
  });
});
