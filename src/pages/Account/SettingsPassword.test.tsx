// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../services/api/client";
import { AuthContext, type AuthContextValue } from "../../features/auth/auth-context";
import type { User } from "../../features/auth/types";

const authApi = vi.hoisted(() => ({
  changePassword: vi.fn(),
  getCulturalGroups: vi.fn(),
  updateProfile: vi.fn(),
}));
vi.mock("../../features/auth/api", () => authApi);

import Settings from "./Settings";

const visitor: User = {
  id: 3,
  name: "Visitor",
  email: "visitor@example.com",
  role: "visitor",
  preferred_language: "en",
  is_verified: true,
};

function makeAuth(): AuthContextValue {
  return {
    user: visitor,
    loading: false,
    authUnavailable: false,
    setUser: vi.fn(),
    refreshUser: vi.fn().mockResolvedValue(visitor),
    clearLocalSession: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
    sessionExpired: false,
    recheckSession: vi.fn().mockResolvedValue(true),
    leaveExpiredSession: vi.fn(),
    showToast: vi.fn(),
  };
}

describe("account password settings", () => {
  beforeEach(() => {
    authApi.changePassword.mockReset();
    authApi.getCulturalGroups.mockResolvedValue([]);
    authApi.updateProfile.mockReset();
  });

  afterEach(cleanup);

  it("shows PASSWORD_REUSE beside the new password and allows retry", async () => {
    authApi.changePassword
      .mockRejectedValueOnce(
        new ApiError(
          400,
          "Choose a password you haven't used before.",
          "PASSWORD_REUSE",
        ),
      )
      .mockResolvedValueOnce({ code: "PASSWORD_CHANGED", message: "OK" });

    render(
      <AuthContext.Provider value={makeAuth()}>
        <Settings />
      </AuthContext.Provider>,
    );

    fireEvent.change(screen.getByLabelText("Current password"), {
      target: { value: "current-password" },
    });
    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "current-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "current-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Change password" }));

    expect(
      await screen.findByText("Choose a password you haven't used before."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Current password")).toHaveValue(
      "current-password",
    );

    fireEvent.change(screen.getByLabelText("New password"), {
      target: { value: "different-password" },
    });
    fireEvent.change(screen.getByLabelText("Confirm new password"), {
      target: { value: "different-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Change password" }));

    expect(
      await screen.findByText("Password updated successfully."),
    ).toBeInTheDocument();
    expect(authApi.changePassword).toHaveBeenNthCalledWith(
      2,
      "current-password",
      "different-password",
    );
  });
});
