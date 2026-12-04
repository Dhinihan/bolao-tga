import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';
import {
  CAT_BY_ID,
  cleanPicks,
  cleanWinners,
  computeRaceSnapshot,
  decodeBallot,
  guessTwitchUsername,
} from './tga2026';
import {
  DEFAULT_OVERLAY_SETTINGS,
  RUNNER_COLORS,
  type BolaoStateResponse,
  type LastAwardEvent,
  type OverlaySettings,
  type ParticipantRecord,
} from './types';
import {
  ApiError,
  fetchTwitchAvatarUrl,
  validateAvatarUrl,
  validateColor,
  validateParticipantName,
  validateTwitchUsername,
} from './validation';

export const MAX_PARTICIPANTS = 24;
const MAX_BG_OPACITY = 0.95;

// ---------------------------------------------------------------------------
// Modelo interno de armazenamento
// ---------------------------------------------------------------------------

interface StoredParticipant extends ParticipantRecord {
  rawToken: string | null;
}

interface OverlayRow {
  winners: Record<string, number>;
  lastEvent: LastAwardEvent | null;
  settings: OverlaySettings;
  updatedAt: string;
}

interface Snapshot {
  participants: StoredParticipant[];
  overlay: OverlayRow;
}

/** Linha de importação. Em conflito de nome, `avatarUrl` e `twitchUsername` só preenchem campos vazios; `color`, `sortOrder` e `id` são mantidos. */
interface ImportRow {
  id: string;
  name: string;
  picks: Record<string, number>;
  rawToken: string;
  color: string;
  sortOrder: number;
  avatarUrl: string | null;
  twitchUsername: string;
}

interface ParticipantFields {
  name: string;
  twitchUsername: string;
  avatarUrl: string | null;
  color: string;
}

interface Backend {
  mode: BolaoStateResponse['storageMode'];
  read(): Promise<Snapshot>;
  upsertParticipants(rows: ImportRow[]): Promise<void>;
  updateParticipant(id: string, fields: ParticipantFields): Promise<boolean>;
  deleteParticipant(id: string): Promise<boolean>;
  setWinner(catId: string, winnerIndex: number, event: Omit<LastAwardEvent, 'seq'>): Promise<void>;
  clearWinner(catId: string): Promise<void>;
  resetWinners(): Promise<void>;
  patchSettings(patch: Partial<OverlaySettings>, replayTimestamp: string | null): Promise<void>;
}

// ---------------------------------------------------------------------------
// Normalização de dados vindos do armazenamento
// ---------------------------------------------------------------------------

function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string' || typeof value === 'number') {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return new Date(0).toISOString();
}

function parseJson(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function normalizeSettings(raw: unknown): OverlaySettings {
  const obj = parseJson(raw);
  const r = obj && typeof obj === 'object' ? (obj as Record<string, unknown>) : {};
  const bool = (key: keyof OverlaySettings) =>
    typeof r[key] === 'boolean' ? (r[key] as boolean) : (DEFAULT_OVERLAY_SETTINGS[key] as boolean);
  const op = typeof r.bgOpacity === 'number' && Number.isFinite(r.bgOpacity)
    ? Math.min(MAX_BG_OPACITY, Math.max(0, r.bgOpacity))
    : DEFAULT_OVERLAY_SETTINGS.bgOpacity;
  return {
    bgOpacity: op,
    showBanner: bool('showBanner'),
    showAvatars: bool('showAvatars'),
    visible: bool('visible'),
  };
}

function normalizeLastEvent(raw: unknown): LastAwardEvent | null {
  const obj = parseJson(raw);
  if (!obj || typeof obj !== 'object') return null;
  const e = obj as Partial<LastAwardEvent>;
  if (typeof e.catId !== 'string' || typeof e.seq !== 'number') return null;
  return {
    seq: e.seq,
    catId: e.catId,
    catName: String(e.catName ?? ''),
    winnerIndex: Number(e.winnerIndex ?? 0),
    winnerLabel: String(e.winnerLabel ?? ''),
    winnerSub: String(e.winnerSub ?? ''),
    pts: Number(e.pts ?? 0),
    scorers: Array.isArray(e.scorers) ? e.scorers.map(String) : [],
    newLeaderName: typeof e.newLeaderName === 'string' ? e.newLeaderName : null,
    timestamp: toIso(e.timestamp),
  };
}

function sortParticipants(list: StoredParticipant[]): StoredParticipant[] {
  return [...list].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt),
  );
}

function toResponse(snapshot: Snapshot, mode: BolaoStateResponse['storageMode']): BolaoStateResponse {
  return {
    participants: snapshot.participants.map(({ rawToken: _rawToken, ...p }) => p),
    winners: snapshot.overlay.winners,
    lastEvent: snapshot.overlay.lastEvent,
    settings: snapshot.overlay.settings,
    updatedAt: snapshot.overlay.updatedAt,
    storageMode: mode,
  };
}

function isUniqueViolation(err: unknown): boolean {
  return !!err && typeof err === 'object' && (err as { code?: unknown }).code === '23505';
}

// ---------------------------------------------------------------------------
// Backend Neon
// ---------------------------------------------------------------------------

const DDL = [
  `CREATE TABLE IF NOT EXISTS participants (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    twitch_username TEXT NOT NULL DEFAULT '',
    avatar_url TEXT,
    color TEXT NOT NULL DEFAULT '#ffb52e',
    picks JSONB NOT NULL DEFAULT '{}'::jsonb,
    raw_token TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS participants_name_lower_idx ON participants (LOWER(name))`,
  `CREATE TABLE IF NOT EXISTS overlay_state (
    id TEXT PRIMARY KEY,
    winners JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_event JSONB,
    settings JSONB NOT NULL DEFAULT '{"bgOpacity":0.82,"showBanner":true,"showAvatars":true,"visible":true}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `INSERT INTO overlay_state (id) VALUES ('main') ON CONFLICT (id) DO NOTHING`,
];

const TOUCH = `UPDATE overlay_state SET updated_at = NOW() WHERE id = 'main'`;

function createNeonBackend(databaseUrl: string): Backend {
  const sql = neon(databaseUrl);
  let ready: Promise<void> | null = null;

  const ensureSchema = (): Promise<void> => {
    if (!ready) {
      ready = (async () => {
        for (const stmt of DDL) await sql.query(stmt);
      })().catch((err) => {
        ready = null;
        throw err;
      });
    }
    return ready;
  };

  const q = async (text: string, params: unknown[] = []) => {
    await ensureSchema();
    return (await sql.query(text, params)) as Record<string, unknown>[];
  };

  return {
    mode: 'neon',

    async read() {
      await ensureSchema();
      const [pRows, oRows] = await sql.transaction([
        sql.query(
          `SELECT id, name, twitch_username, avatar_url, color, picks, raw_token, sort_order, created_at
           FROM participants ORDER BY sort_order ASC, created_at ASC`,
        ),
        sql.query(
          `SELECT winners, last_event, settings, updated_at FROM overlay_state WHERE id = 'main'`,
        ),
      ]) as Record<string, unknown>[][];
      const participants: StoredParticipant[] = pRows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        twitchUsername: String(r.twitch_username ?? ''),
        avatarUrl: typeof r.avatar_url === 'string' && r.avatar_url ? r.avatar_url : null,
        color: String(r.color),
        picks: cleanPicks(parseJson(r.picks)),
        rawToken: typeof r.raw_token === 'string' ? r.raw_token : null,
        sortOrder: Number(r.sort_order ?? 0),
        createdAt: toIso(r.created_at),
      }));
      const o = oRows[0] ?? {};
      return {
        participants,
        overlay: {
          winners: cleanWinners(parseJson(o.winners)),
          lastEvent: normalizeLastEvent(o.last_event),
          settings: normalizeSettings(o.settings),
          updatedAt: toIso(o.updated_at),
        },
      };
    },

    async upsertParticipants(rows) {
      await ensureSchema();
      if (rows.length === 0) return;
      await sql.transaction([
        ...rows.map((r) =>
          sql.query(
            `INSERT INTO participants (id, name, twitch_username, avatar_url, color, picks, raw_token, sort_order)
             VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)
             ON CONFLICT ((LOWER(name))) DO UPDATE SET
               name = EXCLUDED.name,
               picks = EXCLUDED.picks,
               raw_token = EXCLUDED.raw_token,
               avatar_url = COALESCE(participants.avatar_url, EXCLUDED.avatar_url),
               twitch_username = CASE WHEN participants.twitch_username = ''
                 THEN EXCLUDED.twitch_username ELSE participants.twitch_username END`,
            [
              r.id,
              r.name,
              r.twitchUsername,
              r.avatarUrl,
              r.color,
              JSON.stringify(r.picks),
              r.rawToken,
              r.sortOrder,
            ],
          ),
        ),
        sql.query(TOUCH),
      ]);
    },

    async updateParticipant(id, f) {
      const rows = await q(
        `UPDATE participants SET name = $2, twitch_username = $3, avatar_url = $4, color = $5
         WHERE id = $1 RETURNING id`,
        [id, f.name, f.twitchUsername, f.avatarUrl, f.color],
      );
      if (rows.length > 0) await q(TOUCH);
      return rows.length > 0;
    },

    async deleteParticipant(id) {
      const rows = await q(`DELETE FROM participants WHERE id = $1 RETURNING id`, [id]);
      if (rows.length > 0) await q(TOUCH);
      return rows.length > 0;
    },

    async setWinner(catId, winnerIndex, event) {
      // seq é incrementado no próprio UPDATE para não perder incrementos concorrentes.
      await q(
        `UPDATE overlay_state SET
           winners = winners || jsonb_build_object($1::text, $2::int),
           last_event = jsonb_set($3::jsonb, '{seq}',
             to_jsonb(COALESCE((last_event->>'seq')::int, 0) + 1)),
           updated_at = NOW()
         WHERE id = 'main'`,
        [catId, winnerIndex, JSON.stringify({ ...event, seq: 0 })],
      );
    },

    async clearWinner(catId) {
      await q(
        `UPDATE overlay_state SET
           winners = winners - $1::text,
           last_event = CASE WHEN last_event->>'catId' = $1::text THEN NULL ELSE last_event END,
           updated_at = NOW()
         WHERE id = 'main'`,
        [catId],
      );
    },

    async resetWinners() {
      await q(
        `UPDATE overlay_state SET winners = '{}'::jsonb, last_event = NULL, updated_at = NOW()
         WHERE id = 'main'`,
      );
    },

    async patchSettings(patch, replayTimestamp) {
      await q(
        `UPDATE overlay_state SET
           settings = settings || $1::jsonb,
           last_event = CASE
             WHEN $2::text IS NULL OR last_event IS NULL THEN last_event
             ELSE jsonb_set(
               jsonb_set(last_event, '{seq}', to_jsonb(COALESCE((last_event->>'seq')::int, 0) + 1)),
               '{timestamp}', to_jsonb($2::text))
           END,
           updated_at = NOW()
         WHERE id = 'main'`,
        [JSON.stringify(patch), replayTimestamp],
      );
    },
  };
}

// ---------------------------------------------------------------------------
// Backend local (só desenvolvimento): arquivo JSON com fila de escrita
// ---------------------------------------------------------------------------

interface LocalFile {
  participants: StoredParticipant[];
  overlay: OverlayRow;
}

interface LocalGlobals {
  __bolaoLocalQueue?: Promise<unknown>;
}

function createLocalBackend(): Backend {
  const filePath = path.join(process.cwd(), '.local-dev-db.json');
  const g = globalThis as LocalGlobals;

  const emptyFile = (): LocalFile => ({
    participants: [],
    overlay: {
      winners: {},
      lastEvent: null,
      settings: { ...DEFAULT_OVERLAY_SETTINGS },
      updatedAt: new Date().toISOString(),
    },
  });

  const load = async (): Promise<LocalFile> => {
    let raw: string;
    try {
      raw = await fs.readFile(filePath, 'utf8');
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return emptyFile();
      throw err;
    }
    const parsed = JSON.parse(raw) as Partial<LocalFile>;
    const base = emptyFile();
    const participants = Array.isArray(parsed.participants) ? parsed.participants : [];
    return {
      participants: participants.map((p) => ({
        id: String(p.id),
        name: String(p.name),
        twitchUsername: String(p.twitchUsername ?? ''),
        avatarUrl: typeof p.avatarUrl === 'string' && p.avatarUrl ? p.avatarUrl : null,
        color: String(p.color ?? RUNNER_COLORS[0]),
        picks: cleanPicks(p.picks),
        rawToken: typeof p.rawToken === 'string' ? p.rawToken : null,
        sortOrder: Number(p.sortOrder ?? 0),
        createdAt: toIso(p.createdAt),
      })),
      overlay: {
        winners: cleanWinners(parsed.overlay?.winners),
        lastEvent: normalizeLastEvent(parsed.overlay?.lastEvent),
        settings: normalizeSettings(parsed.overlay?.settings),
        updatedAt: parsed.overlay?.updatedAt ? toIso(parsed.overlay.updatedAt) : base.overlay.updatedAt,
      },
    };
  };

  const save = async (data: LocalFile): Promise<void> => {
    const tmp = `${filePath}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmp, filePath);
  };

  // Fila global ao processo: serializa leituras e escritas, mesmo entre bundles de rotas diferentes.
  const enqueue = <T>(fn: () => Promise<T>): Promise<T> => {
    const prev = g.__bolaoLocalQueue ?? Promise.resolve();
    const next = prev.catch(() => undefined).then(fn);
    g.__bolaoLocalQueue = next.catch(() => undefined);
    return next;
  };

  const mutate = <T>(fn: (data: LocalFile) => T): Promise<T> =>
    enqueue(async () => {
      const data = await load();
      const result = fn(data);
      data.overlay.updatedAt = new Date().toISOString();
      await save(data);
      return result;
    });

  return {
    mode: 'local-dev',

    read: () =>
      enqueue(async () => {
        const data = await load();
        return { participants: sortParticipants(data.participants), overlay: data.overlay };
      }),

    upsertParticipants: (rows) =>
      mutate((data) => {
        const now = new Date().toISOString();
        for (const r of rows) {
          const existing = data.participants.find(
            (p) => p.name.toLowerCase() === r.name.toLowerCase(),
          );
          if (existing) {
            existing.name = r.name;
            existing.picks = r.picks;
            existing.rawToken = r.rawToken;
            existing.avatarUrl = existing.avatarUrl ?? r.avatarUrl;
            existing.twitchUsername = existing.twitchUsername || r.twitchUsername;
          } else {
            data.participants.push({ ...r, createdAt: now });
          }
        }
      }),

    updateParticipant: (id, f) =>
      mutate((data) => {
        const p = data.participants.find((x) => x.id === id);
        if (!p) return false;
        const clash = data.participants.some(
          (x) => x.id !== id && x.name.toLowerCase() === f.name.toLowerCase(),
        );
        if (clash) throw new ApiError(409, `Já existe um participante chamado "${f.name}"`);
        Object.assign(p, f);
        return true;
      }),

    deleteParticipant: (id) =>
      mutate((data) => {
        const before = data.participants.length;
        data.participants = data.participants.filter((p) => p.id !== id);
        return data.participants.length !== before;
      }),

    setWinner: (catId, winnerIndex, event) =>
      mutate((data) => {
        data.overlay.winners = { ...data.overlay.winners, [catId]: winnerIndex };
        data.overlay.lastEvent = { ...event, seq: (data.overlay.lastEvent?.seq ?? 0) + 1 };
      }),

    clearWinner: (catId) =>
      mutate((data) => {
        const { [catId]: _removed, ...rest } = data.overlay.winners;
        data.overlay.winners = rest;
        if (data.overlay.lastEvent?.catId === catId) data.overlay.lastEvent = null;
      }),

    resetWinners: () =>
      mutate((data) => {
        data.overlay.winners = {};
        data.overlay.lastEvent = null;
      }),

    patchSettings: (patch, replayTimestamp) =>
      mutate((data) => {
        data.overlay.settings = { ...data.overlay.settings, ...patch };
        const ev = data.overlay.lastEvent;
        if (replayTimestamp && ev) {
          data.overlay.lastEvent = { ...ev, seq: ev.seq + 1, timestamp: replayTimestamp };
        }
      }),
  };
}

// ---------------------------------------------------------------------------
// Seleção do backend
// ---------------------------------------------------------------------------

let backendSingleton: Backend | null = null;

function backend(): Backend {
  if (backendSingleton) return backendSingleton;
  const url = process.env.DATABASE_URL;
  if (url && url.trim()) {
    backendSingleton = createNeonBackend(url.trim());
  } else if (process.env.NODE_ENV === 'production') {
    throw new ApiError(503, 'DATABASE_URL não configurada');
  } else {
    backendSingleton = createLocalBackend();
  }
  return backendSingleton;
}

// ---------------------------------------------------------------------------
// API pública
// ---------------------------------------------------------------------------

export async function getState(): Promise<BolaoStateResponse> {
  const b = backend();
  return toResponse(await b.read(), b.mode);
}

export type ImportOverwriteMode = 'reject' | 'overwrite' | 'skip-existing';

export type ImportTokensResult =
  | {
      status: 'ok';
      imported: ParticipantRecord[];
      skipped: string[];
      errors: string[];
      state: BolaoStateResponse;
    }
  | {
      status: 'conflict';
      conflicts: string[];
      duplicatesInBatch: string[];
      newNames: string[];
      errors: string[];
    };

export async function upsertParticipantsFromTokens(
  tokens: string[],
  options: { fetchTwitchAvatars?: boolean; overwriteMode?: ImportOverwriteMode } = {},
): Promise<ImportTokensResult> {
  const b = backend();
  const mode: ImportOverwriteMode = options.overwriteMode ?? 'reject';
  const errors: string[] = [];

  // Decodifica e detecta nomes repetidos dentro do próprio lote.
  const byName = new Map<string, { name: string; picks: Record<string, number>; rawToken: string }>();
  const duplicatesSet = new Set<string>();
  tokens.forEach((token, idx) => {
    try {
      const ballot = decodeBallot(token);
      const key = ballot.name.toLowerCase();
      if (byName.has(key)) {
        duplicatesSet.add(ballot.name);
      }
      byName.set(key, ballot);
    } catch (err) {
      const reason = err instanceof SyntaxError ? 'conteúdo inválido' : (err as Error).message;
      errors.push(`Token ${idx + 1}: ${reason}`);
    }
  });

  const snapshot = await b.read();
  const existingByName = new Map(snapshot.participants.map((p) => [p.name.toLowerCase(), p]));

  const conflicts: string[] = [];
  const newNames: string[] = [];
  for (const [key, ballot] of byName) {
    if (existingByName.has(key)) {
      conflicts.push(existingByName.get(key)!.name);
    } else {
      newNames.push(ballot.name);
    }
  }
  const duplicatesInBatch = [...duplicatesSet];

  if (mode === 'reject' && (conflicts.length > 0 || duplicatesInBatch.length > 0)) {
    return {
      status: 'conflict',
      conflicts,
      duplicatesInBatch,
      newNames,
      errors,
    };
  }

  let nextSort = snapshot.participants.reduce((m, p) => Math.max(m, p.sortOrder), -1) + 1;
  let total = snapshot.participants.length;

  const rows: ImportRow[] = [];
  const skipped: string[] = [];
  for (const [key, ballot] of byName) {
    const existing = existingByName.get(key);
    if (existing) {
      if (mode === 'skip-existing') {
        skipped.push(existing.name);
        continue;
      }
      rows.push({
        id: existing.id,
        name: ballot.name,
        picks: ballot.picks,
        rawToken: ballot.rawToken,
        color: existing.color,
        sortOrder: existing.sortOrder,
        avatarUrl: null,
        twitchUsername: '',
      });
      continue;
    }
    if (total >= MAX_PARTICIPANTS) {
      errors.push(`${ballot.name}: limite de ${MAX_PARTICIPANTS} participantes atingido`);
      continue;
    }
    const guessedTwitch = guessTwitchUsername(ballot.name);
    rows.push({
      id: randomUUID(),
      name: ballot.name,
      picks: ballot.picks,
      rawToken: ballot.rawToken,
      color: RUNNER_COLORS[total % RUNNER_COLORS.length],
      sortOrder: nextSort,
      avatarUrl: null,
      twitchUsername: guessedTwitch.length >= 2 ? guessedTwitch : '',
    });
    nextSort += 1;
    total += 1;
  }

  if (options.fetchTwitchAvatars) {
    // Busca sequencial com pequena pausa para evitar rate-limit do decapi.me em lotes.
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      const existing = existingByName.get(row.name.toLowerCase());
      if (existing?.avatarUrl) continue;
      const username = existing?.twitchUsername || row.twitchUsername || guessTwitchUsername(row.name);
      if (!username) continue;
      if (i > 0) await new Promise((resolve) => setTimeout(resolve, 250));
      const avatar = await fetchTwitchAvatarUrl(username);
      if (avatar) {
        row.avatarUrl = avatar;
        row.twitchUsername = username;
      }
    }
  }

  try {
    await b.upsertParticipants(rows);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError(409, 'Conflito de nomes durante a importação. Tente de novo.');
    }
    throw err;
  }

  const state = toResponse(await b.read(), b.mode);
  const importedIds = new Set(rows.map((r) => r.id));
  const importedNames = new Set(rows.map((r) => r.name.toLowerCase()));
  const imported = state.participants.filter(
    (p) => importedIds.has(p.id) || importedNames.has(p.name.toLowerCase()),
  );
  return { status: 'ok', imported, skipped, errors, state };
}

export async function updateParticipant(
  id: string,
  patch: { name?: string; twitchUsername?: string; avatarUrl?: string | null; color?: string },
): Promise<BolaoStateResponse> {
  const b = backend();
  const snapshot = await b.read();
  const current = snapshot.participants.find((p) => p.id === id);
  if (!current) throw new ApiError(404, 'Participante não encontrado');

  let fields: ParticipantFields;
  try {
    fields = {
      name: patch.name !== undefined ? validateParticipantName(patch.name) : current.name,
      twitchUsername:
        patch.twitchUsername !== undefined
          ? validateTwitchUsername(patch.twitchUsername)
          : current.twitchUsername,
      avatarUrl: patch.avatarUrl !== undefined ? validateAvatarUrl(patch.avatarUrl) : current.avatarUrl,
      color: patch.color !== undefined ? validateColor(patch.color) : current.color,
    };
  } catch (err) {
    throw new ApiError(400, (err as Error).message);
  }

  const clash = snapshot.participants.some(
    (p) => p.id !== id && p.name.toLowerCase() === fields.name.toLowerCase(),
  );
  if (clash) throw new ApiError(409, `Já existe um participante chamado "${fields.name}"`);

  let found: boolean;
  try {
    found = await b.updateParticipant(id, fields);
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError(409, `Já existe um participante chamado "${fields.name}"`);
    }
    throw err;
  }
  if (!found) throw new ApiError(404, 'Participante não encontrado');
  return getState();
}

export async function deleteParticipant(id: string): Promise<BolaoStateResponse> {
  const found = await backend().deleteParticipant(id);
  if (!found) throw new ApiError(404, 'Participante não encontrado');
  return getState();
}

/** Nome do líder isolado (rank 1 único com pontos), ou `null` em empate ou sem pontos. */
function soleLeader(participants: ParticipantRecord[], winners: Record<string, number>): string | null {
  const { runners } = computeRaceSnapshot(participants, winners, null);
  const top = runners.filter((r) => r.rank === 1);
  return top.length === 1 && top[0].pts > 0 ? top[0].participant.name : null;
}

export async function setCategoryWinner(
  catId: string,
  winnerIndex: number | null,
): Promise<BolaoStateResponse> {
  const cat = CAT_BY_ID[catId];
  if (!cat) throw new ApiError(400, `Categoria desconhecida: ${catId}`);
  const b = backend();

  if (winnerIndex === null) {
    await b.clearWinner(catId);
    return getState();
  }

  if (!Number.isInteger(winnerIndex) || winnerIndex < 0 || winnerIndex >= cat.opts.length) {
    throw new ApiError(400, `Índice de vencedor inválido para ${cat.name}`);
  }

  const snapshot = await b.read();
  const participants = snapshot.participants;
  const prevWinners = { ...snapshot.overlay.winners };
  delete prevWinners[catId];
  const nextWinners = { ...prevWinners, [catId]: winnerIndex };

  const before = soleLeader(participants, prevWinners);
  const after = soleLeader(participants, nextWinners);
  const nominee = cat.opts[winnerIndex];

  await b.setWinner(catId, winnerIndex, {
    catId,
    catName: cat.name,
    winnerIndex,
    winnerLabel: nominee.label,
    winnerSub: nominee.sub,
    pts: cat.pts,
    scorers: participants.filter((p) => p.picks[catId] === winnerIndex).map((p) => p.name),
    newLeaderName: after !== null && after !== before ? after : null,
    timestamp: new Date().toISOString(),
  });
  return getState();
}

export async function resetAllWinners(): Promise<BolaoStateResponse> {
  await backend().resetWinners();
  return getState();
}

export async function updateOverlaySettings(
  patch: Partial<OverlaySettings> & { replayLastEvent?: boolean },
): Promise<BolaoStateResponse> {
  const clean: Partial<OverlaySettings> = {};
  if (patch.bgOpacity !== undefined) {
    if (typeof patch.bgOpacity !== 'number' || !Number.isFinite(patch.bgOpacity)) {
      throw new ApiError(400, 'bgOpacity deve ser um número');
    }
    clean.bgOpacity = Math.min(MAX_BG_OPACITY, Math.max(0, patch.bgOpacity));
  }
  for (const key of ['showBanner', 'showAvatars', 'visible'] as const) {
    if (patch[key] !== undefined) {
      if (typeof patch[key] !== 'boolean') throw new ApiError(400, `${key} deve ser true ou false`);
      clean[key] = patch[key];
    }
  }
  if (patch.replayLastEvent !== undefined && typeof patch.replayLastEvent !== 'boolean') {
    throw new ApiError(400, 'replayLastEvent deve ser true ou false');
  }
  const replayTimestamp = patch.replayLastEvent ? new Date().toISOString() : null;
  await backend().patchSettings(clean, replayTimestamp);
  return getState();
}
