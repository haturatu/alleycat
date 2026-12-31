import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { hasRole, isAuthed, pb } from "@cms/lib/pb";
import { AdminButton, AdminTextField } from "@cms/ui/AriaControls";
import FormStatusMessage from "@cms/ui/FormStatusMessage";
import useAdminPageTitle from "@cms/useAdminPageTitle";
import "@cms/styles/index.css";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionValid, setSessionValid] = useState(false);
  const navigate = useNavigate();

  useAdminPageTitle("Login");

  useEffect(() => {
    let active = true;
    const validateSession = async () => {
      if (!isAuthed()) {
        if (active) setCheckingSession(false);
        return;
      }
      try {
        await pb.collection("cms_users").authRefresh();
        if (hasRole(["admin", "editor"])) {
          if (active) setSessionValid(true);
        } else {
          pb.authStore.clear();
        }
      } catch {
        pb.authStore.clear();
      } finally {
        if (active) setCheckingSession(false);
      }
    };
    void validateSession();
    return () => {
      active = false;
    };
  }, []);

  if (checkingSession) return null;
  if (sessionValid) return <Navigate to="/posts" replace />;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await pb.collection("cms_users").authWithPassword(email, password);
      navigate("/posts");
    } catch (err) {
      setError("Sign-in failed. Check your email address and password.");
    }
  };

  return (
    <div className="admin-login">
      <div className="admin-login-shell">
        <section className="admin-stack">
          <p className="admin-eyebrow">Admin</p>
          <h1>Shape the next publish cycle with intention.</h1>
          <p>
            Sign in to manage posts, pages, media, and site settings.
          </p>
          <p className="mdst-muted">Write clearly. Review quickly. Publish with less friction.</p>
          <div className="admin-login-metrics">
            <article className="mdst-card mdst-card--sm">
              <div className="mdst-card__body admin-stack">
                <span className="admin-section-label">Workspace</span>
                <strong>Calm</strong>
                <p>Focused editing surfaces with operational controls close at hand.</p>
              </div>
            </article>
            <article className="mdst-card mdst-card--sm">
              <div className="mdst-card__body admin-stack">
                <span className="admin-section-label">Access</span>
                <strong>Role-based</strong>
                <p>Admins and editors enter the same publishing room with clear boundaries.</p>
              </div>
            </article>
          </div>
        </section>
        <form onSubmit={submit} className="mdst-card">
          <div className="mdst-card__header">
            <p className="admin-section-label">Secure Access</p>
            <h2>Admin Sign In</h2>
            <p className="admin-note">Use your CMS credentials to enter the editorial workspace.</p>
          </div>
          <div className="mdst-card__body admin-stack">
            <AdminTextField label="Email" value={email} onChange={setEmail} type="email" name="email" autoComplete="username" spellCheck={false} required />
            <AdminTextField
              label="Password"
              value={password}
              onChange={setPassword}
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
            <FormStatusMessage error={error} />
            <AdminButton variant="solid" type="submit">
              Sign In
            </AdminButton>
          </div>
        </form>
      </div>
    </div>
  );
}
