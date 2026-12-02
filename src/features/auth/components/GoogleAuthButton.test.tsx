// @vitest-environment jsdom

import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthContext, type AuthContextValue } from "../auth-context";
import type { User } from "../types";
import { ApiError } from "../../../services/api/client";

const authApi = vi.hoisted(() => ({ googleSignIn: vi.fn() }));
vi.mock("../api", () => authApi);
vi.mock("@react-oauth/google", () => ({
  GoogleOAuthProvider: ({ children }: { children: ReactNode }) => (
    <>{children}</>
  ),
  GoogleLogin: ({
    onSuccess,
  }: {
    onSuccess: (response: { credential?: string }) => void;
  }) => (
    <button
      type="button"
      onClick={() => onSuccess({ credential: "google-id-token" })}
    >
      Continue with Google
    </button>
  ),
}));

vi.stubEnv("VITE_GOOGLE_CLIENT_ID", "test-google-client");
const { default: GoogleAuthButton } = await import("./GoogleAuthButton");

const visitor: User = {
  id: 9,
  name: "First-time visitor",
  email: "visitor@example.com",
  role: "visitor",
  preferred_language: "en",
  is_verified: true,
};

function makeAuth(
  overrides: Partial<AuthContextValue> = {},
): AuthContextValue {
  return {
    user: null,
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
    ...overrides,
  };
}

function renderGoogleButton(auth: AuthContextValue) {
  return render(
    <MemoryRouter initialEntries={["/auth/login"]}>
      <AuthContext.Provider value={auth}>
        <Routes>
          <Route path="/auth/login" element={<GoogleAuthButton />} />
          <Route path="/" element={<p>Visitor home</p>} />
          <Route path="/admin/dashboard" element={<p>Admin dashboard</p>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

describe("Google authentication button", () => {
  beforeEach(() => {
    authApi.googleSignIn.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
  });

  it("creates and signs in a first-time visitor without a signup mode", async () => {
    authApi.googleSignIn.mockResolvedValue(visitor);
    const auth = makeAuth();
    renderGoogleButton(auth);

    fireEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(await screen.findByText("Visitor home")).toBeInTheDocument();
    expect(authApi.googleSignIn).toHaveBeenCalledWith("google-id-token");
    expect(auth.setUser).toHaveBeenCalledWith(visitor);
    expect(auth.showToast).toHaveBeenCalledWith("You're signed in.");
  });

  it("routes an existing admin account to the admin dashboard", async () => {
    const admin: User = { ...visitor, role: "admin" };
    authApi.googleSignIn.mockResolvedValue(admin);
    renderGoogleButton(makeAuth());

    fireEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(await screen.findByText("Admin dashboard")).toBeInTheDocument();
    await waitFor(() =>
      expect(authApi.googleSignIn).toHaveBeenCalledWith("google-id-token"),
    );
  });

  it("shows the backend message when a staff account cannot use Google auth", async () => {
    const message =
      "Admin accounts must use their invitation to access the admin studio.";
    authApi.googleSignIn.mockRejectedValue(
      new ApiError(403, message, "ADMIN_GOOGLE_AUTH_UNAVAILABLE"),
    );
    const auth = makeAuth();
    renderGoogleButton(auth);

    fireEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    await waitFor(() => expect(auth.showToast).toHaveBeenCalledWith(message, "error"));
  });
});
