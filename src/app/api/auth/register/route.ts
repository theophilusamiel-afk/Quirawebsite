import { eq, or } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashCode, hashSecret, json, normalizeCode, safeEqual } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  if (!rateLimit(`reg:${ip}`, 10, 10 * 60_000)) {
    return json({ error: "Demasiadas tentativas. Tenta novamente mais tarde." }, 429);
  }

  const b = (await req.json().catch(() => null)) as Record<string, string> | null;
  if (!b) return json({ error: "Pedido inválido." }, 400);

  const username = String(b.username ?? "").trim().toLowerCase();
  const email = String(b.email ?? "").trim().toLowerCase();
  const password = String(b.password ?? "");
  const code = normalizeCode(String(b.code ?? ""));
  const pin = String(b.pin ?? "");
  const invite = normalizeCode(String(b.invite ?? ""));

  const expectedInvite = normalizeCode(process.env.GROUP_INVITE_CODE ?? "MEMORIAL37");
  if (!safeEqual(invite, expectedInvite)) {
    return json({ error: "Convite do grupo inválido." }, 403);
  }
  if (!/^[a-z0-9_.-]{3,24}$/.test(username)) {
    return json({ error: "Nome de utilizador: 3-24 caracteres (letras, números, _ . -)." }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "E-mail inválido." }, 400);
  if (password.length < 8) return json({ error: "A senha deve ter pelo menos 8 caracteres." }, 400);
  if (!/^[A-Z0-9-]{6,24}$/.test(code)) {
    return json({ error: "O código de acesso deve ter 6-24 caracteres (letras, números e -)." }, 400);
  }
  if (!/^\d{4,8}$/.test(pin)) return json({ error: "O PIN do cofre deve ter 4 a 8 dígitos." }, 400);

  const codeHash = hashCode(code);
  const clash = await db
    .select({ u: users.username, c: users.codeHash })
    .from(users)
    .where(or(eq(users.username, username), eq(users.codeHash, codeHash)))
    .limit(1);
  if (clash[0]) {
    return json(
      { error: clash[0].u === username ? "Esse nome de utilizador já existe." : "Esse código de acesso já está em uso. Escolhe outro." },
      409,
    );
  }

  const [user] = await db
    .insert(users)
    .values({
      username,
      email,
      codeHash,
      passwordHash: await hashSecret(password),
      pinHash: await hashSecret(pin),
    })
    .returning({ id: users.id, username: users.username, email: users.email });

  await createSession(user.id);
  return json({ user });
}
