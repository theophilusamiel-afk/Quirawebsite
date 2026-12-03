import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { getAuth, isVaultUnlocked, json, VAULT_MINUTES, verifySecret } from "@/lib/auth";

export const dynamic = "force-dynamic";

// GET: estado do cofre
export async function GET() {
  const auth = await getAuth();
  if (!auth) return json({ error: "Não autenticado." }, 401);
  return json({
    unlocked: isVaultUnlocked(auth),
    until: auth.vaultUnlockedUntil?.toISOString() ?? null,
  });
}

// POST: desbloquear com PIN
export async function POST(req: Request) {
  const auth = await getAuth();
  if (!auth) return json({ error: "Não autenticado." }, 401);
  const b = (await req.json().catch(() => null)) as { pin?: string } | null;
  const pin = String(b?.pin ?? "");

  const [u] = await db.select().from(users).where(eq(users.id, auth.user.id)).limit(1);
  if (!u) return json({ error: "Utilizador não encontrado." }, 404);

  if (u.pinLockedUntil && u.pinLockedUntil.getTime() > Date.now()) {
    const mins = Math.ceil((u.pinLockedUntil.getTime() - Date.now()) / 60000);
    return json({ error: `Cofre bloqueado por tentativas falhadas. Tenta daqui a ${mins} min.` }, 429);
  }

  if (!(await verifySecret(pin, u.pinHash))) {
    const fails = u.pinFails + 1;
    const lock = fails >= 5;
    await db
      .update(users)
      .set({ pinFails: lock ? 0 : fails, pinLockedUntil: lock ? new Date(Date.now() + 5 * 60_000) : null })
      .where(eq(users.id, u.id));
    return json(
      { error: lock ? "Demasiadas tentativas. Cofre bloqueado durante 5 minutos." : `PIN incorreto. Restam ${5 - fails} tentativa(s).` },
      401,
    );
  }

  const until = new Date(Date.now() + VAULT_MINUTES * 60_000);
  await db.update(users).set({ pinFails: 0, pinLockedUntil: null }).where(eq(users.id, u.id));
  await db.update(sessions).set({ vaultUnlockedUntil: until }).where(eq(sessions.id, auth.sessionId));
  return json({ unlocked: true, until: until.toISOString() });
}

// DELETE: bloquear novamente
export async function DELETE() {
  const auth = await getAuth();
  if (!auth) return json({ error: "Não autenticado." }, 401);
  await db.update(sessions).set({ vaultUnlockedUntil: null }).where(eq(sessions.id, auth.sessionId));
  return json({ unlocked: false });
}
