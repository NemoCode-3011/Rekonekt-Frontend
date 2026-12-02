import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { setupAdminPassword } from "../../features/admin/api/team";
import { useAuth } from "../../features/auth/auth-context";
import {
  ApiError,
  getApiErrorMessage,
  getApiFieldErrors,
} from "../../services/api/client";

export default function AdminSetupPassword() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [saving, setSaving] = useState(false);
  const [complete, setComplete] = useState(false);
  const [autoSignInFailed, setAutoSignInFailed] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setPasswordError("");
    if (password.length < 8) {
      setPasswordError("Your password must be at least 8 characters.");
      return;
    }
    if (!token) {
      setError("This setup link is missing its token. Ask a super admin to send a new invitation.");
      return;
    }

    setSaving(true);
    try {
      await setupAdminPassword(token, password);
      try {
        const user = await refreshUser();
        if (user.role === "admin" || user.role === "super admin") {
          navigate("/admin/dashboard", { replace: true });
          return;
        }
      } catch {
        // The password was set; offer a sign-in route if session refresh fails.
      }
      setAutoSignInFailed(true);
      setComplete(true);
    } catch (caught) {
      const apiError =
        caught instanceof ApiError
          ? caught
          : new ApiError(0, "We’re having trouble connecting. Try again shortly.");
      const fieldErrors = getApiFieldErrors(caught);
      setPasswordError(
        fieldErrors.password ??
          fieldErrors.newPassword ??
          (apiError.code === "PASSWORD_TOO_SHORT"
            ? apiError.message
            : ""),
      );
      if (!fieldErrors.password && !fieldErrors.newPassword) {
        setError(
          getApiErrorMessage(
            apiError,
            "We couldn't set your password. Please try again.",
          ),
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-ivory px-5 py-12">
      <section className="w-full max-w-md">
        <Link to="/" className="font-display text-heading-s tracking-wide text-ink">
          REKÒ
        </Link>
        {complete ? (
          <div className="mt-12">
            <h1 className="font-display text-heading-l leading-tight">
              Your password is ready.
            </h1>
            <p role="status" className="mt-4 text-body-m text-muted">
              {autoSignInFailed
                ? "Your password is set, but automatic sign-in couldn’t be confirmed. Please sign in to the REKÒ admin studio."
                : "You can now sign in to the REKÒ admin studio."}
            </p>
            <Link
              to="/admin/login"
              className="mt-8 inline-flex h-12 items-center bg-heritage-green px-6 font-sans text-body-s font-medium text-ivory hover:bg-deep-forest"
            >
              Go to admin sign in
            </Link>
          </div>
        ) : (
          <>
            <h1 className="mt-12 font-display text-heading-l leading-tight">
              Set up your admin password.
            </h1>
            <p className="mt-4 text-body-m text-muted">
              Choose a password with at least 8 characters.
            </p>
            <form onSubmit={handleSubmit} className="mt-10 space-y-5">
              <Input
                label="Password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  setPasswordError("");
                }}
                error={passwordError}
              />
              {error && (
                <p role="alert" className="text-body-s text-error">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={saving} className="w-full">
                {saving ? "Setting password…" : "Set password"}
              </Button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
