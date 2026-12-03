"use client";

import { formatBytes, formatDate, type FileItem } from "@/lib/shared";
import { IconDownload } from "./icons";
import { FileGlyph } from "./FileBrowser";
import { Modal } from "./ui";

export default function PreviewModal({ file, onClose }: { file: FileItem; onClose: () => void }) {
  const src = `/api/files/${file.id}`;
  const isPdf = file.mime === "application/pdf";
  const isAudio = file.mime.startsWith("audio/");
  const isImage = file.category === "photos" && file.mime !== "image/svg+xml";

  return (
    <Modal title={file.name} onClose={onClose} wide>
      <div className="grid place-items-center bg-surface2 p-3 sm:p-5">
        {isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={file.name} className="max-h-[62vh] w-auto max-w-full rounded-lg object-contain" />
        ) : file.category === "videos" ? (
          <video src={src} controls autoPlay playsInline className="max-h-[62vh] w-full rounded-lg bg-black" />
        ) : isPdf ? (
          <iframe src={src} title={file.name} className="h-[62vh] w-full rounded-lg bg-white" />
        ) : isAudio ? (
          <audio src={src} controls className="w-full" />
        ) : (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <FileGlyph file={file} big />
            <p className="text-sm text-muted">Pré-visualização indisponível para este tipo de ficheiro.</p>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="text-sm">
          <p className="text-muted">
            Enviado por <strong className="text-fg">{file.uploader}</strong> · {formatDate(file.createdAt)}
          </p>
          <p className="text-xs text-muted">{formatBytes(file.size)} · {file.mime}</p>
        </div>
        <a className="btn-primary" href={`${src}?download=1`} download={file.name}>
          <IconDownload width={18} height={18} /> Descarregar
        </a>
      </div>
    </Modal>
  );
}
