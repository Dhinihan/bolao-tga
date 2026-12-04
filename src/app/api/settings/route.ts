import { errorResponse, json, readJsonObject } from '@/lib/api';
import { requireAdmin } from '@/lib/auth';
import { updateOverlaySettings } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  try {
    const body = await readJsonObject(request);
    // Tipos de cada campo são validados em updateOverlaySettings.
    const state = await updateOverlaySettings({
      bgOpacity: body.bgOpacity as number | undefined,
      showBanner: body.showBanner as boolean | undefined,
      showAvatars: body.showAvatars as boolean | undefined,
      visible: body.visible as boolean | undefined,
      replayLastEvent: body.replayLastEvent as boolean | undefined,
    });
    return json({ state });
  } catch (err) {
    return errorResponse(err);
  }
}
