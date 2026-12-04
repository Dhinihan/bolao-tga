import { errorResponse, json, readJsonObject } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { upsertParticipantsFromTokens, type ImportOverwriteMode } from '@/lib/db';
import { extractTokensFromText } from '@/lib/tga2026';
import { ApiError } from '@/lib/validation';

export const dynamic = 'force-dynamic';

const MAX_TEXT = 200_000;
const VALID_MODES = new Set<ImportOverwriteMode>(['reject', 'overwrite', 'skip-existing']);

export async function POST(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  try {
    const body = await readJsonObject(request);
    if (typeof body.text !== 'string') throw new ApiError(400, 'Campo "text" é obrigatório');
    if (body.text.length > MAX_TEXT) throw new ApiError(400, 'Texto grande demais');
    const tokens = extractTokensFromText(body.text);
    if (tokens.length === 0) throw new ApiError(400, 'Nenhum token TGA26 encontrado no texto');

    let overwriteMode: ImportOverwriteMode = 'reject';
    if (body.overwriteMode !== undefined) {
      if (typeof body.overwriteMode !== 'string' || !VALID_MODES.has(body.overwriteMode as ImportOverwriteMode)) {
        throw new ApiError(400, 'Campo "overwriteMode" inválido');
      }
      overwriteMode = body.overwriteMode as ImportOverwriteMode;
    }

    const result = await upsertParticipantsFromTokens(tokens, {
      fetchTwitchAvatars: body.fetchTwitchAvatars === true,
      overwriteMode,
    });

    if (result.status === 'conflict') {
      return json(
        {
          error: 'Existem nomes já cadastrados ou duplicados no lote. Confirme antes de sobrescrever.',
          conflicts: result.conflicts,
          duplicatesInBatch: result.duplicatesInBatch,
          newNames: result.newNames,
          errors: result.errors,
        },
        409,
      );
    }

    if (result.imported.length === 0 && result.skipped.length === 0) {
      return json({ error: 'Nenhum token válido', ...result }, 400);
    }
    return json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
