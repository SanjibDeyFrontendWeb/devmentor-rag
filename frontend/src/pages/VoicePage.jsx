import { AlertTriangle, AudioLines, Brain, Loader2, Mic, MicOff, Square, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { Page } from '@/components/layout/AppShell';
import { DocumentSelect } from '@/components/shared';
import { Badge, Button, Card, Input, Label, PageHeader } from '@/components/ui';
import { useVoiceAssistant } from '@/hooks/useVoiceAssistant';
import { cn } from '@/lib/utils';
const STATES = {
  idle: { label: 'Ready', hint: 'Tap the mic and ask a question about your material' },
  recording: { label: 'Listening…', hint: 'Tap again when you are done (max 60s)' },
  transcribing: { label: 'Transcribing…', hint: 'Converting your speech to text with Whisper' },
  thinking: { label: 'Thinking…', hint: 'Searching your notes and writing an answer' },
  speaking: { label: 'Speaking…', hint: 'Playing the answer' },
  error: { label: 'Something went wrong', hint: '' },
};
const STEPS = ['recording', 'transcribing', 'thinking', 'speaking'];
export function VoicePage() {
  const [documentId, setDocumentId] = useState('');
  const [typed, setTyped] = useState('');
  const v = useVoiceAssistant(documentId);
  const busy = v.state === 'transcribing' || v.state === 'thinking';
  function onMic() {
    if (v.state === 'recording') v.stop();
    else if (v.state === 'speaking') v.stopSpeaking();
    else if (!busy) void v.start();
  }
  function onTyped(e) {
    e.preventDefault();
    if (typed.trim().length < 2 || busy) return;
    void v.ask(typed.trim());
    setTyped('');
  }
  return (
    <Page className="max-w-3xl">
      <PageHeader title="Voice mode" description="Ask out loud, hear the answer — grounded in your documents." />

      <Card className="p-6 sm:p-10">
        <div className="mb-8 flex flex-wrap items-center justify-center gap-2">
          <Label htmlFor="voice-doc" className="text-slate-500">
            Answer from
          </Label>
          <DocumentSelect id="voice-doc" allowAll value={documentId} onChange={setDocumentId} className="w-60" />
        </div>

        <div className="flex flex-col items-center">
          <div className="relative">
            {v.state === 'recording' && (
              <span
                className="absolute inset-0 rounded-full bg-red-400/30 transition-transform"
                style={{ transform: `scale(${1.15 + v.level * 0.6})` }}
                aria-hidden
              />
            )}
            <button
              onClick={onMic}
              disabled={busy}
              aria-label={
                v.state === 'recording'
                  ? 'Stop recording'
                  : v.state === 'speaking'
                    ? 'Stop playback'
                    : 'Start recording'
              }
              className={cn(
                'relative flex size-28 items-center justify-center rounded-full text-white shadow-lg transition-all cursor-pointer disabled:cursor-wait',
                v.state === 'recording' && 'bg-red-600 hover:bg-red-700',
                v.state === 'speaking' && 'bg-emerald-600 hover:bg-emerald-700',
                busy && 'bg-slate-400',
                (v.state === 'idle' || v.state === 'error') && 'bg-indigo-600 hover:scale-105 hover:bg-indigo-700',
              )}
            >
              {v.state === 'recording' ? (
                <Square className="size-9" />
              ) : v.state === 'transcribing' ? (
                <AudioLines className="size-10 animate-pulse" />
              ) : v.state === 'thinking' ? (
                <Brain className="size-10 animate-pulse" />
              ) : v.state === 'speaking' ? (
                <Volume2 className="size-10" />
              ) : v.state === 'error' ? (
                <MicOff className="size-10" />
              ) : (
                <Mic className="size-10" />
              )}
            </button>
          </div>

          <p className="mt-6 flex items-center gap-2 text-lg font-semibold" aria-live="polite">
            {busy && <Loader2 className="size-4 animate-spin" />}
            {STATES[v.state].label}
          </p>
          <p className="mt-1 text-sm text-slate-500">{v.state === 'error' ? v.error : STATES[v.state].hint}</p>

          {/* Pipeline progress */}
          <ol className="mt-6 flex flex-wrap justify-center gap-2 text-xs">
            {STEPS.map((s, i) => {
              const activeIdx = STEPS.indexOf(v.state);
              const done = activeIdx > i;
              return (
                <li
                  key={s}
                  className={cn(
                    'rounded-full px-3 py-1 font-medium',
                    v.state === s
                      ? 'bg-indigo-600 text-white'
                      : done
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'bg-slate-100 text-slate-400',
                  )}
                >
                  {i + 1}. {STATES[s].label.replace('…', '')}
                </li>
              );
            })}
          </ol>

          {v.state === 'error' && (
            <div className="mt-6 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <div>
                {v.error}
                <div className="mt-2">
                  <Button size="sm" variant="outline" onClick={v.reset}>
                    Try again
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={onTyped} className="mt-8 flex gap-2 border-t border-slate-100 pt-6">
          <Input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="No mic? Type a question instead"
            aria-label="Type a question"
            maxLength={1000}
          />
          <Button type="submit" variant="outline" disabled={busy || typed.trim().length < 2}>
            Ask
          </Button>
        </form>
      </Card>

      {v.turns.length > 0 && (
        <div className="mt-6 space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">This session</h2>
          {v.turns.map((t) => (
            <Card key={t.id} className="p-4">
              <p className="text-sm text-slate-500">
                <span className="font-medium text-slate-700">You:</span> {t.question}
              </p>
              <p className="mt-2 text-[15px] leading-relaxed">{t.answer}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {t.ttsFailed && (
                  <Badge variant="warning">
                    <VolumeX className="size-3" /> Audio unavailable — showing text
                  </Badge>
                )}
                {t.citations.slice(0, 3).map((c) => (
                  <Badge key={c.n} variant="secondary">
                    {c.documentTitle} · p. {c.page}
                  </Badge>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}
