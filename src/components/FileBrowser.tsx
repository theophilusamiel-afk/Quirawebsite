"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CATEGORY_LABELS,
  formatBytes,
  formatDate,
  type Category,
  type FileItem,
} from "@/lib/shared";
import {
  IconDoc,
  IconDownload,
  IconFile,
  IconGrid,
  IconImage,
  IconPlay,
  IconSearch,
  IconTrash,
  IconUpload,
  IconVideo,
} from "./icons";
import PreviewModal from "./PreviewModal";
import { Toast } from "./ui";
import UploadModal from "./UploadModal";

type Filter = "all" | Category;

const FILTERS: { key: Filter; label: string; icon: React.ReactNode }[] = [
  { key: "all", label: "Tudo", icon: <IconGrid width={16} height={16} /> },
  { key: "photos", label: CATEGORY_LABELS.photos, icon: <IconImage width={16} height={16} /> },
  { key: "videos", label: CATEGORY_LABELS.videos, icon: <IconVideo width={16} height={16} /> },
  { key: "documents", label: CATEGORY_LABELS.documents, icon: <IconDoc width={16} height={16} /> },
  { key: "others", label: CATEGORY_LABELS.others, icon: <IconFile width={16} height={16} /> },
];

const TONE: Record<Category, string> = {
  photos: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  videos: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
  documents: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  others: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
};

export function FileGlyph({ file, big }: { file: FileItem; big?: boolean }) {
  const ext = file.name.includes(".") ? file.name.split(".").pop()!.slice(0, 5).toUpperCase() : "FILE";
  const Icon = file.category === "photos" ? IconImage : file.category === "videos" ? IconVideo : file.category === "documents" ? IconDoc : IconFile;
  return (
    <div className={`flex flex-col items-center gap-2 ${TONE[file.category]} rounded-2xl ${big ? "px-8 py-6" : "bg-transparent px-0 py-0"}`}>
      <Icon width={big ? 44 : 38} height={big ? 44 : 38} />
      <span className="rounded-md bg-surface/70 px-2 py-0.5 text-[11px] font-bold tracking-wider">{ext}</span>
    </div>
  );
}

function Thumb({ file }: { file: FileItem }) {
  const src = `/api/files/${file.id}`;
  if (file.category === "photos" && file.mime !== "image/svg+xml") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={file.name} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />;
  }
  if (file.category === "videos") {
    return (
      <>
        <video src={`${src}#t=0.5`} preload="metadata" muted playsInline className="h-full w-full object-cover" />
        <span className="absolute inset-0 grid place-items-center bg-black/20">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-white/90 text-black shadow"><IconPlay /></span>
        </span>
      </>
    );
  }
  return (
    <div className="grid h-full w-full place-items-center">
      <FileGlyph file={file} />
    </div>
  );
}

export default function FileBrowser({
  scope,
  currentUserId,
  onLocked,
}: {
  scope: "shared" | "vault";
  currentUserId: number;
  onLocked: () => void;
}) {
  const [items, setItems] = useState<FileItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [preview, setPreview] = useState<FileItem | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "err" } | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const params = new URLSearchParams({ scope, type: filter, q: debounced });
        const res = await fetch(`/api/files?${params}`);
        if (cancelled) return;
        if (res.status === 423) return onLocked();
        const body = await res.json();
        if (!res.ok) throw new Error(body.error);
        setItems(body.items);
        setCounts(body.counts);
        setError("");
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Erro ao carregar ficheiros.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [scope, filter, debounced, reload, onLocked]);

  const flash = useCallback((message: string, kind: "ok" | "err" = "ok") => {
    setToast({ message, kind });
    setTimeout(() => setToast(null), 3200);
  }, []);

  async function remove(f: FileItem) {
    if (!confirm(`Apagar "${f.name}" definitivamente?`)) return;
    const res = await fetch(`/api/files/${f.id}`, { method: "DELETE" });
    if (res.ok) {
      flash("Ficheiro apagado.");
      setReload((n) => n + 1);
    } else {
      flash((await res.json().catch(() => ({}))).error ?? "Não foi possível apagar.", "err");
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" width={18} height={18} />
          <input
            className="input !pl-10"
            type="search"
            placeholder="Pesquisar por nome ou por quem enviou…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Pesquisar ficheiros"
          />
        </div>
        <button className="btn-primary" onClick={() => setUploadOpen(true)}>
          <IconUpload width={18} height={18} /> Enviar ficheiros
        </button>
      </div>

      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Filtrar por tipo">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.key)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                active ? "border-brand bg-brand text-white dark:text-[#14121f]" : "border-line bg-surface text-muted hover:text-fg"
              }`}
            >
              {f.icon}
              {f.label}
              <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/25" : "bg-surface2"}`}>{counts[f.key] ?? 0}</span>
            </button>
          );
        })}
      </div>

      {error && <p className="mt-5 rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>}

      {loading ? (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card h-64 animate-pulse bg-surface2" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="card mt-5 flex flex-col items-center gap-3 px-6 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-brandsoft text-brand"><IconUpload width={26} height={26} /></span>
          <h3 className="font-serif text-xl font-semibold">
            {debounced || filter !== "all" ? "Nada encontrado" : scope === "vault" ? "O teu cofre está vazio" : "Ainda não há memórias aqui"}
          </h3>
          <p className="max-w-sm text-sm text-muted">
            {debounced || filter !== "all"
              ? "Experimenta outra pesquisa ou outro filtro."
              : "Envia o primeiro ficheiro e começa a construir o arquivo."}
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((f) => (
            <article key={f.id} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
              <button
                className="relative aspect-[4/3] w-full overflow-hidden bg-surface2"
                onClick={() => setPreview(f)}
                aria-label={`Pré-visualizar ${f.name}`}
              >
                <Thumb file={f} />
              </button>
              <div className="flex flex-1 flex-col gap-1 p-4">
                <h3 className="truncate text-sm font-semibold" title={f.name}>{f.name}</h3>
                <p className="text-xs text-muted">
                  {CATEGORY_LABELS[f.category]} · {formatBytes(f.size)}
                </p>
                <p className="text-xs text-muted">
                  {scope === "shared" && <>por <strong className="text-fg">{f.uploader}</strong> · </>}
                  {formatDate(f.createdAt)}
                </p>
                <div className="mt-3 flex gap-2">
                  <a className="btn-ghost flex-1 !py-2" href={`/api/files/${f.id}?download=1`} download={f.name}>
                    <IconDownload width={16} height={16} /> Baixar
                  </a>
                  {f.ownerId === currentUserId && (
                    <button className="btn-danger !px-3 !py-2" onClick={() => remove(f)} aria-label={`Apagar ${f.name}`} title="Apagar">
                      <IconTrash width={16} height={16} />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {uploadOpen && (
        <UploadModal
          scope={scope}
          onClose={() => setUploadOpen(false)}
          onDone={(n) => {
            setUploadOpen(false);
            setReload((x) => x + 1);
            flash(n === 1 ? "Ficheiro enviado com sucesso." : `${n} ficheiros enviados com sucesso.`);
          }}
        />
      )}
      {preview && <PreviewModal file={preview} onClose={() => setPreview(null)} />}
      {toast && <Toast {...toast} />}
    </div>
  );
}
