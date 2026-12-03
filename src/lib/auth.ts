import "server-only";
import {
  createHash,
  createHmac,
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import type { SessionUser } from "@/lib/shared";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

const SECRET = process.env.AUTH_SECRET ?? "quirawebsite-memorial-37-dev-secret";
const COOKIE = "q37_session";
const SESSION_DAYS = 30;
export const VAULT_MINUTES = 15;

export async function hashSecret(value: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(value, salt, 64);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifySecret(value: string, stored: string): Promise<boolean> {
  const [saltHex, keyHex] = stored.split(":");
  if (!saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const key = await scrypt(value, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(key, expected);
}

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

export function hashCode(code: string): string {
  return createHmac("sha256", SECRET).update(normalizeCode(code)).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

const sessionId = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.insert(sessions).values({ id: sessionId(token), userId, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    expires: expiresAt,
  });
}

export type Auth = {
  user: SessionUser;
  sessionId: string;
  vaultUnlockedUntil: Date | null;
};

export async function getAuth(): Promise<Auth | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const id = sessionId(token);
  const rows = await db
    .select({
      uid: users.id,
      username: users.username,
      email: users.email,
      vault: sessions.vaultUnlockedUntil,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const r = rows[0];
  if (!r) return null;
  return {
    user: { id: r.uid, username: r.username, email: r.email },
    sessionId: id,
    vaultUnlockedUntil: r.vault,
  };
}

export function isVaultUnlocked(auth: Auth): boolean {
  return !!auth.vaultUnlockedUntil && auth.vaultUnlockedUntil.getTime() > Date.now();
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, sessionId(token)));
  jar.delete(COOKIE);
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}
