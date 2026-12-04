-- Schema do Bolão TGA 2026 (Neon Postgres).
-- O app também cria estas tabelas sozinho na primeira requisição (src/lib/db.ts),
-- então rodar este arquivo manualmente é opcional.

CREATE TABLE IF NOT EXISTS participants (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  twitch_username TEXT NOT NULL DEFAULT '',
  avatar_url      TEXT,
  color           TEXT NOT NULL DEFAULT '#ffb52e',
  picks           JSONB NOT NULL DEFAULT '{}'::jsonb,
  raw_token       TEXT,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Um participante por nome, sem diferenciar maiúsculas (usado pelo upsert da importação).
CREATE UNIQUE INDEX IF NOT EXISTS participants_name_lower_idx ON participants (LOWER(name));

CREATE TABLE IF NOT EXISTS overlay_state (
  id         TEXT PRIMARY KEY,
  winners    JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_event JSONB,
  settings   JSONB NOT NULL DEFAULT '{"bgOpacity":0.82,"showBanner":true,"showAvatars":true,"visible":true}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO overlay_state (id) VALUES ('main') ON CONFLICT (id) DO NOTHING;
