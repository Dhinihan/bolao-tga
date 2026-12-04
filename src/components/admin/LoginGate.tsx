'use client';

import { KeyRound, Loader2, Lock } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { createAdminApi } from './api';
import { Button, Card } from './ui';

export function LoginGate({
  onLogin,
  initialError,
}: {
  onLogin: (password: string) => void;
  initialError?: string | null;
}) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await createAdminApi(password).verify();
      onLogin(password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao verificar a senha');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="bg-tga-app min-h-screen flex items-center justify-center px-4">
      <Card className="w-full max-w-sm p-7">
        <div className="flex items-center gap-3 mb-5">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[#ffcd5c] to-[#ff8c00] flex items-center justify-center">
            <Lock className="w-5 h-5 text-[#1a0d33]" />
          </div>
          <div>
            <div className="text-[11px] font-black uppercase tracking-[0.2em] text-[#c9a8ff]">
              Painel Admin
            </div>
            <h1 className="text-xl font-black text-white leading-tight">Bolão TGA 2026</h1>
          </div>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <label className="block">
            <span className="text-[12px] font-bold uppercase tracking-wider text-white/60">
              Senha (ADMIN_PASSWORD)
            </span>
            <div className="mt-1 flex items-center gap-2 rounded-lg border border-white/15 bg-black/30 px-3 focus-within:border-[#d64bff]">
              <KeyRound className="w-4 h-4 text-white/40" />
              <input
                type="password"
                autoFocus
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-transparent py-2.5 text-white outline-none"
              />
            </div>
          </label>
          {error && (
            <div className="rounded-lg border border-[#ff2e6e]/45 bg-[#ff2e6e]/12 px-3 py-2 text-[13px] font-semibold text-[#ffb3c8]">
              {error}
            </div>
          )}
          <Button type="submit" variant="primary" className="w-full" disabled={loading}>
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Entrar
          </Button>
        </form>
      </Card>
    </main>
  );
}
