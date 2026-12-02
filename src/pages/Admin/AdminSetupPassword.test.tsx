// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { AuthContextValue } from "../../features/auth/auth-context";
import { AuthContext } from "../../features/auth/auth-context";
import type { User } from "../../features/auth/types";

const adminApi = vi.hoisted(() => ({ setupAdminPassword: vi.fn() }));
vi.mock("../../features/admin/api/team", () => adminApi);

import AdminSetupPassword from "./AdminSetupPassword";

const invitedAdmin: User = {
  id: 8,
  name: "Invited Admin",
  email: "private@example.com",
  role: "admin",
  preferred_language: "en",
  is_verified: true,
};

function authContext(
  overrides: Partial<AuthContextValue> = {},
): AuthContextValue {
  return {
    user: null,
    loading: false,
    authUnavailable: false,
    setUser: vi.fn(),
    refreshUser: vi.fn().mockResolvedValue(invitedAdmin),
    clearLocalSession: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
    sessionExpired: false,
    recheckSession: vi.fn().mockResolvedValue(true),
    leaveExpiredSession: vi.fn(),
    showToast: vi.fn(),
    ...overrides,
  };
}

describe("admin password setup", () => {
  afterEach(cleanup);

  it("refreshes the new session and redirects to the admin dashboard", async () => {
    const calls: string[] = [];
    adminApi.setupAdminPassword.mockImplementation(async () => {
      calls.push("setup");
    });
    const refreshUser = vi.fn(async () => {
      calls.push("refresh");
      return invitedAdmin;
    });
    const auth = authContext({ refreshUser });

    render(
      <MemoryRouter
        initialEntries={["/admin/setup-password?token=invite-token"]}
      >
        <AuthContext.Provider value={auth}>
          <Routes>
            <Route
              path="/admin/setup-password"
              element={<AdminSetupPassword />}
            />
            <Route
              path="/admin/dashboard"
              element={<p>Admin dashboard destination</p>}
            />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "secure-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Set password" }));

    expect(
      await screen.findByText("Admin dashboard destination"),
    ).toBeInTheDocument();
    expect(adminApi.setupAdminPassword).toHaveBeenCalledWith(
      "invite-token",
      "secure-password",
    );
    expect(refreshUser).toHaveBeenCalledOnce();
    await waitFor(() => expect(calls).toEqual(["setup", "refresh"]));
  });
});
