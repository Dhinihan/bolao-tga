import { errorResponse, json, readJsonObject } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { deleteParticipant, updateParticipant } from '@/lib/db';
import { ApiError } from '@/lib/validation';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = await readJsonObject(request);
    const patch: Parameters<typeof updateParticipant>[1] = {};
    if (body.name !== undefined) {
      if (typeof body.name !== 'string') throw new ApiError(400, 'Nome inválido');
      patch.name = body.name;
    }
    if (body.twitchUsername !== undefined) {
      if (typeof body.twitchUsername !== 'string') throw new ApiError(400, 'Usuário da Twitch inválido');
      patch.twitchUsername = body.twitchUsername;
    }
    if (body.avatarUrl !== undefined) {
      if (body.avatarUrl !== null && typeof body.avatarUrl !== 'string') {
        throw new ApiError(400, 'Avatar inválido');
      }
      patch.avatarUrl = body.avatarUrl;
    }
    if (body.color !== undefined) {
      if (typeof body.color !== 'string') throw new ApiError(400, 'Cor inválida');
      patch.color = body.color;
    }
    return json({ state: await updateParticipant(id, patch) });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  try {
    const { id } = await params;
    return json({ state: await deleteParticipant(id) });
  } catch (err) {
    return errorResponse(err);
  }
}
