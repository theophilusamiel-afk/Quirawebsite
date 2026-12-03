import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashCode, json, safeEqual, verifySecret } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!b) return json({ error: "Pedido inválido." }, 400);

  const username = String(b.username ?? "").trim().toLowerCase();
  const password = String(b.password ?? "");
  const code = String(b.code ?? "");
  const ip = req.headers.get("x-forwarded-for") ?? "local";

  if (!rateLimit(`login:${ip}:${username}`, 8, 10 * 60_000)) {
    return json({ error: "Demasiadas tentativas. Aguarda uns minutos." }, 429);
  }

  const generic = { error: "Credenciais inválidas. Verifica utilizador, senha e código." };
  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
  if (!user) {
    // gasta tempo semelhante para não revelar se o utilizador existe
    await verifySecret(password, "00:00").catch(() => false);
    return json(generic, 401);
  }
  const passOk = await verifySecret(password, user.passwordHash);
  const codeOk = safeEqual(hashCode(code), user.codeHash);
  if (!passOk || !codeOk) return json(generic, 401);

  await createSession(user.id);
  return json({ user: { id: user.id, username: user.username, email: user.email } });
}
