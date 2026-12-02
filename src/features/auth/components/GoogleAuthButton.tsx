import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { useLocation, useNavigate } from "react-router-dom";
import { googleSignIn } from "../api";
import { useAuth } from "../auth-context";
import { ApiError } from "../../../services/api/client";

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

if (!clientId) {
  console.warn("VITE_GOOGLE_CLIENT_ID is not set, so Google sign-in is hidden.");
}

export default function GoogleAuthButton() {
  const navigate = useNavigate();
  const { setUser, showToast } = useAuth();
  const from = (useLocation().state as { from?: string } | null)?.from;

  // No client ID set up yet: show nothing instead of a broken button.
  if (!clientId) return null;

  function failed(message = "Google sign-in failed. Please try again.") {
    showToast(message, "error");
  }

  async function handleSuccess(credential?: string) {
    if (!credential) return failed();

    try {
      const user = await googleSignIn(credential);
      setUser(user);
      showToast("You're signed in.");
      navigate(
        user.role === "visitor" ? (from ?? "/") : "/admin/dashboard",
        { replace: true },
      );
    } catch (err) {
      failed(err instanceof ApiError ? err.message : undefined);
    }
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <div className="flex justify-center">
        <GoogleLogin
          size="large"
          onSuccess={(response) => handleSuccess(response.credential)}
          onError={failed}
        />
      </div>
    </GoogleOAuthProvider>
  );
}