import "server-only";
import path from "node:path";
import fs from "node:fs";

/**
 * Armazenamento local em disco (pasta ./storage).
 * Para produção, troque estas funções por Supabase Storage / S3 / Firebase Storage
 * mantendo a mesma interface (ver README.md).
 */
const ROOT = process.env.STORAGE_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), "storage");

export function storagePath(key: string): string {
  const full = path.join(/*turbopackIgnore: true*/ ROOT, key);
  if (!full.startsWith(ROOT)) throw new Error("Caminho inválido");
  return full;
}

export async function saveBuffer(key: string, data: Buffer): Promise<void> {
  const full = storagePath(key);
  await fs.promises.mkdir(path.dirname(full), { recursive: true });
  await fs.promises.writeFile(full, data);
}

export async function removeFile(key: string): Promise<void> {
  await fs.promises.rm(storagePath(key), { force: true });
}
