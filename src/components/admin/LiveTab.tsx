'use client';

import { Check, Loader2, RotateCcw, Search, Star, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATS, GROUP_NAMES, type Category } from '@/lib/tga2026';
import type { AdminTabProps } from './types';
import { Button, Card, ConfirmButton } from './ui';

type Filter = 'all' | 'pending' | 'decided' | `group:${string}`;

function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

interface Staged {
  catId: string;
  winnerIndex: number;
}

export function LiveTab({ state, api, applyState, notify }: AdminTabProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [staged, setStaged] = useState<Staged | null>(null);
  const [busyCat, setBusyCat] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const { winners, participants } = state;

  const visibleCats = useMemo(() => {
    const q = normalize(query.trim());
    return CATS.filter((cat) => {
      const decided = winners[cat.id] != null;
      if (filter === 'pending' && decided) return false;
      if (filter === 'decided' && !decided) return false;
      if (filter.startsWith('group:') && cat.group !== filter.slice(6)) return false;
      if (!q) return true;
      return (
        normalize(cat.name).includes(q) ||
        cat.opts.some((o) => normalize(o.label).includes(q) || normalize(o.sub).includes(q))
      );
    });
  }, [query, filter, winners]);

  const decidedCount = CATS.filter((c) => winners[c.id] != null).length;

  const scorersFor = (catId: string, idx: number) =>
    participants.filter((p) => p.picks[catId] === idx).map((p) => p.name);

  const pickCountFor = (catId: string, idx: number) =>
    participants.reduce((n, p) => (p.picks[catId] === idx ? n + 1 : n), 0);

  const confirm = async () => {
    if (!staged) return;
    const cat = CATS.find((c) => c.id === staged.catId);
    setBusyCat(staged.catId);
    try {
      const { state: next } = await api.setWinner(staged.catId, staged.winnerIndex);
      applyState(next);
      notify(`${cat?.name}: ${cat?.opts[staged.winnerIndex]?.label} confirmado no overlay`);
      setStaged(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Falha ao salvar', 'error');
    } finally {
      setBusyCat(null);
    }
  };

  const undo = async (cat: Category) => {
    setBusyCat(cat.id);
    try {
      const { state: next } = await api.setWinner(cat.id, null);
      applyState(next);
      notify(`${cat.name}: apuração desfeita`);
      if (staged?.catId === cat.id) setStaged(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Falha ao desfazer', 'error');
    } finally {
      setBusyCat(null);
    }
  };

  const resetAll = async () => {
    setResetting(true);
    try {
      const { state: next } = await api.resetAllWinners();
      applyState(next);
      setStaged(null);
      notify('Todas as apurações foram zeradas');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Falha ao zerar', 'error');
    } finally {
      setResetting(false);
    }
  };

  const filters: { key: Filter; label: string }[] = [
    { key: 'all', label: 'Todas' },
    { key: 'pending', label: `Pendentes (${CATS.length - decidedCount})` },
    { key: 'decided', label: `Apuradas (${decidedCount})` },
    ...GROUP_NAMES.map((g) => ({ key: `group:${g}` as Filter, label: g })),
  ];

  return (
    <div className="space-y-4">
      <Card className="p-3 sm:p-4 space-y-3">
        <div className="flex items-center gap-2 rounded-lg border border-white/12 bg-black/25 px-3 focus-within:border-[#d64bff]">
          <Search className="w-4 h-4 text-white/40" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar categoria ou indicado (ex.: GTA, Atuação, Cellbit)"
            className="w-full bg-transparent py-2.5 text-[14px] text-white outline-none placeholder:text-white/35"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="text-white/50 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-full px-3 py-1 text-[12px] font-bold transition ${
                filter === f.key
                  ? 'bg-[#d64bff] text-white'
                  : 'bg-white/6 text-white/70 hover:bg-white/12'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </Card>

      {visibleCats.length === 0 && (
        <div className="py-10 text-center text-white/50">Nenhuma categoria encontrada.</div>
      )}

      <div className="grid gap-3 lg:grid-cols-2">
        {visibleCats.map((cat) => {
          const winnerIdx = winners[cat.id];
          const decided = winnerIdx != null;
          const isStagedCat = staged?.catId === cat.id;
          const busy = busyCat === cat.id;
          const stagedScorers = isStagedCat ? scorersFor(cat.id, staged.winnerIndex) : [];

          return (
            <Card
              key={cat.id}
              className={`p-4 ${
                isStagedCat
                  ? '!border-[#ffb52e] shadow-[0_0_0_1px_#ffb52e,0_10px_30px_rgba(255,181,46,0.2)]'
                  : decided
                    ? '!border-[#5ee6a8]/35'
                    : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-[0.18em] text-[#c9a8ff]/70">
                    {cat.group}
                  </div>
                  <h3 className="text-[16px] font-black text-white leading-tight">
                    {cat.name}
                    {cat.pts > 1 && (
                      <span className="ml-2 rounded bg-[#ffb52e] px-1.5 py-0.5 align-middle text-[10px] font-black text-[#1a0d33]">
                        +{cat.pts} PTS
                      </span>
                    )}
                  </h3>
                </div>
                {decided && (
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => undo(cat)}>
                    {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                    Desfazer
                  </Button>
                )}
              </div>

              <div className="mt-3 grid gap-1.5">
                {cat.opts.map((opt, idx) => {
                  const isWinner = winnerIdx === idx;
                  const isStaged = isStagedCat && staged.winnerIndex === idx;
                  const count = pickCountFor(cat.id, idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setStaged(isStaged || isWinner ? null : { catId: cat.id, winnerIndex: idx })
                      }
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left transition ${
                        isWinner
                          ? 'border-[#5ee6a8]/70 bg-[#5ee6a8]/15'
                          : isStaged
                            ? 'border-[#ffb52e] bg-[#ffb52e]/15'
                            : 'border-white/8 bg-white/4 hover:border-[#d64bff]/60 hover:bg-[#d64bff]/10'
                      }`}
                    >
                      {isWinner ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5ee6a8]">
                          <Star className="w-3 h-3 text-[#0b2a1d] fill-[#0b2a1d]" />
                        </span>
                      ) : (
                        <span
                          className={`h-5 w-5 shrink-0 rounded-full border-2 ${
                            isStaged ? 'border-[#ffb52e] bg-[#ffb52e]/40' : 'border-white/25'
                          }`}
                        />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-bold text-white">{opt.label}</span>
                        {opt.sub && <span className="block truncate text-[11px] text-white/50">{opt.sub}</span>}
                      </span>
                      <span className="shrink-0 font-mono-num text-[11px] font-bold text-white/45" title="Palpites neste indicado">
                        {count} 🐎
                      </span>
                    </button>
                  );
                })}
              </div>

              {isStagedCat && (
                <div className="mt-3 rounded-xl border border-[#ffb52e]/60 bg-[#ffb52e]/10 p-3 animate-banner-pop">
                  <div className="text-[13px] font-bold text-[#fde68a]">
                    {decided ? 'Trocar vencedor para ' : 'Vencedor: '}
                    <span className="text-white">{cat.opts[staged.winnerIndex].label}</span>
                  </div>
                  <div className="mt-1 text-[13px] text-white/80">
                    <b className="text-[#5ee6a8]">
                      {stagedScorers.length} {stagedScorers.length === 1 ? 'pessoa vai' : 'pessoas vão'} pontuar (+{cat.pts})
                    </b>
                    {stagedScorers.length > 0 ? `: ${stagedScorers.join(', ')}` : '. Ninguém acertou.'}
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button variant="gold" disabled={busy} onClick={confirm}>
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      Confirmar e atualizar overlay
                    </Button>
                    <Button variant="ghost" disabled={busy} onClick={() => setStaged(null)}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Card className="p-4 !border-[#ff2e6e]/30 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[13px] font-black uppercase tracking-wider text-[#ff9bb8]">Zona de perigo</div>
          <div className="text-[12px] text-white/55">Apaga todos os vencedores marcados. Os participantes continuam.</div>
        </div>
        <ConfirmButton
          label="Zerar todas as apurações"
          confirmLabel="Clique de novo para zerar tudo"
          disabled={resetting || decidedCount === 0}
          onConfirm={resetAll}
          icon={resetting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
        />
      </Card>
    </div>
  );
}
