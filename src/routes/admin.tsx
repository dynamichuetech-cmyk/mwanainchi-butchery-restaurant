import { shareImageMeta } from "@/lib/share-images";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { requireAdminAccess } from "@/lib/auth.functions";
import { authError, authRedirect } from "@/lib/auth-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin")({
  head: ({ matches }) => ({
    meta: [
      ...shareImageMeta("admin", matches[0]?.context.shareOrigin),
      { title: "Private sign in | Mwanainchi" },
      { name: "description", content: "Restricted Mwanainchi business access." },
      { property: "og:title", content: "Private sign in | Mwanainchi" },
      { property: "og:description", content: "Restricted business access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (!auth.isAuthenticated) return;
    let active = true;
    void requireAdminAccess().then(
      () => { if (active) void navigate({ to: "/admin/dashboard", replace: true }); },
      () => { /* Signed in without a business role: leave the form usable. */ },
    );
    return () => { active = false; };
  }, [auth.isAuthenticated, navigate]);

  async function forgot() {
    setError("");
    setInfo("");
    if (!/^\S+@\S+\.\S+$/.test(email)) { setError("Enter your email above first."); return; }
    setBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: authRedirect("/reset-password") });
    setBusy(false);
    if (resetError) { setError(authError(resetError)); return; }
    setInfo("If this email has business access, a password reset link is on its way.");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await auth.login(email, password);
    } catch (loginError) {
      setError(authError(loginError));
      setBusy(false);
      return;
    }
    setBusy(false);
    try {
      await requireAdminAccess();
      await navigate({ to: "/admin/dashboard", replace: true });
    } catch {
      setError("This account is not authorised for the admin dashboard.");
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <LockKeyhole className="mb-5 h-8 w-8 text-muted-foreground" />
      <p className="text-sm font-semibold text-muted-foreground">Mwanainchi · Business access</p>
      <h1 className="mt-2 text-3xl font-bold">Private sign in</h1>
      {auth.isLoading ? (
        <p role="status" className="mt-6">Checking access…</p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-5">
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {info && <p role="status" className="text-sm font-medium text-foreground">{info}</p>}
          <label className="block text-sm">
            Email
            <Input required type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="block text-sm">
            Password
            <div className="relative">
              <Input required type={visible ? "text" : "password"} autoComplete="current-password" className="pr-12" value={password} onChange={(e) => setPassword(e.target.value)} />
              <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>
                {visible ? <EyeOff /> : <Eye />}
              </Button>
            </div>
          </label>
          <Button disabled={busy} className="w-full">{busy ? "Checking access…" : "Sign in"}</Button>
          <Button type="button" variant="link" className="px-0" disabled={busy} onClick={() => void forgot()}>Forgot or set password</Button>
        </form>
      )}
    </div>
  );
}
