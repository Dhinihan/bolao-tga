import type { BolaoStateResponse, OverlaySettings, ParticipantRecord } from '@/lib/types';

export const ADMIN_PW_STORAGE_KEY = 'bolao-tga-admin-pw';

export class AdminApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data: unknown = null,
  ) {
    super(message);
  }
}

export interface ImportConflictData {
  error: string;
  conflicts: string[];
  duplicatesInBatch: string[];
  newNames: string[];
  errors: string[];
}

async function request<T>(
  password: string,
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = { 'x-admin-password': password };
  if (init.body !== undefined) headers['content-type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(path, {
      method: init.method ?? 'GET',
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new AdminApiError('Sem conexão com o servidor', 0);
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // resposta sem JSON
  }
  if (!res.ok) {
    const msg =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : res.status === 401
          ? 'Senha incorreta'
          : res.status === 503
            ? 'ADMIN_PASSWORD não configurada no servidor'
            : `Erro ${res.status}`;
    throw new AdminApiError(msg, res.status, data);
  }
  return data as T;
}

export type StateResult = { state: BolaoStateResponse };
export type ImportOverwriteMode = 'reject' | 'overwrite' | 'skip-existing';

export function createAdminApi(password: string) {
  return {
    verify: () => request<{ ok: true }>(password, '/api/auth/verify', { method: 'POST' }),
    importTokens: (
      text: string,
      fetchTwitchAvatars: boolean,
      overwriteMode: ImportOverwriteMode = 'reject',
    ) =>
      request<{
        imported: ParticipantRecord[];
        skipped?: string[];
        errors: string[];
        state: BolaoStateResponse;
      }>(password, '/api/participants/import', {
        method: 'POST',
        body: { text, fetchTwitchAvatars, overwriteMode },
      }),
    updateParticipant: (
      id: string,
      patch: Partial<Pick<ParticipantRecord, 'name' | 'twitchUsername' | 'avatarUrl' | 'color'>>,
    ) =>
      request<StateResult>(password, `/api/participants/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: patch,
      }),
    deleteParticipant: (id: string) =>
      request<StateResult>(password, `/api/participants/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    setWinner: (catId: string, winnerIndex: number | null) =>
      request<StateResult>(password, '/api/winners', {
        method: 'POST',
        body: { catId, winnerIndex },
      }),
    resetAllWinners: () =>
      request<StateResult>(password, '/api/winners', { method: 'POST', body: { resetAll: true } }),
    updateSettings: (patch: Partial<OverlaySettings> & { replayLastEvent?: boolean }) =>
      request<StateResult>(password, '/api/settings', { method: 'PATCH', body: patch }),
    twitchAvatar: (username: string) =>
      request<{ url: string }>(
        password,
        `/api/twitch-avatar?username=${encodeURIComponent(username)}`,
      ),
  };
}

export type AdminApi = ReturnType<typeof createAdminApi>;
