'use client';

import { Crown, Eye, EyeOff, Loader2, MonitorPlay, Repeat, Users, Vote } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { computeRaceSnapshot, TOTAL_CATEGORIES } from '@/lib/tga2026';
import type { AdminTabProps } from './types';
import { Button, CopyButton, absoluteUrl } from './ui';

export function ControlBar({
  state,
  api,
  applyState,
  notify,
  previewOpen,
  onTogglePreview,
}: AdminTabProps & { previewOpen: boolean; onTogglePreview: () => void }) {
  const [busy, setBusy] = useState<'visible' | 'replay' | null>(null);
  const [overlayUrl, setOverlayUrl] = useState('/overlay');
  useEffect(() => setOverlayUrl(absoluteUrl('/overlay')), []);

  const snapshot = useMemo(
    () => computeRaceSnapshot(state.participants, state.winners, state.lastEvent),
    [state.participants, state.winners, state.lastEvent],
  );
  const leaders = snapshot.runners.filter((r) => r.rank === 1 && r.pts > 0);
  const visible = state.settings.visible;

  const toggleVisible = async () => {
    setBusy('visible');
    try {
      const { state: next } = await api.updateSettings({ visible: !visible });
      applyState(next);
      notify(visible ? 'Overlay escondido na live' : 'Overlay visível na live');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Falha ao salvar', 'error');
    } finally {
      setBusy(null);
    }
  };

  const replay = async () => {
    setBusy('replay');
    try {
      const { state: next } = await api.updateSettings({ replayLastEvent: true });
      applyState(next);
      notify('Última animação enviada de novo para o overlay');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Falha ao repetir', 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2 text-[13px] font-bold">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1.5 text-white/85">
          <Users className="w-3.5 h-3.5 text-[#c9a8ff]" />
          {state.participants.length} participantes
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/8 px-3 py-1.5 text-white/85">
          <Vote className="w-3.5 h-3.5 text-[#5ee6a8]" />
          <span className="font-mono-num">
            {snapshot.decidedCount}/{TOTAL_CATEGORIES}
          </span>{' '}
          apuradas
        </span>
        <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#ffb52e]/15 px-3 py-1.5 text-[#fde68a]">
          <Crown className="w-3.5 h-3.5 shrink-0 text-[#ffb52e]" />
          <span className="truncate">
            {leaders.length === 0
              ? 'Sem líder ainda'
              : `${leaders.map((l) => l.participant.name).join(' & ')} (${leaders[0].pts} pts)`}
          </span>
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant={visible ? 'ghost' : 'danger'} disabled={busy != null} onClick={toggleVisible}>
          {busy === 'visible' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : visible ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
          {visible ? 'Esconder Overlay' : 'Mostrar Overlay'}
        </Button>
        <Button disabled={busy != null || !state.lastEvent} onClick={replay}>
          {busy === 'replay' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Repeat className="w-4 h-4" />}
          Repetir última animação
        </Button>
        <CopyButton text={overlayUrl} label="Copiar link do OBS" />
        <Button variant={previewOpen ? 'primary' : 'ghost'} onClick={onTogglePreview}>
          <MonitorPlay className="w-4 h-4" />
          Mini-Preview
        </Button>
      </div>
    </div>
  );
}
