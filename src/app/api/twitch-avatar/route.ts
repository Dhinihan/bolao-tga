import { json } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { fetchTwitchAvatarUrl, validateTwitchUsername } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  let username: string;
  try {
    username = validateTwitchUsername(new URL(request.url).searchParams.get('username'));
  } catch (err) {
    return json({ error: (err as Error).message }, 400);
  }
  if (!username) return json({ error: 'Parâmetro "username" é obrigatório' }, 400);
  const url = await fetchTwitchAvatarUrl(username);
  if (!url) return json({ error: `Avatar não encontrado para ${username}` }, 404);
  return json({ url });
}
