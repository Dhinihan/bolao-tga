'use client';

import { Crown, ExternalLink, Loader2, MonitorPlay, Shield, Trophy } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { RunnerAvatar } from '@/components/RunnerAvatar';
import { computeRaceSnapshot, TOTAL_CATEGORIES } from '@/lib/tga2026';
import { useBolaoState } from '@/lib/useBolaoState';

export default function HomePage() {
  const { state, error } = useBolaoState(5000);

  const snapshot = useMemo(
    () => (state ? computeRaceSnapshot(state.participants, state.winners, state.lastEvent) : null),
    [state],
  );
  const standings = useMemo(
    () =>
      snapshot
        ? [...snapshot.runners].sort(
            (a, b) =>
              a.rank - b.rank || a.participant.name.localeCompare(b.participant.name, 'pt-BR'),
          )
        : [],
    [snapshot],
  );

  return (
    <main className="bg-tga-app min-h-screen text-[#f3efff]">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:py-16">
        <section className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ffb52e]/40 bg-[#ffb52e]/10 px-3 py-1 text-[11px] font-black uppercase tracking-[0.22em] text-[#fde68a]">
            <Trophy className="w-3.5 h-3.5" /> The Game Awards 2026
          </div>
          <h1 className="mt-4 text-4xl sm:text-6xl font-black leading-[1.02] tracking-tight text-white">
            Bolão <span className="text-[#ffb52e]">TGA 2026</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-[15px] sm:text-[17px] font-semibold text-white/70">
            A corrida dos cavalinhos ao vivo na live. Cada prêmio anunciado faz quem acertou galopar rumo à linha de
            chegada. 🐎
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/overlay?preview=1"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ffcd5c] to-[#ffb52e] px-5 py-3 text-[15px] font-black text-[#1a0d33] shadow-[0_10px_28px_rgba(255,181,46,0.35)] hover:brightness-105"
            >
              <MonitorPlay className="w-5 h-5" /> Abrir Overlay (OBS)
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#8b3dff] to-[#d64bff] px-5 py-3 text-[15px] font-black text-white shadow-[0_10px_28px_rgba(214,75,255,0.35)] hover:brightness-110"
            >
              <Shield className="w-5 h-5" /> Painel Admin
            </Link>
          </div>
          <p className="mt-3 text-[12px] text-white/45">
            No OBS use{' '}
            <Link href="/overlay" className="inline-flex items-center gap-1 font-bold text-[#c9a8ff] underline-offset-2 hover:underline">
              /overlay <ExternalLink className="w-3 h-3" />
            </Link>{' '}
            como Fonte de Navegador 1920×1080 (fundo transparente).
          </p>
        </section>

        <section className="mt-12 rounded-2xl border border-[#c9a8ff]/15 bg-[#1a0d33]/65 p-4 sm:p-6 backdrop-blur-sm shadow-[0_14px_40px_rgba(0,0,0,0.35)]">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-[11px] font-black uppercase tracking-[0.2em] text-[#c9a8ff]">Classificação ao vivo</div>
              <h2 className="text-xl font-black text-white">
                {snapshot?.isFinished ? 'Resultado final' : 'Quem está na frente'}
              </h2>
            </div>
            {snapshot && (
              <div className="font-mono-num text-[13px] font-bold text-white/60">
                {snapshot.decidedCount}/{TOTAL_CATEGORIES} prêmios apurados
              </div>
            )}
          </div>

          <div className="mt-4">
            {!state ? (
              <div className="flex items-center justify-center py-10 text-white/50">
                {error ? `Não foi possível carregar (${error}).` : <Loader2 className="w-6 h-6 animate-spin" />}
              </div>
            ) : standings.length === 0 ? (
              <div className="py-10 text-center text-white/50">Nenhum participante ainda. A largada é em breve!</div>
            ) : (
              <ol className="divide-y divide-white/6">
                {standings.map((r) => {
                  const top = r.rank === 1 && r.pts > 0;
                  return (
                    <li key={r.participant.id} className="flex items-center gap-3 py-2.5">
                      <span
                        className={`w-7 text-center font-mono-num text-[15px] font-black ${
                          top ? 'text-[#ffb52e]' : 'text-white/45'
                        }`}
                      >
                        {r.rank}º
                      </span>
                      <div className="rounded-full p-[2px]" style={{ backgroundColor: r.participant.color }}>
                        <RunnerAvatar
                          name={r.participant.name}
                          avatarUrl={r.participant.avatarUrl}
                          color={r.participant.color}
                          showPhoto={state.settings.showAvatars}
                          sizeClass="w-9 h-9"
                          className="text-[14px]"
                        />
                      </div>
                      <span className="min-w-0 flex-1 truncate text-[15px] font-bold text-white">
                        {r.participant.name}
                        {top && <Crown className="ml-1.5 inline w-4 h-4 -mt-1 text-[#ffb52e] fill-[#ffb52e]" />}
                        {r.isChampion && (
                          <span className="ml-2 rounded-full bg-[#ffb52e] px-2 py-0.5 align-middle text-[10px] font-black uppercase text-[#1a0d33]">
                            Campeão
                          </span>
                        )}
                      </span>
                      <span className="hidden sm:inline font-mono-num text-[12px] text-white/45">{r.hits} acertos</span>
                      <span
                        className="min-w-[3.5rem] rounded-full px-2.5 py-0.5 text-center font-mono-num text-[14px] font-black text-[#120822]"
                        style={{ backgroundColor: top ? '#ffb52e' : r.participant.color }}
                      >
                        {r.pts} pts
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
