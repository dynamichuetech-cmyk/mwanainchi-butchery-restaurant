import { shareImageMeta } from "@/lib/share-images";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

import { authError } from "@/lib/auth-rules";
import { useAuth } from "@/lib/auth";
import { passwordRecoveryDestination } from "@/lib/password-recovery";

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
  const [busy, setBusy] = useState(false);
  const { session, isLoading, isPasswordRecovery: recovery, finishPasswordRecovery, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recovery || !session) { toast.error("Open a valid password reset link from your email."); return; }
    if (pw.length < 8) { toast.error("Use a password with at least 8 characters."); return; }
    if (pw !== confirmation) { toast.error("Passwords do not match."); return; }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) { toast.error(authError(error)); return; }
      const identity = await refreshProfile();
      finishPasswordRecovery();
      toast.success("Password updated");
      await navigate({ to: passwordRecoveryDestination(identity.role, identity.riderStatus), replace: true });
    } catch (error) {
      toast.error(authError(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <h1 className="text-4xl font-bold">Set a new password</h1>
      <form onSubmit={submit} className="mt-8 space-y-4 rounded-3xl bg-card p-8 shadow-warm">
        {isLoading ? <p role="status" className="text-sm text-muted-foreground">Checking your reset link…</p> : (!recovery || !session) && <div role="alert" className="space-y-3 text-sm"><p className="text-destructive">This reset link is missing, invalid or expired. Request a new link from your sign-in page.</p><Link to="/auth" search={{ kind: "customer" }} className="inline-block underline">Go to sign in</Link></div>}
        <Input required type="password" autoComplete="new-password" minLength={8} placeholder="New password" aria-label="New password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <Input required type="password" autoComplete="new-password" placeholder="Confirm password" aria-label="Confirm password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
        <Button disabled={busy || isLoading || !recovery || !session} className="w-full rounded-full font-bold">{busy ? "Updating…" : "Update password"}</Button>
      </form>
    </div>
  );
}
