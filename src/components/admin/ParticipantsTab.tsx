'use client';

import {
  AlertTriangle,
  ChevronDown,
  Download,
  ImageOff,
  Loader2,
  Save,
  Trash2,
  Twitch,
  Upload,
  Users,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { RunnerAvatar } from '@/components/RunnerAvatar';
import { resizeImageToDataUrl } from '@/lib/imageResize';
import { computeRaceSnapshot } from '@/lib/tga2026';
import { type ParticipantRecord, RUNNER_COLORS } from '@/lib/types';
import {
  AdminApiError,
  type ImportConflictData,
  type ImportOverwriteMode,
} from './api';
import type { AdminTabProps } from './types';
import { Button, Card, ConfirmButton, CopyButton } from './ui';

function errMsg(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

function buildExportSnippet(): string {
  return `(()=>{const list=Object.values(S.ballots||{});const txt=list.map(b=>encodeBallot(b.name,b.picks)).join('\\n');console.log(txt||'Nenhum palpite encontrado');if(txt)copy(txt);return list.length+' tokens copiados';})()`;
}

export function ParticipantsTab({ state, api, applyState, notify }: AdminTabProps) {
  const [text, setText] = useState('');
  const [fetchAvatars, setFetchAvatars] = useState(true);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    imported: string[];
    skipped: string[];
    errors: string[];
  } | null>(null);
  const [pendingConflict, setPendingConflict] = useState<ImportConflictData | null>(null);
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);
  const [showExport, setShowExport] = useState(false);

  const snapshot = useMemo(
    () => computeRaceSnapshot(state.participants, state.winners, state.lastEvent),
    [state.participants, state.winners, state.lastEvent],
  );
  const ptsById = useMemo(
    () => new Map(snapshot.runners.map((r) => [r.participant.id, r.pts])),
    [snapshot],
  );
  const participants = useMemo(
    () => [...state.participants].sort((a, b) => a.sortOrder - b.sortOrder),
    [state.participants],
  );
  const missingAvatar = participants.filter((p) => !p.avatarUrl && p.twitchUsername.trim());

  const runImport = async (overwriteMode: ImportOverwriteMode = 'reject') => {
    if (!text.trim()) return;
    setImporting(true);
    setImportResult(null);
    setPendingConflict(null);
    try {
      const res = await api.importTokens(text, fetchAvatars, overwriteMode);
      applyState(res.state);
      const importedNames = res.imported.map((p) => p.name);
      const skippedNames = res.skipped ?? [];
      setImportResult({ imported: importedNames, skipped: skippedNames, errors: res.errors });
      if ((importedNames.length > 0 || skippedNames.length > 0) && res.errors.length === 0) {
        setText('');
      }
      if (importedNames.length > 0) {
        notify(`${importedNames.length} participante(s) importado(s)`);
      }
    } catch (err) {
      if (
        err instanceof AdminApiError &&
        err.status === 409 &&
        err.data &&
        typeof err.data === 'object' &&
        'conflicts' in err.data
      ) {
        setPendingConflict(err.data as ImportConflictData);
      } else {
        setImportResult({
          imported: [],
          skipped: [],
          errors: [errMsg(err, 'Falha ao importar')],
        });
      }
    } finally {
      setImporting(false);
    }
  };

  const fetchAllAvatars = async () => {
    let ok = 0;
    let fail = 0;
    for (const [i, p] of missingAvatar.entries()) {
      setBulkProgress(`${i + 1}/${missingAvatar.length}: ${p.name}`);
      try {
        const { url } = await api.twitchAvatar(p.twitchUsername.trim());
        const { state: next } = await api.updateParticipant(p.id, { avatarUrl: url });
        applyState(next);
        ok += 1;
      } catch {
        fail += 1;
      }
    }
    setBulkProgress(null);
    notify(`Fotos da Twitch: ${ok} encontradas${fail ? `, ${fail} sem foto` : ''}`, fail && !ok ? 'error' : 'ok');
  };

  return (
    <div className="space-y-4">
      {/* Importador em lote */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Download className="w-4 h-4 text-[#ffb52e]" />
          <h3 className="text-[15px] font-black text-white">Importar tokens TGA26</h3>
        </div>
        <p className="text-[12px] text-white/55">
          Cole um ou vários códigos <code className="text-[#c9a8ff]">TGA26:...</code>. Pode colar a mensagem inteira do
          Discord ou WhatsApp: os códigos são encontrados no meio do texto. Se algum nome já existir, o painel avisa
          antes de sobrescrever.
        </p>
        <textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (pendingConflict) setPendingConflict(null);
          }}
          rows={5}
          placeholder="TGA26:eyJuIjoi..."
          className="w-full rounded-lg border border-white/12 bg-black/30 p-3 font-mono-num text-[12px] text-white outline-none focus:border-[#d64bff] placeholder:text-white/30"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-[13px] font-semibold text-white/80 cursor-pointer">
            <input
              type="checkbox"
              checked={fetchAvatars}
              onChange={(e) => setFetchAvatars(e.target.checked)}
              className="h-4 w-4 accent-[#d64bff]"
            />
            Buscar foto da Twitch automaticamente
          </label>
          <Button variant="primary" disabled={importing || !text.trim()} onClick={() => runImport('reject')}>
            {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            Importar tokens
          </Button>
        </div>

        {pendingConflict && (
          <div className="rounded-xl border border-[#ffb52e]/60 bg-[#ffb52e]/10 p-3.5 space-y-2.5 text-[13px]">
            <div className="flex items-start gap-2 text-[#fde68a]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#ffb52e]" />
              <div className="space-y-1">
                <div className="font-extrabold text-white">
                  Atenção: existem palpites que serão sobrescritos
                </div>
                {pendingConflict.conflicts.length > 0 && (
                  <p className="text-white/85">
                    <b>Já cadastrados ({pendingConflict.conflicts.length}):</b>{' '}
                    {pendingConflict.conflicts.join(', ')}
                  </p>
                )}
                {pendingConflict.duplicatesInBatch.length > 0 && (
                  <p className="text-white/85">
                    <b>Repetidos no texto colado:</b> {pendingConflict.duplicatesInBatch.join(', ')}{' '}
                    (se confirmar, vale o último token do texto).
                  </p>
                )}
                {pendingConflict.newNames.length > 0 && (
                  <p className="text-[#c6ffdf]">
                    <b>Novos ({pendingConflict.newNames.length}):</b>{' '}
                    {pendingConflict.newNames.join(', ')}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {pendingConflict.newNames.length > 0 && (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={importing}
                  onClick={() => runImport('skip-existing')}
                >
                  Importar só os novos ({pendingConflict.newNames.length})
                </Button>
              )}
              <Button
                size="sm"
                variant="gold"
                disabled={importing}
                onClick={() => runImport('overwrite')}
              >
                Confirmar e sobrescrever
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={importing}
                onClick={() => setPendingConflict(null)}
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}

        {importResult && (
          <div className="space-y-1.5 text-[13px]">
            {importResult.imported.length > 0 && (
              <div className="rounded-lg border border-[#5ee6a8]/40 bg-[#5ee6a8]/10 px-3 py-2 text-[#c6ffdf]">
                <b>Importados ({importResult.imported.length}):</b> {importResult.imported.join(', ')}
              </div>
            )}
            {importResult.skipped.length > 0 && (
              <div className="rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-white/75">
                <b>Mantidos sem alterar ({importResult.skipped.length}):</b> {importResult.skipped.join(', ')}
              </div>
            )}
            {importResult.errors.length > 0 && (
              <div className="rounded-lg border border-[#ff2e6e]/40 bg-[#ff2e6e]/10 px-3 py-2 text-[#ffb3c8]">
                <b>Erros ({importResult.errors.length}):</b>
                <ul className="mt-1 list-disc pl-5">
                  {importResult.errors.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
            )}
            {importResult.imported.length === 0 &&
              importResult.skipped.length === 0 &&
              importResult.errors.length === 0 && (
                <div className="text-white/55">Nenhum token encontrado no texto.</div>
              )}
          </div>
        )}
      </Card>

      {/* Barra de ações */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[14px] font-bold text-white/80">
          <Users className="w-4 h-4 text-[#c9a8ff]" />
          {participants.length} {participants.length === 1 ? 'participante' : 'participantes'}
        </div>
        <Button
          variant="ghost"
          disabled={bulkProgress != null || missingAvatar.length === 0}
          onClick={fetchAllAvatars}
        >
          {bulkProgress ? <Loader2 className="w-4 h-4 animate-spin" /> : <Twitch className="w-4 h-4" />}
          {bulkProgress ?? `Puxar todas fotos da Twitch (${missingAvatar.length} sem foto)`}
        </Button>
      </div>

      {participants.length === 0 ? (
        <Card className="p-8 text-center text-white/55">
          Nenhum participante ainda. Cole os tokens acima para colocar os cavalinhos na pista.
        </Card>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {participants.map((p) => (
            <ParticipantCard
              key={p.id}
              participant={p}
              pts={ptsById.get(p.id) ?? 0}
              api={api}
              applyState={applyState}
              notify={notify}
            />
          ))}
        </div>
      )}

      {/* Ajuda para exportar do artifact do Claude */}
      <Card className="p-0 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowExport((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3 text-left"
        >
          <span className="text-[14px] font-bold text-white">Exportar do Claude Artifact</span>
          <ChevronDown className={`w-4 h-4 text-white/60 transition ${showExport ? 'rotate-180' : ''}`} />
        </button>
        {showExport && (
          <div className="space-y-3 border-t border-white/10 px-4 py-3 text-[13px] text-white/70">
            <p>
              Use só se alguém salvou o palpite direto no artifact do Claude sem gerar o código{' '}
              <code className="text-[#c9a8ff]">TGA26:</code>.
            </p>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Abra o artifact do bolão no navegador e abra o DevTools (F12) na aba Console.</li>
              <li>No seletor de contexto do Console, escolha o iframe do artifact.</li>
              <li>Cole o snippet abaixo e aperte Enter. Os tokens vão para a área de transferência.</li>
              <li>Cole os tokens no importador acima.</li>
            </ol>
            <pre className="max-h-28 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-black/40 p-2.5 font-mono-num text-[11px] text-[#e9dcff]">
              {buildExportSnippet()}
            </pre>
            <CopyButton text={buildExportSnippet()} label="Copiar snippet" size="sm" />
            <p className="text-[12px] text-white/45">
              O snippet procura palpites com nome e escolhas no armazenamento do artifact. Se ele não encontrar nada,
              peça para a pessoa gerar o código TGA26 no artifact.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}

function ParticipantCard({
  participant,
  pts,
  api,
  applyState,
  notify,
}: {
  participant: ParticipantRecord;
  pts: number;
} & Pick<AdminTabProps, 'api' | 'applyState' | 'notify'>) {
  const [name, setName] = useState(participant.name);
  const [twitch, setTwitch] = useState(participant.twitchUsername);
  const [busy, setBusy] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Mantém o rascunho alinhado ao servidor enquanto não há edição pendente.
  const [syncedName, setSyncedName] = useState(participant.name);
  const [syncedTwitch, setSyncedTwitch] = useState(participant.twitchUsername);
  if (participant.name !== syncedName) {
    setSyncedName(participant.name);
    if (name === syncedName) setName(participant.name);
  }
  if (participant.twitchUsername !== syncedTwitch) {
    setSyncedTwitch(participant.twitchUsername);
    if (twitch === syncedTwitch) setTwitch(participant.twitchUsername);
  }

  const dirty = name.trim() !== participant.name || twitch.trim() !== participant.twitchUsername;

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };

  const saveText = () =>
    run('save', async () => {
      if (!name.trim()) {
        notify('O nome não pode ficar vazio', 'error');
        setName(participant.name);
        return;
      }
      try {
        const { state } = await api.updateParticipant(participant.id, {
          name: name.trim(),
          twitchUsername: twitch.trim(),
        });
        applyState(state);
        notify(`${name.trim()} atualizado`);
      } catch (err) {
        notify(errMsg(err, 'Falha ao salvar'), 'error');
      }
    });

  const fetchTwitch = () =>
    run('twitch', async () => {
      const username = twitch.trim();
      if (!username) {
        notify('Preencha o usuário da Twitch primeiro', 'error');
        return;
      }
      try {
        const { url } = await api.twitchAvatar(username);
        const { state } = await api.updateParticipant(participant.id, {
          avatarUrl: url,
          ...(username !== participant.twitchUsername ? { twitchUsername: username } : {}),
        });
        applyState(state);
        notify(`Foto da Twitch aplicada para ${participant.name}`);
      } catch (err) {
        notify(errMsg(err, 'Foto da Twitch não encontrada'), 'error');
      }
    });

  const uploadFile = (file: File) =>
    run('upload', async () => {
      try {
        const dataUrl = await resizeImageToDataUrl(file, 128);
        const { state } = await api.updateParticipant(participant.id, { avatarUrl: dataUrl });
        applyState(state);
        notify(`Foto enviada para ${participant.name}`);
      } catch (err) {
        notify(errMsg(err, 'Falha ao enviar a foto'), 'error');
      }
    });

  const patch = (key: string, body: Parameters<typeof api.updateParticipant>[1], okMsg: string) =>
    run(key, async () => {
      try {
        const { state } = await api.updateParticipant(participant.id, body);
        applyState(state);
        notify(okMsg);
      } catch (err) {
        notify(errMsg(err, 'Falha ao salvar'), 'error');
      }
    });

  const remove = () =>
    run('remove', async () => {
      try {
        const { state } = await api.deleteParticipant(participant.id);
        applyState(state);
        notify(`${participant.name} removido`);
      } catch (err) {
        notify(errMsg(err, 'Falha ao remover'), 'error');
      }
    });

  const inputClass =
    'w-full rounded-md border border-white/12 bg-black/30 px-2.5 py-1.5 text-[13px] text-white outline-none focus:border-[#d64bff]';

  return (
    <Card className="p-3.5">
      <div className="flex gap-3">
        <div className="shrink-0">
          <div className="rounded-full p-[3px]" style={{ backgroundColor: participant.color }}>
            <RunnerAvatar
              name={name || participant.name}
              avatarUrl={participant.avatarUrl}
              color={participant.color}
              sizeClass="w-14 h-14"
              className="text-[22px]"
            />
          </div>
          <div className="mt-1.5 text-center font-mono-num text-[12px] font-black text-[#ffb52e]">{pts} pts</div>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && dirty && saveText()}
            maxLength={30}
            className={`${inputClass} font-bold`}
            aria-label="Nome"
          />
          <div className="flex items-center gap-1.5">
            <Twitch className="w-3.5 h-3.5 shrink-0 text-[#a78bfa]" />
            <input
              value={twitch}
              onChange={(e) => setTwitch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && dirty && saveText()}
              placeholder="usuario_twitch"
              className={inputClass}
              aria-label="Usuário da Twitch"
            />
          </div>
          {dirty && (
            <div className="flex gap-1.5">
              <Button size="sm" variant="primary" disabled={busy != null} onClick={saveText}>
                {busy === 'save' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Salvar
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setName(participant.name);
                  setTwitch(participant.twitchUsername);
                }}
              >
                Descartar
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Button size="sm" disabled={busy != null} onClick={fetchTwitch}>
          {busy === 'twitch' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Twitch className="w-3.5 h-3.5" />}
          Foto Twitch
        </Button>
        <Button size="sm" disabled={busy != null} onClick={() => fileRef.current?.click()}>
          {busy === 'upload' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
          Subir foto
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void uploadFile(file);
          }}
        />
        {participant.avatarUrl && (
          <Button
            size="sm"
            disabled={busy != null}
            onClick={() => patch('clear', { avatarUrl: null }, `Foto de ${participant.name} removida`)}
          >
            <ImageOff className="w-3.5 h-3.5" />
            Limpar foto
          </Button>
        )}
        <div className="ml-auto">
          <ConfirmButton
            size="sm"
            label="Remover"
            confirmLabel="Confirmar remoção"
            disabled={busy != null}
            onConfirm={remove}
            icon={busy === 'remove' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
          />
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-bold uppercase tracking-wider text-white/45">Cavalo</span>
        {RUNNER_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            title={c}
            disabled={busy != null}
            onClick={() => c !== participant.color && patch('color', { color: c }, `Cor de ${participant.name} atualizada`)}
            className={`h-5 w-5 rounded-full transition ${
              participant.color.toLowerCase() === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1a0d33]' : 'hover:scale-110'
            }`}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
    </Card>
  );
}
