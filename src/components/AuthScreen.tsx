"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { IconLock, IconShield, IconUsers } from "./icons";
import { Logo, ThemeToggle } from "./ui";

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

function randomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const s = Array.from(bytes, (b) => chars[b % chars.length]).join("");
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}

export default function AuthScreen() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Algo correu mal.");
        setBusy(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Sem ligação ao servidor.");
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Painel de marca */}
      <section className="relative hidden overflow-hidden bg-[#1b1840] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(60% 50% at 20% 10%, rgba(183,137,58,.35), transparent 60%), radial-gradient(50% 50% at 90% 90%, rgba(139,127,242,.45), transparent 60%)",
          }}
        />
        <div className="relative flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-white/10 font-serif text-xl font-bold ring-1 ring-white/20">
            37
          </div>
          <div className="leading-tight">
            <div className="font-serif text-xl font-semibold">Quirawebsite</div>
            <div className="text-sm font-medium tracking-wide text-[#e6c37f]">Memorial do 37</div>
          </div>
        </div>
        <div className="relative max-w-md">
          <h1 className="font-serif text-4xl font-semibold leading-tight">
            Um lugar seguro para guardar o que nos une.
          </h1>
          <p className="mt-4 text-white/75">
            Fotos, vídeos e documentos do grupo, preservados com carinho. Partilha na Área Geral e guarda o
            que é só teu no Cofre Privado.
          </p>
          <ul className="mt-8 space-y-4 text-sm text-white/85">
            <li className="flex items-center gap-3"><IconUsers className="text-[#e6c37f]" /> Área partilhada por todos os membros</li>
            <li className="flex items-center gap-3"><IconLock className="text-[#e6c37f]" /> Cofre pessoal protegido por PIN extra</li>
            <li className="flex items-center gap-3"><IconShield className="text-[#e6c37f]" /> Acesso apenas com utilizador, senha e código</li>
          </ul>
        </div>
        <p className="relative text-xs text-white/50">© Quirawebsite Memorial do 37</p>
      </section>

      {/* Formulário */}
      <section className="relative flex items-center justify-center px-5 py-10">
        <div className="absolute right-4 top-4"><ThemeToggle /></div>
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo size="lg" /></div>
          <h2 className="font-serif text-3xl font-semibold">
            {mode === "login" ? "Bem-vindo de volta" : "Junta-te ao memorial"}
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            {mode === "login"
              ? "Entra com o teu utilizador, senha e código único de acesso."
              : "Cria a tua conta com o convite do grupo."}
          </p>

          <div className="mt-6 grid grid-cols-2 rounded-xl border border-line bg-surface2 p-1 text-sm font-medium">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => { setMode(m); setError(""); }}
                className={`rounded-lg py-2 transition ${mode === m ? "bg-surface shadow-sm" : "text-muted hover:text-fg"}`}
              >
                {m === "login" ? "Entrar" : "Criar conta"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4" key={mode}>
            <Field label="Nome de utilizador">
              <input className="input" name="username" autoComplete="username" required placeholder="ex.: quira37" />
            </Field>
            {mode === "register" && (
              <Field label="E-mail" hint="Para receberes avisos de novos ficheiros.">
                <input className="input" type="email" name="email" autoComplete="email" required placeholder="nome@exemplo.com" />
              </Field>
            )}
            <Field label="Senha" hint={mode === "register" ? "Mínimo de 8 caracteres." : undefined}>
              <input
                className="input"
                type="password"
                name="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
                minLength={mode === "register" ? 8 : undefined}
                placeholder="••••••••"
              />
            </Field>
            <Field
              label="Código único de acesso"
              hint={mode === "register" ? "O teu código pessoal (6-24 letras/números). Guarda-o bem." : undefined}
            >
              <div className="flex gap-2">
                <input
                  className="input font-mono uppercase tracking-widest"
                  name="code"
                  required
                  autoComplete="off"
                  placeholder="XXXX-XXXX"
                  value={mode === "register" ? code : undefined}
                  onChange={mode === "register" ? (e) => setCode(e.target.value) : undefined}
                />
                {mode === "register" && (
                  <button type="button" className="btn-ghost shrink-0" onClick={() => setCode(randomCode())}>
                    Gerar
                  </button>
                )}
              </div>
            </Field>
            {mode === "register" && (
              <>
                <Field label="PIN do Cofre Privado" hint="4 a 8 dígitos. Será pedido sempre que abrires o cofre.">
                  <input
                    className="input tracking-[0.4em]"
                    type="password"
                    inputMode="numeric"
                    name="pin"
                    required
                    pattern="\d{4,8}"
                    maxLength={8}
                    autoComplete="off"
                    placeholder="••••"
                  />
                </Field>
                <Field label="Convite do grupo" hint="Pede o convite a um membro do grupo.">
                  <input className="input font-mono uppercase" name="invite" required autoComplete="off" placeholder="CÓDIGO DO GRUPO" />
                </Field>
              </>
            )}

            {error && (
              <p className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger" role="alert">
                {error}
              </p>
            )}

            <button className="btn-primary w-full" disabled={busy}>
              {busy ? "A processar…" : mode === "login" ? "Entrar" : "Criar conta"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
