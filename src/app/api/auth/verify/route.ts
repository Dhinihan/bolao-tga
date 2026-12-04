import { json } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  return json({ ok: true });
}
