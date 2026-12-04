import { createHash, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';

const NO_STORE = { 'Cache-Control': 'no-store' };

const PLACEHOLDER_PASSWORD = 'troque-por-uma-senha-forte';

function configuredPassword(): string | null {
  const value = process.env.ADMIN_PASSWORD;
  if (value && value.length > 0) {
    if (process.env.NODE_ENV === 'production' && value === PLACEHOLDER_PASSWORD) {
      return null;
    }
    return value;
  }
  if (process.env.NODE_ENV !== 'production') return 'dev';
  return null;
}

export function isAdminConfigured(): boolean {
  return configuredPassword() !== null;
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/** Retorna uma resposta de erro se a requisição não for de um admin; `null` se for. */
export function requireAdmin(request: Request): NextResponse | null {
  const expected = configuredPassword();
  if (expected === null) {
    return NextResponse.json(
      { error: 'ADMIN_PASSWORD não configurada no servidor' },
      { status: 503, headers: NO_STORE },
    );
  }
  const provided = request.headers.get('x-admin-password') ?? '';
  const ok = provided.length > 0 && timingSafeEqual(sha256(provided), sha256(expected));
  if (!ok) {
    return NextResponse.json(
      { error: 'Senha de administrador inválida' },
      { status: 401, headers: NO_STORE },
    );
  }
  return null;
}
