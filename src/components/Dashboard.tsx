"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { SessionUser } from "@/lib/shared";
import FileBrowser from "./FileBrowser";
import { IconLock, IconLogout, IconShield, IconUnlock, IconUsers } from "./icons";
import { Logo, Modal, ThemeToggle } from "./ui";

type Tab = "shared" | "vault";

function UnlockModal({ onClose, onUnlocked }: { onClose: () => void; onUnlocked: (until: string) => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/vault", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setPin("");
      return setError(body.error ?? "Não foi possível desbloquear.");
    }
    onUnlocked(body.until);
  }

  return (
    <Modal title="Desbloquear Cofre Privado" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4 p-5">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brandsoft text-brand">
          <IconLock width={26} height={26} />
        </div>
        <p className="text-center text-sm text-muted">Introduz o teu PIN pessoal. Só tu tens acesso ao conteúdo do cofre.</p>
        <input
          className="input text-center text-2xl tracking-[0.5em]"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          maxLength={8}
          pattern="\d{4,8}"
          required
          placeholder="••••"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          aria-label="PIN do cofre"
        />
        {error && <p className="rounded-xl bg-danger/10 px-3.5 py-2.5 text-center text-sm text-danger" role="alert">{error}</p>}
        <div className="flex gap-2">
          <button type="button" className="btn-ghost flex-1" onClick={onClose}>Cancelar</button>
          <button className="btn-primary flex-1" disabled={busy || pin.length < 4}>
            <IconUnlock width={18} height={18} /> {busy ? "A verificar…" : "Desbloquear"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Dashboard({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("shared");
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [unlockOpen, setUnlockOpen] = useState(false);

  const unlocked = until !== null && until > now;

  useEffect(() => {
    fetch("/api/vault")
      .then((r) => r.json())
      .then((b) => b.until && setUntil(new Date(b.until).getTime()))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (until === null) return;
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, [until]);

  const onLocked = useCallback(() => setUntil(null), []);

  async function lock() {
    await fetch("/api/vault", { method: "DELETE" });
    setUntil(null);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  }

  const minsLeft = until ? Math.max(1, Math.ceil((until - now) / 60000)) : 0;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-sm sm:flex">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-brand text-xs font-bold uppercase text-white dark:text-[#14121f]">
                {user.username[0]}
              </span>
              {user.username}
            </span>
            <ThemeToggle />
            <button className="btn-ghost !p-2.5" onClick={logout} aria-label="Sair" title="Sair">
              <IconLogout />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
        <div className="mb-6">
          <p className="text-sm text-gold">Olá, {user.username} 👋</p>
          <h1 className="font-serif text-2xl font-semibold sm:text-3xl">
            {tab === "shared" ? "Área Geral" : "Cofre Privado"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {tab === "shared"
              ? "Memórias partilhadas por todos os membros do grupo."
              : "Os teus ficheiros pessoais. Ninguém mais os consegue ver."}
          </p>
        </div>

        <nav className="mb-6 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-1 sm:inline-grid sm:min-w-[22rem]" aria-label="Secções">
          {(
            [
              ["shared", "Área Geral", <IconUsers key="u" width={18} height={18} />],
              ["vault", "Meu Cofre", unlocked ? <IconUnlock key="l" width={18} height={18} /> : <IconLock key="l" width={18} height={18} />],
            ] as const
          ).map(([key, label, icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              aria-current={tab === key}
              className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                tab === key ? "bg-brand text-white shadow dark:text-[#14121f]" : "text-muted hover:bg-surface2 hover:text-fg"
              }`}
            >
              {icon} {label}
            </button>
          ))}
        </nav>

        {tab === "shared" && <FileBrowser key="shared" scope="shared" currentUserId={user.id} onLocked={onLocked} />}

        {tab === "vault" &&
          (unlocked ? (
            <div>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-brandsoft px-4 py-3 text-sm">
                <span className="flex items-center gap-2 font-medium text-brand">
                  <IconShield width={18} height={18} /> Cofre desbloqueado · bloqueia automaticamente em ~{minsLeft} min
                </span>
                <button className="btn-ghost !py-1.5" onClick={lock}>
                  <IconLock width={16} height={16} /> Bloquear agora
                </button>
              </div>
              <FileBrowser key="vault" scope="vault" currentUserId={user.id} onLocked={onLocked} />
            </div>
          ) : (
            <div className="card mx-auto flex max-w-lg flex-col items-center gap-4 px-6 py-14 text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-brandsoft text-brand">
                <IconLock width={30} height={30} />
              </span>
              <h2 className="font-serif text-2xl font-semibold">Cofre trancado</h2>
              <p className="max-w-sm text-sm text-muted">
                Este espaço é só teu. Para o abrir, confirma o teu PIN pessoal — mesmo estando com sessão iniciada.
              </p>
              <button className="btn-primary" onClick={() => setUnlockOpen(true)}>
                <IconUnlock width={18} height={18} /> Desbloquear cofre
              </button>
            </div>
          ))}
      </main>

      <footer className="mx-auto max-w-7xl px-4 pb-8 pt-4 text-center text-xs text-muted">
        Quirawebsite Memorial do 37 · arquivo digital do grupo
      </footer>

      {unlockOpen && (
        <UnlockModal
          onClose={() => setUnlockOpen(false)}
          onUnlocked={(u) => {
            setUntil(new Date(u).getTime());
            setNow(Date.now());
            setUnlockOpen(false);
          }}
        />
      )}
    </div>
  );
}
