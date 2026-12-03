"use client";

import { useRef, useState } from "react";
import { formatBytes, MAX_FILE_SIZE } from "@/lib/shared";
import { IconFile, IconUpload, IconX } from "./icons";
import { Modal } from "./ui";

export default function UploadModal({
  scope,
  onClose,
  onDone,
}: {
  scope: "shared" | "vault";
  onClose: () => void;
  onDone: (count: number) => void;
}) {
  const [picked, setPicked] = useState<File[]>([]);
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  function add(list: FileList | null) {
    if (!list) return;
    setError("");
    setPicked((prev) => [...prev, ...Array.from(list)].slice(0, 20));
  }

  function send() {
    const big = picked.find((f) => f.size > MAX_FILE_SIZE);
    if (big) return setError(`"${big.name}" excede 100 MB.`);
    const fd = new FormData();
    fd.append("scope", scope);
    picked.forEach((f) => fd.append("files", f));
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/files");
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let body: { error?: string; uploaded?: number } = {};
      try { body = JSON.parse(xhr.responseText); } catch {}
      if (xhr.status >= 200 && xhr.status < 300) onDone(body.uploaded ?? picked.length);
      else { setError(body.error ?? "Falha no envio."); setProgress(null); }
    };
    xhr.onerror = () => { setError("Falha de ligação durante o envio."); setProgress(null); };
    setProgress(0);
    xhr.send(fd);
  }

  const uploading = progress !== null;

  return (
    <Modal title={scope === "vault" ? "Enviar para o Cofre Privado" : "Enviar para a Área Geral"} onClose={uploading ? () => {} : onClose}>
      <div className="space-y-4 p-5">
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); add(e.dataTransfer.files); }}
          onClick={() => input.current?.click()}
          className={`flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
            drag ? "border-brand bg-brandsoft" : "border-line hover:bg-surface2"
          }`}
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-brandsoft text-brand"><IconUpload /></span>
          <p className="text-sm font-medium">Arrasta ficheiros para aqui ou toca para escolher</p>
          <p className="text-xs text-muted">Fotos, vídeos, PDF, Word e outros · até 100 MB cada</p>
          <input ref={input} type="file" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </div>

        {picked.length > 0 && (
          <ul className="max-h-48 space-y-1.5 overflow-y-auto">
            {picked.map((f, i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl bg-surface2 px-3 py-2 text-sm">
                <IconFile className="shrink-0 text-muted" width={18} height={18} />
                <span className="min-w-0 flex-1 truncate">{f.name}</span>
                <span className="shrink-0 text-xs text-muted">{formatBytes(f.size)}</span>
                {!uploading && (
                  <button onClick={() => setPicked(picked.filter((_, j) => j !== i))} className="text-muted hover:text-danger" aria-label="Remover">
                    <IconX width={16} height={16} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {uploading && (
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-surface2">
              <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-muted">{progress === 100 ? "A guardar…" : `A enviar… ${progress}%`}</p>
          </div>
        )}

        {error && <p className="rounded-xl bg-danger/10 px-3.5 py-2.5 text-sm text-danger" role="alert">{error}</p>}

        {scope === "shared" && (
          <p className="text-xs text-muted">📬 Os restantes membros receberão um e-mail a avisar das novidades.</p>
        )}

        <div className="flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose} disabled={uploading}>Cancelar</button>
          <button className="btn-primary" onClick={send} disabled={picked.length === 0 || uploading}>
            <IconUpload width={18} height={18} /> Enviar {picked.length > 0 && `(${picked.length})`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
