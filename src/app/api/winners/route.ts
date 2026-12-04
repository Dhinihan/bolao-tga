import { errorResponse, json, readJsonObject } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { resetAllWinners, setCategoryWinner } from '@/lib/db';
import { ApiError } from '@/lib/validation';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  try {
    const body = await readJsonObject(request);
    if (body.resetAll === true) {
      return json({ state: await resetAllWinners() });
    }
    if (typeof body.catId !== 'string') throw new ApiError(400, 'Campo "catId" é obrigatório');
    const idx = body.winnerIndex;
    if (idx !== null && typeof idx !== 'number') {
      throw new ApiError(400, 'Campo "winnerIndex" deve ser número ou null');
    }
    return json({ state: await setCategoryWinner(body.catId, idx) });
  } catch (err) {
    return errorResponse(err);
  }
}
