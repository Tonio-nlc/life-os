"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Mode = "connexion" | "creation";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("connexion");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);

    const supabase = createClient();
    const result =
      mode === "connexion"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    setPending(false);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <main className="mx-auto flex min-h-full max-w-[460px] flex-col justify-center px-4 py-16">
      <p className="font-display text-[21px] font-bold uppercase tracking-[0.12em]">
        Système
      </p>
      <h1 className="mt-6 text-xl font-semibold text-[#EEF3F8]">
        {mode === "connexion" ? "Connexion" : "Créer le compte"}
      </h1>
      <p className="mt-2 text-sm text-[#8A97A8]">
        Compte unique. Une fois créé, reviens ici chaque soir.
      </p>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-3">
        <label className="text-xs font-medium text-[#8A97A8]">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-[11px] border border-white/[0.08] bg-[#0D1219] px-3.5 py-3 text-sm text-[#EEF3F8] outline-none focus:border-[#48A9F8]"
          />
        </label>
        <label className="text-xs font-medium text-[#8A97A8]">
          Mot de passe
          <input
            type="password"
            required
            minLength={6}
            autoComplete={
              mode === "connexion" ? "current-password" : "new-password"
            }
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-[11px] border border-white/[0.08] bg-[#0D1219] px-3.5 py-3 text-sm text-[#EEF3F8] outline-none focus:border-[#48A9F8]"
          />
        </label>

        {error && (
          <p className="text-sm text-[#F07178]" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-2 rounded-[11px] bg-[#EEF3F8] px-4 py-3 text-sm font-semibold text-[#0A0E14] disabled:opacity-60"
        >
          {pending
            ? "…"
            : mode === "connexion"
              ? "Entrer"
              : "Créer mon compte"}
        </button>
      </form>

      <button
        type="button"
        onClick={() => {
          setMode(mode === "connexion" ? "creation" : "connexion");
          setError(null);
        }}
        className="mt-5 text-left text-sm text-[#8A97A8] underline-offset-2 hover:underline"
      >
        {mode === "connexion"
          ? "Premier lancement ? Créer le compte"
          : "Déjà un compte ? Se connecter"}
      </button>
    </main>
  );
}
