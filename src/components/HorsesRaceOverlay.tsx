'use client';

import { Crown, Flag, Sparkles, Trophy } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { computeRaceSnapshot, TOTAL_CATEGORIES } from '@/lib/tga2026';
import type { BolaoStateResponse } from '@/lib/types';
import { RunnerAvatar } from './RunnerAvatar';

const CANVAS_W = 1920;
const CANVAS_H = 1080;
const LANE_TOPS = [18, 108, 198];

interface HorsesRaceOverlayProps {
  state: BolaoStateResponse;
  showEventBurst: boolean;
  showAwardBanner: boolean;
  /** Modo de pré-visualização (admin ou ?preview=1): mostra dicas que não vão para a live. */
  interactive?: boolean;
}

function HorseSvg({ color, turbo }: { color: string; turbo: boolean }) {
  return (
    <svg
      viewBox="0 0 74 52"
      className="w-[96px] h-[68px] drop-shadow-[0_5px_8px_rgba(0,0,0,0.75)] overflow-visible"
    >
      {/* Poeirinha nas patas quando em turbo */}
      {turbo && (
        <g className="animate-dust">
          <circle cx="8" cy="43" r="5" fill="#fde68a" opacity="0.85" />
          <circle cx="2" cy="39" r="3.5" fill="#ffffff" opacity="0.7" />
        </g>
      )}

      {/* Rabo */}
      <path d="M15 22 Q5 20 3 29 Q9 27 14 27 Z" fill="#1e1136" stroke={color} strokeWidth="1.5" />

      {/* Perna traseira */}
      <g className={turbo ? 'animate-leg-back-turbo' : 'animate-leg-back'}>
        <path
          d="M20 31 L14 45 L19 46 L25 33 Z"
          fill={color}
          stroke="#140926"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <rect x="13" y="44" width="6" height="3.5" rx="1.5" fill="#140926" />
      </g>

      {/* Perna dianteira */}
      <g className={turbo ? 'animate-leg-front-turbo' : 'animate-leg-front'}>
        <path
          d="M44 30 L52 44 L47 46 L39 33 Z"
          fill={color}
          stroke="#140926"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <rect x="47" y="43.5" width="6" height="3.5" rx="1.5" fill="#140926" />
      </g>

      {/* Corpo do cavalinho */}
      <path
        d="M15 24 C15 17, 25 16, 39 17 L48 16 C53 16, 55 21, 52 27 C49 32, 42 33, 31 33 C20 33, 15 30, 15 24 Z"
        fill={color}
        stroke="#140926"
        strokeWidth="1.8"
      />

      {/* Manta / Sela dourada */}
      <path d="M25 17.5 L39 17.5 L38 27 L24 27 Z" fill="#ffb52e" stroke="#140926" strokeWidth="1.4" />
      <path d="M27 20 L36 20" stroke="#fff7ed" strokeWidth="1.4" opacity="0.8" />

      {/* Pescoço e cabeça */}
      <path
        d="M45 20 L54 7 C56 5, 60 5, 63 8 L69 13 C71 15, 70 19, 67 20 L60 19 L54 27 Z"
        fill={color}
        stroke="#140926"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Orelha */}
      <path
        d="M55 7 L58 1 L61 6 Z"
        fill={color}
        stroke="#140926"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Crina */}
      <path d="M45 18 Q48 10 54 7" fill="none" stroke="#140926" strokeWidth="3.5" strokeLinecap="round" />

      {/* Olho brilhante */}
      <circle cx="61.5" cy="11.5" r="2.1" fill="#140926" />
      <circle cx="62.2" cy="10.9" r="0.7" fill="#ffffff" />

      {/* Rédea dourada */}
      <path d="M66 17 L50 22" fill="none" stroke="#ffcd5c" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/** Escala o canvas lógico 1920×1080 para caber no container (letterbox centralizado). */
function useCanvasFit() {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, left: 0, top: 0 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      if (!width || !height) return;
      const scale = Math.min(width / CANVAS_W, height / CANVAS_H);
      setFit({
        scale,
        left: Math.round((width - CANVAS_W * scale) / 2),
        top: Math.round((height - CANVAS_H * scale) / 2),
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return { ref, fit };
}

export function HorsesRaceOverlay({
  state,
  showEventBurst,
  showAwardBanner,
  interactive = false,
}: HorsesRaceOverlayProps) {
  const { ref, fit } = useCanvasFit();
  const { participants, winners, lastEvent, settings } = state;
  const { bgOpacity, showAvatars, showBanner, visible } = settings;

  const snapshot = useMemo(
    () => computeRaceSnapshot(participants, winners, lastEvent),
    [participants, winners, lastEvent],
  );
  const { runners, champions, isFinished, decidedCount, maxScalePts } = snapshot;
  const hasRunners = participants.length > 0;

  const showChampionBanner = isFinished && champions.length > 0;
  const showEventBanner = !showChampionBanner && showBanner && showAwardBanner && lastEvent != null;

  return (
    <div ref={ref} className="relative w-full h-full overflow-hidden pointer-events-none select-none">
      <div
        className={`absolute origin-top-left transition-opacity duration-700 ease-out ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          width: CANVAS_W,
          height: CANVAS_H,
          left: fit.left,
          top: fit.top,
          transform: Math.abs(fit.scale - 1) < 0.001 ? undefined : `scale(${fit.scale})`,
        }}
      >
        {!hasRunners ? (
          interactive && (
            <div className="absolute left-1/2 bottom-[96px] -translate-x-1/2 rounded-full border border-[#c9a8ff]/40 bg-[#140928]/85 px-6 py-2.5 text-[22px] font-bold text-[#c9a8ff] shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
              🐎 Aguardando participantes no /admin
            </div>
          )
        ) : (
          <>
            {/* Banner de CAMPEÃO quando cruza a linha, ou banner do narrador durante a cerimônia */}
            {showChampionBanner ? (
              <div
                key={`champ-${champions.map((c) => c.participant.id).join('-')}`}
                className="animate-banner-pop absolute left-8 bottom-[328px] max-w-[920px] rounded-2xl border-[3px] border-[#ffb52e] px-7 py-5 shadow-[0_18px_55px_rgba(255,181,46,0.4)] backdrop-blur-md"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(46,24,6,0.96) 0%, rgba(28,12,56,0.96) 65%, rgba(46,24,6,0.96) 100%)',
                }}
              >
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#ffcd5c] to-[#ff8c00] flex items-center justify-center shrink-0 shadow-[0_0_28px_rgba(255,181,46,0.85)]">
                    <Trophy className="w-9 h-9 text-[#1a0d33]" />
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-2 rounded-md bg-[#ffb52e] px-2.5 py-0.5 text-[13px] font-black uppercase tracking-[0.18em] text-[#1a0d33]">
                      <Flag className="w-3.5 h-3.5" />
                      CRUZOU A LINHA DE CHEGADA · FIM DO BOLÃO!
                    </div>
                    <div className="mt-1 text-[36px] font-black leading-tight text-white">
                      👑 {champions.map((c) => c.participant.name).join(' & ')}{' '}
                      <span className="text-[#ffb52e]">({champions[0].pts} pts)</span>
                    </div>
                    <div className="mt-0.5 text-[16px] font-bold text-[#fde68a]">
                      {champions.length > 1
                        ? 'Empate épico no topo!'
                        : 'Campeão oficial do Bolão TGA 2026!'}{' '}
                      · {champions[0].hits} acertos em {decidedCount} categorias
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              showEventBanner &&
              lastEvent && (
                <div
                  key={lastEvent.seq}
                  className="animate-banner-pop absolute left-8 bottom-[328px] max-w-[840px] rounded-2xl border-2 border-[#ffb52e]/75 px-6 py-4 shadow-[0_14px_40px_rgba(0,0,0,0.7)] backdrop-blur-md"
                  style={{
                    background: `linear-gradient(135deg, rgba(26,13,51,${Math.min(0.96, bgOpacity + 0.15)}), rgba(48,18,92,${Math.min(0.96, bgOpacity + 0.1)}))`,
                  }}
                >
                  <div className="flex items-center gap-3 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#ffb52e] px-2.5 py-0.5 text-[14px] font-black uppercase tracking-wider text-[#1a0d33]">
                      <Trophy className="w-4 h-4" />
                      {lastEvent.pts > 1 ? `GOTY · +${lastEvent.pts} PTS!` : `Prêmio #${decidedCount}`}
                    </span>
                    <span className="text-[18px] font-bold uppercase tracking-wider text-[#c9a8ff]">
                      {lastEvent.catName}
                    </span>
                  </div>
                  <div className="text-[32px] font-black leading-tight text-white">
                    ★ {lastEvent.winnerLabel}
                    {lastEvent.winnerSub && (
                      <span className="ml-2 text-[18px] font-bold text-white/60">
                        {lastEvent.winnerSub}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {lastEvent.scorers.length > 0 ? (
                      <>
                        <span className="text-[15px] font-bold uppercase tracking-wider text-[#5ee6a8] mr-1">
                          Galoparam (+{lastEvent.pts}):
                        </span>
                        {lastEvent.scorers.map((name) => (
                          <span
                            key={name}
                            className="rounded-full bg-[#5ee6a8]/20 border border-[#5ee6a8]/60 px-3 py-0.5 text-[15px] font-bold text-[#c6ffdf]"
                          >
                            {name}
                          </span>
                        ))}
                      </>
                    ) : (
                      <span className="text-[16px] font-semibold text-white/70">
                        Ninguém acertou essa. O pelotão ficou parado!
                      </span>
                    )}
                  </div>
                </div>
              )
            )}

            {/* Pista Hipódromo no Rodapé (312px — otimizada para leitura na Twitch/celular) */}
            <div
              className="absolute inset-x-0 bottom-0 h-[312px] border-t-[4px] border-[#ffb52e]/85 overflow-hidden"
              style={{
                background: `linear-gradient(180deg, rgba(24,14,48,${bgOpacity}) 0%, rgba(17,32,38,${Math.min(0.96, bgOpacity + 0.06)}) 25%, rgba(16,44,36,${Math.min(0.96, bgOpacity + 0.08)}) 100%)`,
                backdropFilter: bgOpacity > 0.05 ? 'blur(10px)' : 'none',
              }}
            >
              {/* Cercadinho superior estilo hipódromo */}
              <div
                className="absolute inset-x-0 top-0 h-[16px] opacity-85"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, rgba(255,255,255,0.85) 0 5px, transparent 5px 68px)',
                  borderBottom: '2px solid rgba(255,181,46,0.6)',
                }}
              />

              {/* Divisórias das 3 raias */}
              <div className="absolute left-[180px] right-[280px] top-[112px] border-t border-dashed border-white/22" />
              <div className="absolute left-[180px] right-[280px] top-[202px] border-t border-dashed border-white/22" />

              {/* Marcações de pontuação na pista */}
              {[0.25, 0.5, 0.75].map((frac) => (
                <div
                  key={frac}
                  className="absolute top-[18px] bottom-[8px] border-l border-dashed border-white/15 flex flex-col justify-end pb-1.5 pl-2"
                  style={{ left: `calc(200px + (100% - 480px) * ${frac})` }}
                >
                  <span className="font-mono-num text-[14px] font-bold text-white/45">
                    {Math.round(maxScalePts * frac)} pts
                  </span>
                </div>
              ))}

              {/* Selo lateral esquerdo (Largada) */}
              <div className="absolute left-0 top-[16px] bottom-0 w-[176px] bg-gradient-to-r from-[#140928]/95 to-[#140928]/65 border-r-2 border-[#c9a8ff]/35 flex flex-col items-center justify-center px-3 text-center">
                <span className="inline-flex items-center gap-1 rounded-md bg-[#ff2e6e] px-2.5 py-1 text-[12px] font-black uppercase tracking-widest text-white">
                  {isFinished ? 'ENCERRADO' : 'AO VIVO'}
                </span>
                <div className="mt-2.5 text-[20px] font-black uppercase tracking-tight text-white leading-tight">
                  Bolão
                  <span className="block text-[#ffb52e]">TGA 2026</span>
                </div>
                <div className="mt-3 font-mono-num text-[26px] font-black text-[#c9a8ff] leading-none">
                  {decidedCount}/{TOTAL_CATEGORIES}
                </div>
                <div className="mt-1 text-[12px] font-bold uppercase tracking-widest text-white/60">
                  prêmios
                </div>
              </div>

              {/* Linha de chegada quadriculada + Winner's Circle */}
              <div
                className={`absolute right-0 top-[16px] bottom-0 w-[280px] flex items-center justify-end pr-6 transition-all duration-700 ${
                  isFinished
                    ? 'bg-gradient-to-l from-[#ffb52e]/30 via-[#ffb52e]/14 to-transparent'
                    : 'bg-gradient-to-l from-[#1a0d33]/92 via-[#1a0d33]/45 to-transparent'
                }`}
              >
                <div
                  className="absolute left-0 top-0 bottom-0 w-[24px] opacity-95 shadow-[0_0_22px_rgba(255,181,46,0.5)]"
                  style={{
                    backgroundImage: 'repeating-conic-gradient(#ffffff 0% 25%, #120822 0% 50%)',
                    backgroundSize: '18px 18px',
                  }}
                />
                <div
                  className={`flex flex-col items-center transition-opacity duration-500 ${
                    isFinished ? 'opacity-25' : 'opacity-95'
                  }`}
                >
                  <Trophy
                    className={`w-12 h-12 text-[#ffb52e] ${
                      isFinished
                        ? 'scale-115 drop-shadow-[0_0_24px_rgba(255,181,46,1)]'
                        : 'drop-shadow-[0_0_16px_rgba(255,181,46,0.7)]'
                    }`}
                  />
                  <span className="mt-1.5 font-mono-num text-[20px] font-black text-[#ffcd5c]">
                    {maxScalePts} pts
                  </span>
                  <span className="inline-flex items-center gap-1 text-[12px] font-extrabold uppercase tracking-wider text-white/80">
                    <Flag className="w-3.5 h-3.5" /> {isFinished ? 'CAMPEÃO' : 'CHEGADA'}
                  </span>
                </div>
              </div>

              {/* Cavalinhos (iniciam limpos após a barra esquerda e atravessam a faixa quadriculada >100%) */}
              <div className="absolute left-[196px] right-[280px] top-[16px] bottom-0 overflow-visible">
                {(() => {
                  // Conta quantos corredores compartilham a mesma raia e mesma pontuação para descolar empates
                  const bucketSeen = new Map<string, number>();
                  const bucketTotal = new Map<string, number>();
                  const computed = runners.map((runner, idx) => {
                    const stableIdx = Number.isFinite(runner.participant.sortOrder)
                      ? Math.abs(Math.trunc(runner.participant.sortOrder))
                      : idx;
                    const champIdx = runner.isChampion
                      ? champions.findIndex((c) => c.participant.id === runner.participant.id)
                      : -1;
                    const lane =
                      runner.isChampion && champIdx >= 0
                        ? champions.length === 1
                          ? 1
                          : champIdx % 3
                        : stableIdx % 3;
                    const key = `${lane}:${runner.pts}:${runner.isChampion ? 1 : 0}`;
                    const posInBucket = bucketSeen.get(key) ?? 0;
                    bucketSeen.set(key, posInBucket + 1);
                    bucketTotal.set(key, posInBucket + 1);
                    return { runner, lane, champIdx, key, posInBucket };
                  });

                  return computed.map(({ runner, lane, champIdx, key, posInBucket }) => {
                    const { participant } = runner;
                    const totalInBucket = bucketTotal.get(key) ?? 1;
                    const isTurbo = (showEventBurst && runner.justScoredPts > 0) || runner.isChampion;
                    const isLeader = runner.rank === 1 && decidedCount > 0 && runner.pts > 0;
                    // Quando dois empatam na mesma raia, desloca um pouco em X e Y para ambos os rostos/nomes aparecerem
                    const tieNudgeX = runner.isChampion
                      ? Math.floor(Math.max(0, champIdx) / 3) * 20
                      : posInBucket * 48;
                    const tieNudgeY =
                      totalInBucket > 1 && !runner.isChampion
                        ? (posInBucket % 2 === 0 ? -12 : 14)
                        : 0;

                    return (
                      <div
                        key={participant.id}
                        className="absolute transition-all duration-[1150ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{
                          left: runner.isChampion
                            ? `calc(100% + 14px + ${tieNudgeX}px)`
                            : `calc(${runner.progressPct * 0.82}% + ${tieNudgeX}px)`,
                          top: `${LANE_TOPS[lane] + tieNudgeY}px`,
                          zIndex: runner.isChampion
                            ? 50
                            : isTurbo
                              ? 40
                              : isLeader
                                ? 30
                                : 10 + lane + posInBucket,
                        }}
                      >
                      {runner.isChampion ? (
                        <div className="absolute -top-9 left-[48px] -translate-x-1/2 z-50 whitespace-nowrap rounded-full bg-gradient-to-r from-[#ffb52e] to-[#fde047] px-3.5 py-0.5 text-[14px] font-black uppercase tracking-wider text-[#140928] shadow-[0_0_24px_rgba(255,181,46,0.95)] animate-bounce">
                          🏆 CAMPEÃO!
                        </div>
                      ) : (
                        isTurbo && (
                          <div
                            key={`${lastEvent?.seq}-${participant.id}`}
                            className="animate-float-pts absolute -top-9 left-[48px] z-50 whitespace-nowrap rounded-full bg-[#5ee6a8] px-3 py-0.5 font-mono-num text-[18px] font-black text-[#120822] shadow-[0_0_18px_rgba(94,230,168,0.95)]"
                          >
                            +{runner.justScoredPts} {runner.justScoredPts >= 3 ? '🔥' : ''}
                          </div>
                        )
                      )}

                      <div className="relative flex items-center">
                        <div className={`relative ${isTurbo ? 'animate-gallop-turbo' : 'animate-gallop'}`}>
                          {isLeader && (
                            <Crown className="absolute -top-7 left-[32px] w-6 h-6 text-[#ffb52e] fill-[#ffb52e] drop-shadow-[0_0_10px_rgba(255,181,46,0.95)]" />
                          )}

                          {/* Avatar grande montado como jóquei em cima da sela */}
                          <div
                            className={`absolute -top-3 left-[24px] z-10 rounded-full p-[2.5px] shadow-lg ${
                              isTurbo ? 'animate-pulse-ring' : ''
                            }`}
                            style={{
                              backgroundColor: runner.isChampion ? '#ffb52e' : participant.color,
                            }}
                          >
                            <RunnerAvatar
                              name={participant.name}
                              avatarUrl={participant.avatarUrl}
                              color={participant.color}
                              showPhoto={showAvatars}
                              sizeClass="w-10 h-10"
                              className="text-[16px]"
                            />
                          </div>

                          <HorseSvg color={participant.color} turbo={isTurbo} />
                        </div>

                        {/* Etiqueta grande e super legível de nick + pontos */}
                        <div
                          className="-ml-2 -mt-6 flex items-center gap-2 rounded-full border-2 px-3.5 py-1 shadow-[0_5px_16px_rgba(0,0,0,0.85)] whitespace-nowrap"
                          style={{
                            backgroundColor:
                              runner.isChampion || isLeader
                                ? 'rgba(38, 22, 6, 0.96)'
                                : 'rgba(16, 8, 34, 0.94)',
                            borderColor: runner.isChampion
                              ? '#ffb52e'
                              : isTurbo
                                ? '#5ee6a8'
                                : isLeader
                                  ? '#ffb52e'
                                  : participant.color,
                          }}
                        >
                          {isTurbo && <Sparkles className="w-4 h-4 text-[#ffb52e]" />}
                          <span
                            className={`text-[18px] font-extrabold text-white truncate leading-none ${
                              runner.isChampion ? 'max-w-[125px]' : 'max-w-[175px]'
                            }`}
                          >
                            {participant.name}
                          </span>
                          <span
                            className="font-mono-num text-[17px] font-black px-2 py-0.5 rounded-full text-[#120822] leading-none"
                            style={{
                              backgroundColor:
                                runner.isChampion || isLeader ? '#ffb52e' : participant.color,
                            }}
                          >
                            {runner.pts}
                          </span>
                        </div>
                      </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </>
        )}
      </div>

      {interactive && !visible && (
        <div className="absolute top-2 right-2 rounded-full bg-[#ff2e6e]/90 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white">
          Overlay escondido na live
        </div>
      )}
    </div>
  );
}
