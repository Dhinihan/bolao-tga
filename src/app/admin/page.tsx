'use client';

import { AlertTriangle, Image as ImageIcon, Loader2, LogOut, Radio, Settings2, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HorsesRaceOverlay } from '@/components/HorsesRaceOverlay';
import { ADMIN_PW_STORAGE_KEY, AdminApiError, createAdminApi } from '@/components/admin/api';
import { ControlBar } from '@/components/admin/ControlBar';
import { LiveTab } from '@/components/admin/LiveTab';
import { LoginGate } from '@/components/admin/LoginGate';
import { OverlaySettingsTab } from '@/components/admin/OverlaySettingsTab';
import { ParticipantsTab } from '@/components/admin/ParticipantsTab';
import type { AdminTabProps } from '@/components/admin/types';
import { useBolaoState, useOverlayEvents } from '@/lib/useBolaoState';

type TabKey = 'live' | 'participants' | 'overlay';

const TABS: { key: TabKey; label: string; icon: typeof Radio }[] = [
  { key: 'live', label: 'Ao Vivo (Apuração)', icon: Radio },
  { key: 'participants', label: 'Participantes & Fotos', icon: ImageIcon },
  { key: 'overlay', label: 'Overlay & OBS', icon: Settings2 },
];

const PREVIEW_PREF_KEY = 'bolao-tga-admin-preview';

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null) {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // armazenamento bloqueado: segue só em memória
  }
}

export default function AdminPage() {
  const [password, setPassword] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    setPassword(readStorage(ADMIN_PW_STORAGE_KEY));
    setHydrated(true);
  }, []);

  const login = (pw: string) => {
    writeStorage(ADMIN_PW_STORAGE_KEY, pw);
    setLoginError(null);
    setPassword(pw);
  };

  const logout = useCallback((reason?: string) => {
    writeStorage(ADMIN_PW_STORAGE_KEY, null);
    setLoginError(reason ?? null);
    setPassword(null);
  }, []);

  if (!hydrated) {
    return <main className="bg-tga-app min-h-screen" />;
  }
  if (!password) {
    return <LoginGate onLogin={login} initialError={loginError} />;
  }
  return <AdminDashboard password={password} onLogout={logout} />;
}

interface Toast {
  id: number;
  message: string;
  kind: 'ok' | 'error';
}

function AdminDashboard({
  password,
  onLogout,
}: {
  password: string;
  onLogout: (reason?: string) => void;
}) {
  const api = useMemo(() => createAdminApi(password), [password]);
  const { state, error, applyState } = useBolaoState(2000);
  const { showEventBurst, showAwardBanner } = useOverlayEvents(state);
  const [tab, setTab] = useState<TabKey>('live');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  useEffect(() => {
    setPreviewOpen(readStorage(PREVIEW_PREF_KEY) === '1');
  }, []);

  // Senha salva pode ter mudado no servidor: confere ao abrir o painel.
  useEffect(() => {
    api.verify().catch((err: unknown) => {
      if (err instanceof AdminApiError && (err.status === 401 || err.status === 503)) {
        onLogout(err.message);
      }
    });
  }, [api, onLogout]);

  const notify = useCallback<AdminTabProps['notify']>((message, kind = 'ok') => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-3), { id, message, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 6000 : 3200);
  }, []);

  const togglePreview = () => {
    setPreviewOpen((v) => {
      writeStorage(PREVIEW_PREF_KEY, v ? '0' : '1');
      return !v;
    });
  };

  if (!state) {
    return (
      <main className="bg-tga-app min-h-screen flex items-center justify-center text-white/70">
        {error ? (
          <div className="flex items-center gap-2">
            <WifiOff className="w-5 h-5 text-[#ff9bb8]" /> Não foi possível carregar o estado ({error}). Tentando de novo...
          </div>
        ) : (
          <Loader2 className="w-6 h-6 animate-spin" />
        )}
      </main>
    );
  }

  const tabProps: AdminTabProps = { state, api, applyState, notify };

  return (
    <main className="bg-tga-app min-h-screen text-[#f3efff]">
      <div className="mx-auto max-w-6xl px-4 py-5 sm:py-7 space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-black uppercase tracking-[0.22em] text-[#c9a8ff]">Painel Admin</div>
            <h1 className="text-2xl font-black leading-tight text-white">
              Bolão <span className="text-[#ffb52e]">TGA 2026</span> 🐎
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {error && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff2e6e]/40 bg-[#ff2e6e]/12 px-3 py-1 text-[12px] font-bold text-[#ffb3c8]">
                <WifiOff className="w-3.5 h-3.5" /> Reconectando...
              </span>
            )}
            {state.storageMode === 'local-dev' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffb52e]/50 bg-[#ffb52e]/12 px-3 py-1 text-[12px] font-bold text-[#fde68a]">
                <AlertTriangle className="w-3.5 h-3.5" />
                Modo local sem Neon. Configure DATABASE_URL em produção.
              </span>
            )}
            <button
              type="button"
              onClick={() => onLogout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/6 px-3 py-1.5 text-[12px] font-bold text-white/80 hover:bg-white/12"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair
            </button>
          </div>
        </header>

        <div className="rounded-2xl border border-[#c9a8ff]/15 bg-[#1a0d33]/60 p-3 sm:p-4 backdrop-blur-sm">
          <ControlBar {...tabProps} previewOpen={previewOpen} onTogglePreview={togglePreview} />
        </div>

        {previewOpen && (
          <div
            className="relative aspect-video w-full overflow-hidden rounded-2xl border border-[#c9a8ff]/20 shadow-[0_14px_40px_rgba(0,0,0,0.45)]"
            style={{
              background:
                'radial-gradient(700px 300px at 70% 10%, rgba(214,75,255,0.25), transparent 60%), linear-gradient(160deg, #1d0c3a 0%, #110824 60%, #07040f 100%)',
            }}
          >
            <HorsesRaceOverlay
              state={state}
              showEventBurst={showEventBurst}
              showAwardBanner={showAwardBanner}
              interactive
            />
            <span className="absolute left-2 top-2 rounded-full bg-black/50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-white/60">
              Preview 1920×1080
            </span>
          </div>
        )}

        <nav className="flex gap-1 overflow-x-auto rounded-xl bg-black/25 p-1">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-bold transition ${
                tab === key ? 'bg-gradient-to-r from-[#8b3dff] to-[#d64bff] text-white shadow' : 'text-white/65 hover:bg-white/8'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>

        {tab === 'live' && <LiveTab {...tabProps} />}
        {tab === 'participants' && <ParticipantsTab {...tabProps} />}
        {tab === 'overlay' && <OverlaySettingsTab {...tabProps} />}
      </div>

      <div className="fixed bottom-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-banner-pop rounded-xl border px-4 py-2.5 text-[13px] font-bold shadow-lg backdrop-blur-md ${
              t.kind === 'error'
                ? 'border-[#ff2e6e]/50 bg-[#3a0d1f]/95 text-[#ffb3c8]'
                : 'border-[#5ee6a8]/45 bg-[#0d2a20]/95 text-[#c6ffdf]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </main>
  );
}
