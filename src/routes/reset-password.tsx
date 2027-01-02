import { shareImageMeta } from "@/lib/share-images";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { adminRole, authError } from "@/lib/auth-rules";
import { useAuth } from "@/lib/auth";

const RECOVERY_KEY = "mw-password-recovery";

export const Route = createFileRoute("/reset-password")({
  head: ({ matches }) => ({
    meta: [...shareImageMeta("reset", matches[0]?.context.shareOrigin),
      { title: "Set a new password | Mwanainchi" },
      { name: "description", content: "Choose a new password for your Mwanainchi account." },
      { property: "og:title", content: "Set a new password | Mwanainchi" },
      { property: "og:description", content: "Choose a new password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Reset,
});

function Reset() {
  const [pw, setPw] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [checked, setChecked] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [busy, setBusy] = useState(false);
  const { session, role } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const markRecovery = () => {
      try { sessionStorage.setItem(RECOVERY_KEY, "true"); } catch { /* storage blocked */ }
      if (active) setRecovery(true);
    };
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") markRecovery();
    });
    void (async () => {
      const query = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.slice(1));
      let stored = false;
      try { stored = sessionStorage.getItem(RECOVERY_KEY) === "true"; } catch { /* storage blocked */ }
      const fromHash = hash.get("type") === "recovery";
      const tokenHash = query.get("token_hash");
      const code = query.get("code");

      if (fromHash || stored || (query.get("type") === "recovery" && !tokenHash)) markRecovery();
      if (tokenHash && query.get("type") === "recovery") {
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
        if (!error) markRecovery();
      } else if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) markRecovery();
      }

      const { data: current } = await supabase.auth.getSession();
      if (!active) return;
      if (current.session && (stored || fromHash)) setRecovery(true);
      setChecked(true);
    })();
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recovery || !session) { toast.error("Open a valid password reset link from your email."); return; }
    if (pw.length < 8) { toast.error("Choose a password with at least 8 characters."); return; }
    if (pw !== confirmation) { toast.error("Passwords do not match."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) { toast.error(authError(error)); return; }
    try { sessionStorage.removeItem(RECOVERY_KEY); } catch { /* storage blocked */ }
    toast.success("Password updated");
    await navigate({ to: adminRole(role) ? "/admin/dashboard" : "/account", replace: true });
  };

  const invalidLink = checked && (!recovery || !session);

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <h1 className="text-4xl font-bold">Set a new password</h1>
      <form onSubmit={submit} className="mt-8 space-y-4 rounded-3xl bg-card p-8 shadow-warm">
        {invalidLink && (
          <p role="alert" className="text-sm text-destructive">
            Open the password reset link sent to your email. Reset links expire after a short time and can only be used once.
          </p>
        )}
        {!checked && <p role="status" className="text-sm text-muted-foreground">Checking your reset link…</p>}
        <label className="block text-sm">
          New password
          <Input required type="password" minLength={8} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        </label>
        <label className="block text-sm">
          Confirm password
          <Input required type="password" autoComplete="new-password" aria-label="Confirm password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
        </label>
        <Button disabled={busy || !recovery || !session} className="w-full rounded-full font-bold">{busy ? "Updating…" : "Update password"}</Button>
      </form>
    </div>
  );
}
