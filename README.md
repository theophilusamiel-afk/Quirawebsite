# Quirawebsite Memorial do 37

Arquivo digital colaborativo para o grupo: **Área Geral** partilhada, **Cofres Privados** com PIN extra e **e-mails automáticos** a cada novo ficheiro.

## Stack

- Next.js (App Router) + Tailwind CSS (modo claro/escuro, responsivo)
- PostgreSQL + Drizzle ORM (`src/db/schema.ts`)
- Autenticação própria: utilizador + senha + código único (hash scrypt / HMAC), sessão em cookie `httpOnly`
- Armazenamento: pasta `./storage` (trocável — ver abaixo)
- E-mail: Resend (ou simulação registada em `email_log` se não houver chave)

## Variáveis de ambiente

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Ligação PostgreSQL |
| `GROUP_INVITE_CODE` | Convite exigido no registo (por omissão `MEMORIAL37` — **muda isto!**) |
| `AUTH_SECRET` | Segredo para o hash dos códigos de acesso |
| `RESEND_API_KEY` | Ativa o envio real de e-mails |
| `EMAIL_FROM` | Remetente, ex.: `Memorial do 37 <avisos@teudominio.com>` |
| `APP_URL` | URL público usado nos e-mails |
| `STORAGE_DIR` | Pasta de ficheiros (opcional) |
| `COOKIE_SECURE` | `true` quando servido por HTTPS |

## Arquitetura recomendada (gratuita / acessível)

1. **Base de dados** – Supabase (Postgres grátis) ou Neon. Basta colocar a `DATABASE_URL` deles; o Drizzle funciona sem alterações (`npx drizzle-kit push`).
2. **Ficheiros** – Supabase Storage (1 GB grátis) ou Cloudflare R2 / Firebase Storage. Cria 2 buckets **privados**: `shared` e `vault`. Substitui as 2 funções de `src/lib/storage.ts` (`saveBuffer`, `removeFile`) e a leitura em `src/app/api/files/[id]/route.ts` por *signed URLs* de curta duração geradas no servidor **só depois** de verificar a sessão (e, no cofre, o PIN). Nunca tornes o bucket do cofre público.
3. **E-mails** – Resend (3 000 e-mails/mês grátis). Cria conta, verifica um domínio (ou usa `onboarding@resend.dev` para testes) e define `RESEND_API_KEY`. O envio já está em `src/lib/email.ts` e é disparado em `POST /api/files` quando o destino é a Área Geral. Alternativa: EmailJS (mas expõe a chave no browser — prefere Resend no servidor).
4. **Alojamento** – Vercel/Render/Railway para a app Next.js. Em hosts *serverless* o disco é efémero, por isso usa o Supabase Storage do ponto 2.

## Segurança do Cofre

- O cofre exige PIN (4–8 dígitos, guardado com hash scrypt) **além** do login.
- Desbloqueio válido 15 min por sessão; 5 PINs errados bloqueiam 5 min.
- Todas as rotas validam que o ficheiro do cofre pertence ao utilizador autenticado e que o cofre está desbloqueado.
- Ficheiros perigosos (HTML/SVG) são sempre servidos como download.
