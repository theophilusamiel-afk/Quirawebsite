import "server-only";
import { ne } from "drizzle-orm";
import { db } from "@/db";
import { emailLog, users } from "@/db/schema";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Avisa todos os membros (exceto quem enviou) de que há novidades na Área Geral.
 * Usa o Resend (https://resend.com) se RESEND_API_KEY estiver definida.
 * Sem chave, o envio é simulado e registado na tabela email_log.
 */
export async function notifyNewFiles(opts: {
  uploaderId: number;
  uploaderName: string;
  fileNames: string[];
  appUrl: string;
}) {
  try {
    const members = await db
      .select({ email: users.email })
      .from(users)
      .where(ne(users.id, opts.uploaderId));
    const emails = [...new Set(members.map((m) => m.email))];
    if (emails.length === 0) return;

    const count = opts.fileNames.length;
    const subject =
      count === 1
        ? `Novidade no Quirawebsite Memorial do 37: ${opts.fileNames[0]}`
        : `Novidades no Quirawebsite Memorial do 37: ${count} novos ficheiros`;
    const list = opts.fileNames
      .slice(0, 10)
      .map((n) => `<li style="margin:4px 0">${esc(n)}</li>`)
      .join("");
    const more = count > 10 ? `<p style="color:#6f675b">… e mais ${count - 10}.</p>` : "";
    const html = `
<div style="font-family:Georgia,serif;max-width:520px;margin:auto;padding:28px;border:1px solid #e7e0d4;border-radius:16px;background:#faf7f2;color:#1f1b16">
  <h2 style="margin:0 0 8px">Quirawebsite <span style="color:#b7893a">Memorial do 37</span></h2>
  <p><strong>${esc(opts.uploaderName)}</strong> partilhou ${count === 1 ? "um novo ficheiro" : `${count} novos ficheiros`} na Área Geral:</p>
  <ul>${list}</ul>${more}
  <p><a href="${esc(opts.appUrl)}" style="display:inline-block;background:#4f46b8;color:#fff;padding:10px 18px;border-radius:10px;text-decoration:none">Abrir o Memorial</a></p>
  <p style="font-size:12px;color:#6f675b">Recebeste este e-mail porque és membro do grupo.</p>
</div>`;

    const key = process.env.RESEND_API_KEY;
    if (!key) {
      await db.insert(emailLog).values({
        kind: "new-file",
        recipients: emails.length,
        status: "simulated",
        detail: `Sem RESEND_API_KEY. Assunto: ${subject}`,
      });
      console.log(`[email simulado] ${emails.length} destinatário(s): ${subject}`);
      return;
    }

    const from = process.env.EMAIL_FROM ?? "Memorial do 37 <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(emails.slice(0, 100).map((to) => ({ from, to: [to], subject, html }))),
    });
    await db.insert(emailLog).values({
      kind: "new-file",
      recipients: emails.length,
      status: res.ok ? "sent" : "failed",
      detail: res.ok ? subject : (await res.text()).slice(0, 500),
    });
  } catch (err) {
    console.error("Falha ao enviar notificações", err);
    await db
      .insert(emailLog)
      .values({ kind: "new-file", recipients: 0, status: "failed", detail: String(err).slice(0, 500) })
      .catch(() => {});
  }
}
