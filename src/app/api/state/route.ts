import { errorResponse, json } from '@/lib/api';
import { getState } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return json(await getState());
  } catch (err) {
    return errorResponse(err);
  }
}
