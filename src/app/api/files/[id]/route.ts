import fs from "node:fs";
import { Readable } from "node:stream";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { files } from "@/db/schema";
import { getAuth, isVaultUnlocked, json } from "@/lib/auth";
import { removeFile, storagePath } from "@/lib/storage";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/i;

async function loadFile(id: string) {
  const auth = await getAuth();
  if (!auth) return { error: json({ error: "Não autenticado." }, 401) } as const;
  if (!UUID.test(id)) return { error: json({ error: "Não encontrado." }, 404) } as const;
  const [file] = await db.select().from(files).where(eq(files.id, id)).limit(1);
  if (!file) return { error: json({ error: "Não encontrado." }, 404) } as const;
  if (file.scope === "vault") {
    if (file.ownerId !== auth.user.id) return { error: json({ error: "Não encontrado." }, 404) } as const;
    if (!isVaultUnlocked(auth)) return { error: json({ error: "Cofre bloqueado." }, 423) } as const;
  }
  return { auth, file } as const;
}

// Só estes tipos podem ser mostrados inline (evita HTML/SVG executável).
function inlineSafe(mime: string) {
  return (
    (mime.startsWith("image/") && mime !== "image/svg+xml") ||
    mime.startsWith("video/") ||
    mime.startsWith("audio/") ||
    mime === "application/pdf"
  );
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await loadFile(id);
  if ("error" in r) return r.error;
  const { file } = r;

  const download = new URL(req.url).searchParams.get("download") === "1";
  const inline = !download && inlineSafe(file.mime);

  const full = storagePath(file.storageKey);
  const stat = await fs.promises.stat(full).catch(() => null);
  if (!stat) return json({ error: "Ficheiro em falta no armazenamento." }, 404);

  const headers: Record<string, string> = {
    "Content-Type": inline ? file.mime : "application/octet-stream",
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
    "Accept-Ranges": "bytes",
  };

  let start = 0;
  let end = stat.size - 1;
  let status = 200;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = parseInt(range[1], 10);
      if (range[2]) end = Math.min(parseInt(range[2], 10), end);
    } else {
      start = Math.max(0, stat.size - parseInt(range[2], 10));
    }
    if (start > end || start >= stat.size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${stat.size}` } });
    }
    status = 206;
    headers["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
  }
  headers["Content-Length"] = String(stat.size === 0 ? 0 : end - start + 1);

  const stream = stat.size === 0 ? Readable.from([]) : fs.createReadStream(full, { start, end });
  return new Response(Readable.toWeb(stream) as ReadableStream, { status, headers });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await loadFile(id);
  if ("error" in r) return r.error;
  const { auth, file } = r;
  if (file.ownerId !== auth.user.id) {
    return json({ error: "Só quem enviou o ficheiro o pode apagar." }, 403);
  }
  await db.delete(files).where(and(eq(files.id, file.id), eq(files.ownerId, auth.user.id)));
  await removeFile(file.storageKey);
  return json({ ok: true });
}
