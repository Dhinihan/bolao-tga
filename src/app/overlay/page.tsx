'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { HorsesRaceOverlay } from '@/components/HorsesRaceOverlay';
import { useBolaoState, useOverlayEvents } from '@/lib/useBolaoState';

function OverlayContent() {
  const searchParams = useSearchParams();
  const preview = searchParams.get('preview') === '1';
  const { state } = useBolaoState(2000);
  const { showEventBurst, showAwardBanner } = useOverlayEvents(state);

  // Garante fundo transparente no OBS mesmo que algum estilo global mude.
  useEffect(() => {
    if (preview) return;
    const prevHtml = document.documentElement.style.background;
    const prevBody = document.body.style.background;
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    return () => {
      document.documentElement.style.background = prevHtml;
      document.body.style.background = prevBody;
    };
  }, [preview]);

  return (
    <main
      className={`relative w-screen h-screen overflow-hidden ${preview ? '' : 'bg-transparent'}`}
      style={
        preview
          ? {
              background:
                'radial-gradient(1200px 600px at 70% 10%, rgba(214,75,255,0.28), transparent 60%), radial-gradient(900px 700px at 10% 40%, rgba(110,60,220,0.32), transparent 60%), linear-gradient(160deg, #1d0c3a 0%, #110824 60%, #07040f 100%)',
            }
          : undefined
      }
    >
      {preview && (
        <div className="absolute inset-x-0 top-[18%] text-center pointer-events-none select-none">
          <div className="text-[min(7vw,96px)] font-black uppercase tracking-tight text-white/10">
            The Game Awards
          </div>
          <div className="text-[min(2vw,22px)] font-bold uppercase tracking-[0.4em] text-white/15">
            pré-visualização do palco
          </div>
        </div>
      )}
      {state && (
        <div className="absolute inset-0">
          <HorsesRaceOverlay
            state={state}
            showEventBurst={showEventBurst}
            showAwardBanner={showAwardBanner}
            interactive={preview}
          />
        </div>
      )}
    </main>
  );
}

export default function OverlayPage() {
  return (
    <Suspense fallback={null}>
      <OverlayContent />
    </Suspense>
  );
}
