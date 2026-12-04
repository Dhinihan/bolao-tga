import { NextResponse } from 'next/server';
import { ApiError } from './validation';

export const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' } as const;

export function json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

export function errorResponse(err: unknown): NextResponse {
  if (err instanceof ApiError) return json({ error: err.message }, err.status);
  console.error('[api] erro inesperado:', err);
  return json({ error: 'Erro interno do servidor' }, 500);
}

/** Lê o corpo como objeto JSON ou lança ApiError 400. */
export async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError(400, 'Corpo da requisição não é JSON válido');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Corpo da requisição deve ser um objeto JSON');
  }
  return body as Record<string, unknown>;
}
