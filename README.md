# Bolão TGA 2026 — Overlay ao Vivo (Cavalinhos)

Overlay interativo de corrida dos **Cavalinhos do Fantástico** para transmissões da Twitch (OBS Browser Source `1920×1080` transparente) + painel administrativo para atualizar os vencedores ao vivo durante o **The Game Awards 2026**.

## Rotas

- **`/overlay`** — URL pública com fundo 100% transparente nativo para adicionar no OBS como **Fonte de Navegador** (`1920×1080`). Atualiza automaticamente a cada 2s.
  - Adicione `?preview=1` para visualizar com fundo de palco escuro no navegador.
- **`/admin`** — Painel de controle protegido por senha (`ADMIN_PASSWORD`):
  - **Ao Vivo (Apuração):** busca rápida, preview de quem pontua antes de confirmar, desfazer, mostrar/esconder overlay e repetir última animação.
  - **Participantes & Fotos:** importação em lote de tokens `TGA26:...` (pode colar mensagens direto do Discord/WhatsApp), busca automática de foto da Twitch e upload de imagem (redimensionada no navegador).
  - **Overlay & OBS:** transparência do fundo, toggles de fotos/banner/visibilidade e guia rápido do OBS.
- **`/`** — Página inicial com resumo do ranking ao vivo e atalhos para `/overlay` e `/admin`.

## Configuração (Vercel + Neon)

1. Crie um banco no [Neon](https://neon.tech) e copie a connection string (`DATABASE_URL`).
   - As tabelas (`participants` e `overlay_state`) são criadas automaticamente na primeira requisição (ou execute [`schema.sql`](./schema.sql) manualmente no SQL Editor do Neon).
2. Configure as variáveis de ambiente (`.env.local` localmente ou Settings → Environment Variables na Vercel):
   ```env
   DATABASE_URL="postgresql://..."
   ADMIN_PASSWORD="sua-senha-admin"
   ```
3. Rodar localmente:
   ```bash
   pnpm install
   pnpm dev
   ```
   *(Em modo de desenvolvimento local sem `DATABASE_URL`, o app usa automaticamente um arquivo local `.local-dev-db.json` para facilitar testes; em produção, `DATABASE_URL` é obrigatório.)*

## Configuração no OBS

1. Adicione uma fonte **Navegador (Browser Source)**.
2. **URL:** `https://<seu-dominio>/overlay`
3. **Largura:** `1920` · **Altura:** `1080`
4. Deixe o CSS personalizado vazio (o fundo já é transparente nativo).

> O protótipo original com as 4 variantes testadas antes da decisão final está preservado na branch `prototype/overlay-variants`.
