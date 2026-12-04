/** Erro com status HTTP, convertido em resposta JSON pelas rotas. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const TWITCH_USERNAME_RE = /^[a-zA-Z0-9_]{2,30}$/;
const DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
const MAX_HTTPS_URL = 2048;
const MAX_DATA_URL = 150_000;

export function validateAvatarUrl(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string') throw new Error('Avatar deve ser uma URL ou imagem');
  const v = value.trim();
  if (v === '') return null;

  if (v.startsWith('data:')) {
    if (v.length > MAX_DATA_URL) throw new Error('Imagem de avatar grande demais (máx. ~110 KB)');
    if (!DATA_IMAGE_RE.test(v)) {
      throw new Error('Imagem de avatar deve ser PNG, JPEG, WebP ou GIF em base64');
    }
    return v;
  }

  if (v.length > MAX_HTTPS_URL) throw new Error('URL de avatar longa demais (máx. 2048 caracteres)');
  let url: URL;
  try {
    url = new URL(v);
  } catch {
    throw new Error('URL de avatar inválida');
  }
  if (url.protocol !== 'https:') throw new Error('URL de avatar deve usar https://');
  if (url.username || url.password) throw new Error('URL de avatar não pode conter credenciais');
  if (url.hostname !== 'static-cdn.jtvnw.net') {
    throw new Error('URL de avatar externa deve ser do CDN da Twitch (static-cdn.jtvnw.net)');
  }
  return url.toString();
}

export function validateColor(value: unknown): string {
  if (typeof value !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value)) {
    throw new Error('Cor deve estar no formato #RRGGBB');
  }
  return value.toLowerCase();
}

export function validateTwitchUsername(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'string') throw new Error('Usuário da Twitch inválido');
  const v = value.trim().replace(/^@/, '');
  if (v === '') return '';
  if (!TWITCH_USERNAME_RE.test(v)) {
    throw new Error('Usuário da Twitch deve ter 2 a 30 letras, números ou _');
  }
  return v;
}

export function validateParticipantName(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Nome inválido');
  if (value.includes('\0')) throw new Error('Nome contém caractere inválido');
  const v = value.trim();
  if (v.length < 1 || v.length > 30) throw new Error('Nome deve ter de 1 a 30 caracteres');
  return v;
}

export async function fetchTwitchAvatarUrl(username: string): Promise<string | null> {
  if (!TWITCH_USERNAME_RE.test(username)) return null;
  try {
    const res = await fetch(`https://decapi.me/twitch/avatar/${encodeURIComponent(username)}`, {
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const text = (await res.text()).trim();
    if (!text.startsWith('https://static-cdn.jtvnw.net/') || text.length > MAX_HTTPS_URL) return null;
    const url = new URL(text);
    if (url.protocol !== 'https:' || url.hostname !== 'static-cdn.jtvnw.net') return null;
    if (url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}
