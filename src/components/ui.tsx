"use client";

import { useEffect, useState, type ReactNode } from "react";
import { IconMoon, IconSun, IconX } from "./icons";

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const big = size === "lg";
  return (
    <div className="flex items-center gap-3">
      <div
        className={`grid shrink-0 place-items-center rounded-xl bg-brand font-serif font-bold text-white dark:text-[#14121f] ${
          big ? "h-12 w-12 text-xl" : "h-9 w-9 text-sm"
        }`}
      >
        37
      </div>
      <div className="leading-tight">
        <div className={`font-serif font-semibold ${big ? "text-xl" : "text-[15px]"}`}>Quirawebsite</div>
        <div className={`text-gold ${big ? "text-sm" : "text-xs"} font-medium tracking-wide`}>Memorial do 37</div>
      </div>
    </div>
  );
}

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(document.documentElement.classList.contains("dark"));
  }, []);
  return (
    <button
      type="button"
      className="btn-ghost !p-2.5"
      aria-label={dark ? "Mudar para modo claro" : "Mudar para modo escuro"}
      title={dark ? "Modo claro" : "Modo escuro"}
      onClick={() => {
        const next = !dark;
        setDark(next);
        document.documentElement.classList.toggle("dark", next);
        try {
          localStorage.setItem("q37-theme", next ? "dark" : "light");
        } catch {}
      }}
    >
      {dark ? <IconSun /> : <IconMoon />}
    </button>
  );
}

export function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`pop card flex max-h-[92vh] w-full flex-col overflow-hidden !rounded-b-none sm:!rounded-b-2xl ${
          wide ? "sm:max-w-4xl" : "sm:max-w-md"
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="truncate font-serif text-lg font-semibold">{title}</h2>
          <button className="rounded-lg p-1.5 text-muted hover:bg-surface2" onClick={onClose} aria-label="Fechar">
            <IconX />
          </button>
        </div>
        <div className="overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function Toast({ message, kind }: { message: string; kind: "ok" | "err" }) {
  return (
    <div
      className={`pop fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-xl px-4 py-2.5 text-sm font-medium shadow-lg ${
        kind === "ok" ? "bg-fg text-bg" : "bg-danger text-white"
      }`}
      role="status"
    >
      {message}
    </div>
  );
}
