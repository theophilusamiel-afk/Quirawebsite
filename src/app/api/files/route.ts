import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { and, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { files, users } from "@/db/schema";
import { getAuth, isVaultUnlocked, json } from "@/lib/auth";
import { notifyNewFiles } from "@/lib/email";
import { saveBuffer } from "@/lib/storage";
import { categorize, MAX_FILE_SIZE, type Category, type FileItem } from "@/lib/shared";

export const dynamic = "force-dynamic";


export async function GET(req: Request) {
  const auth = await getAuth();
  if (!auth) return json({ error: "Não autenticado." }, 401);

  const url = new URL(req.url);
  const scope = url.searchParams.get("scope") === "vault" ? "vault" : "shared";
  const type = url.searchParams.get("type") ?? "all";
  const q = (url.searchParams.get("q") ?? "").trim().replace(/[%_\\]/g, (c) => `\\${c}`);

  if (scope === "vault" && !isVaultUnlocked(auth)) {
    return json({ error: "Cofre bloqueado." }, 423);
  }

  const conds: SQL[] = [eq(files.scope, scope)];
  if (scope === "vault") conds.push(eq(files.ownerId, auth.user.id));
  if (q) conds.push(or(ilike(files.name, `%${q}%`), ilike(users.username, `%${q}%`))!);

  const rows = await db
    .select({
      id: files.id,
      name: files.name,
      mime: files.mime,
      size: files.size,
      category: files.category,
      createdAt: files.createdAt,
      ownerId: files.ownerId,
      uploader: users.username,
    })
    .from(files)
    .innerJoin(users, eq(users.id, files.ownerId))
    .where(and(...conds))
    .orderBy(desc(files.createdAt));

  const counts: Record<string, number> = { all: rows.length, photos: 0, videos: 0, documents: 0, others: 0 };
  for (const r of rows) counts[r.category] = (counts[r.category] ?? 0) + 1;

  const items: FileItem[] = rows
    .filter((r) => type === "all" || r.category === type)
    .map((r) => ({ ...r, category: r.category as Category, createdAt: r.createdAt.toISOString() }));

  return json({ items, counts });
}

export async function POST(req: Request) {
  const auth = await getAuth();
  if (!auth) return json({ error: "Não autenticado." }, 401);

  const form = await req.formData().catch(() => null);
  if (!form) return json({ error: "Pedido inválido." }, 400);

  const scope = form.get("scope") === "vault" ? "vault" : "shared";
  if (scope === "vault" && !isVaultUnlocked(auth)) return json({ error: "Cofre bloqueado." }, 423);

  const uploads = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (uploads.length === 0) return json({ error: "Nenhum ficheiro enviado." }, 400);
  if (uploads.length > 20) return json({ error: "Máximo de 20 ficheiros por envio." }, 400);
  const tooBig = uploads.find((f) => f.size > MAX_FILE_SIZE);
  if (tooBig) return json({ error: `"${tooBig.name}" excede o limite de 100 MB.` }, 413);

  const saved: string[] = [];
  for (const f of uploads) {
    const name = f.name.replace(/[\\/\0]/g, "_").slice(0, 200) || "ficheiro";
    const mime = f.type || "application/octet-stream";
    const ext = (name.split(".").pop() ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 10);
    const dir = scope === "vault" ? `vault/${auth.user.id}` : "shared";
    const storageKey = `${dir}/${randomUUID()}${ext ? `.${ext}` : ""}`;
    await saveBuffer(storageKey, Buffer.from(await f.arrayBuffer()));
    await db.insert(files).values({
      ownerId: auth.user.id,
      scope,
      name,
      mime,
      size: f.size,
      category: categorize(mime, name),
      storageKey,
    });
    saved.push(name);
  }

  // E-mail automático apenas para a Área Geral (o cofre é privado)
  if (scope === "shared") {
    const appUrl = process.env.APP_URL ?? new URL(req.url).origin;
    after(() =>
      notifyNewFiles({
        uploaderId: auth.user.id,
        uploaderName: auth.user.username,
        fileNames: saved,
        appUrl,
      }),
    );
  }

  return json({ uploaded: saved.length });
}

