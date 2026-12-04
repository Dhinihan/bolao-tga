'use client';

import { ExternalLink, MonitorPlay } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { OverlaySettings } from '@/lib/types';
import type { AdminTabProps } from './types';
import { Card, CopyButton, Toggle, absoluteUrl } from './ui';

export function OverlaySettingsTab({ state, api, applyState, notify }: AdminTabProps) {
  const { settings } = state;
  const [opacity, setOpacity] = useState(Math.round(settings.bgOpacity * 100));
  const [saving, setSaving] = useState(false);
  const draggingUntil = useRef(0);
  const debounce = useRef<number | null>(null);
  const [origin, setOrigin] = useState('');

  useEffect(() => setOrigin(absoluteUrl('')), []);

  // Acompanha o servidor quando o slider não está sendo mexido.
  useEffect(() => {
    if (Date.now() > draggingUntil.current) setOpacity(Math.round(settings.bgOpacity * 100));
  }, [settings.bgOpacity]);

  useEffect(
    () => () => {
      if (debounce.current) window.clearTimeout(debounce.current);
    },
    [],
  );

  const save = async (patch: Partial<OverlaySettings>, okMsg?: string) => {
    setSaving(true);
    try {
      const { state: next } = await api.updateSettings(patch);
      applyState(next);
      if (okMsg) notify(okMsg);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Falha ao salvar', 'error');
    } finally {
      setSaving(false);
    }
  };

  const onOpacity = (value: number) => {
    setOpacity(value);
    draggingUntil.current = Date.now() + 2500;
    if (debounce.current) window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(() => void save({ bgOpacity: value / 100 }), 350);
  };

  const overlayUrl = `${origin}/overlay`;
  const previewUrl = `${origin}/overlay?preview=1`;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-4">
        <h3 className="text-[15px] font-black text-white">Aparência do overlay</h3>
        <p className="text-[12px] text-white/55">Tudo é salvo na hora e chega ao OBS em até 2 s.</p>

        <div className="mt-4">
          <div className="flex items-center justify-between text-[14px] font-bold text-white">
            <span>Opacidade do fundo da pista</span>
            <span className="font-mono-num text-[#ffb52e]">{opacity}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={95}
            step={1}
            value={opacity}
            onChange={(e) => onOpacity(Number(e.target.value))}
            className="mt-2 w-full accent-[#d64bff]"
          />
          <div className="flex justify-between text-[11px] text-white/40">
            <span>0% (transparente)</span>
            <span>95%</span>
          </div>
        </div>

        <div className="mt-3 divide-y divide-white/8">
          <Toggle
            label="Fotos dos participantes"
            hint="Desligado, o jóquei mostra as iniciais."
            checked={settings.showAvatars}
            disabled={saving}
            onChange={(v) => save({ showAvatars: v }, v ? 'Fotos ligadas' : 'Fotos desligadas')}
          />
          <Toggle
            label="Banner do prêmio"
            hint="Cartão com a categoria e quem pontuou, por 9 s a cada apuração."
            checked={settings.showBanner}
            disabled={saving}
            onChange={(v) => save({ showBanner: v }, v ? 'Banner ligado' : 'Banner desligado')}
          />
          <Toggle
            label="Overlay visível na live"
            hint="Desligado, o overlay some com fade sem precisar mexer no OBS."
            checked={settings.visible}
            disabled={saving}
            onChange={(v) => save({ visible: v }, v ? 'Overlay visível' : 'Overlay escondido')}
          />
        </div>
      </Card>

      <div className="space-y-4">
        <Card className="p-4 space-y-3">
          <h3 className="text-[15px] font-black text-white">Links</h3>
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wider text-white/50">OBS (transparente)</div>
            <div className="mt-1 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-md bg-black/35 px-2.5 py-1.5 text-[12px] text-[#e9dcff]">
                {overlayUrl}
              </code>
              <CopyButton text={overlayUrl} label="Copiar" size="sm" />
            </div>
          </div>
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wider text-white/50">
              Pré-visualização no navegador
            </div>
            <div className="mt-1 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-md bg-black/35 px-2.5 py-1.5 text-[12px] text-[#e9dcff]">
                {previewUrl}
              </code>
              <CopyButton text={previewUrl} label="Copiar" size="sm" />
              <a
                href="/overlay?preview=1"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/6 px-2.5 py-1 text-[12px] font-bold text-[#e9dcff] hover:bg-white/12"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Abrir
              </a>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2">
            <MonitorPlay className="w-4 h-4 text-[#ffb52e]" />
            <h3 className="text-[15px] font-black text-white">Configurar no OBS</h3>
          </div>
          <ol className="mt-3 space-y-2 text-[13px] text-white/80">
            {[
              <>Em <b>Fontes</b>, clique em <b>+</b> e escolha <b>Navegador</b> (Browser Source).</>,
              <>Cole a URL do OBS acima no campo <b>URL</b>.</>,
              <>Defina <b>Largura 1920</b> e <b>Altura 1080</b> e aperte <b>Ctrl + F</b> (Transformar → Ajustar à tela) no OBS.</>,
              <>Deixe o <b>CSS personalizado vazio</b>. O fundo já é transparente.</>,
            ].map((step, i) => (
              <li key={i} className="flex gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#d64bff] text-[11px] font-black text-white">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}
