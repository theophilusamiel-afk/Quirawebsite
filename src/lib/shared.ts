// Utilitários partilhados entre cliente e servidor.

export type Category = "photos" | "videos" | "documents" | "others";

export const CATEGORY_LABELS: Record<Category, string> = {
  photos: "Fotos",
  videos: "Vídeos",
  documents: "Documentos",
  others: "Outros",
};

const DOC_EXT = new Set([
  "pdf", "doc", "docx", "odt", "rtf", "txt", "md", "xls", "xlsx", "ods", "csv", "ppt", "pptx", "odp",
]);

export function categorize(mime: string, name: string): Category {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (mime.startsWith("image/")) return "photos";
  if (mime.startsWith("video/")) return "videos";
  if (
    mime === "application/pdf" ||
    mime.startsWith("text/") ||
    mime.includes("officedocument") ||
    mime.includes("msword") ||
    DOC_EXT.has(ext)
  ) {
    return "documents";
  }
  return "others";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 10 ? 0 : 1)} ${units[i]}`;
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("pt-PT", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export type FileItem = {
  id: string;
  name: string;
  mime: string;
  size: number;
  category: Category;
  createdAt: string;
  ownerId: number;
  uploader: string;
};

export type SessionUser = { id: number; username: string; email: string };

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB
