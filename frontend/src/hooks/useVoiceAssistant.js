import { useCallback, useEffect, useRef, useState } from 'react';
import { useHealth } from '@/hooks/queries';
import { api, errorMessage } from '@/lib/api';
const MAX_RECORDING_MS = 60_000;
function pickMimeType() {
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return types.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)) ?? '';
}
/**
 * Voice pipeline as a state machine:
 *   idle → recording → transcribing → thinking → speaking → idle
 * Any step can fail into `error` with a human message; the user can always retry.
 */
export function useVoiceAssistant(documentId) {
  const [state, setState] = useState('idle');
  const [error, setError] = useState(null);
  const [turns, setTurns] = useState([]);
  const [level, setLevel] = useState(0); // mic volume 0..1 for the visualiser
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const audioRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(undefined);
  const rafRef = useRef(undefined);
  const docRef = useRef(documentId);
  docRef.current = documentId;
  const { data: health } = useHealth();
  const serverTts = health?.ai.tts === 'server';
  const serverTtsRef = useRef(serverTts);
  serverTtsRef.current = serverTts;
  const cleanupStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    window.clearTimeout(timerRef.current);
    setLevel(0);
  }, []);
  useEffect(
    () => () => {
      cleanupStream();
      audioRef.current?.pause();
      window.speechSynthesis?.cancel();
    },
    [cleanupStream],
  );
  const fail = useCallback((message) => {
    setError(message);
    setState('error');
  }, []);
  /**
   * Speak an answer. Paid mode plays the server's OpenAI TTS mp3; free mode
   * (or a TTS failure) uses the browser's built-in voice. If neither works the
   * answer stays on screen as text.
   */
  const speakAnswer = useCallback(async (turnId, text) => {
    setState('speaking');
    const markFailed = () => {
      setTurns((t) => t.map((x) => (x.id === turnId ? { ...x, ttsFailed: true } : x)));
      setState('idle');
    };
    if (serverTtsRef.current) {
      try {
        const audioBlob = await api.blob('/voice/speak', { text });
        const url = URL.createObjectURL(audioBlob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          URL.revokeObjectURL(url);
          setState('idle');
        };
        await audio.play();
        return;
      } catch {
        // fall through to the browser voice
      }
    }
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return markFailed();
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    const english = synth.getVoices().find((v) => v.lang.startsWith('en') && /natural|google|online/i.test(v.name));
    if (english) utterance.voice = english;
    utterance.onend = () => setState('idle');
    utterance.onerror = (e) => (e.error === 'interrupted' || e.error === 'canceled' ? setState('idle') : markFailed());
    synth.speak(utterance);
  }, []);
  const process = useCallback(
    async (blob) => {
      if (blob.size < 2000) return fail('That recording was too short. Hold the button and ask your question.');
      try {
        setState('transcribing');
        const form = new FormData();
        form.append('audio', blob, `question.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`);
        const { text } = await api.upload('/voice/transcribe', form);
        setState('thinking');
        const { answer, citations } = await api.post('/voice/answer', {
          question: text,
          documentId: docRef.current || null,
        });
        const turn = { id: crypto.randomUUID(), question: text, answer, citations };
        setTurns((t) => [turn, ...t]);
        await speakAnswer(turn.id, answer);
      } catch (err) {
        fail(errorMessage(err));
      }
    },
    [fail, speakAnswer],
  );
  const start = useCallback(async () => {
    setError(null);
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return fail('Your browser does not support audio recording. Try the latest Chrome, Edge or Firefox.');
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;
      // Volume meter so the user can see the mic is working.
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        setLevel(Math.min(1, data.reduce((a, b) => a + b, 0) / data.length / 80));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
      const mimeType = pickMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      recorder.onstop = () => {
        void ctx.close();
        cleanupStream();
        void process(new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' }));
      };
      recorderRef.current = recorder;
      recorder.start();
      setState('recording');
      timerRef.current = window.setTimeout(() => recorder.state === 'recording' && recorder.stop(), MAX_RECORDING_MS);
    } catch (err) {
      cleanupStream();
      const name = err?.name;
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        fail(
          'Microphone access is blocked. Click the lock icon in the address bar, allow the microphone, then try again.',
        );
      } else if (name === 'NotFoundError') {
        fail('No microphone found. Plug one in or check your system settings.');
      } else {
        fail('Could not start recording. Is another app using the microphone?');
      }
    }
  }, [cleanupStream, fail, process]);
  const stop = useCallback(() => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }, []);
  const stopSpeaking = useCallback(() => {
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    setState('idle');
  }, []);
  /** Typed fallback: same pipeline without the microphone. */
  const ask = useCallback(
    async (question) => {
      setError(null);
      try {
        setState('thinking');
        const { answer, citations } = await api.post('/voice/answer', {
          question,
          documentId: docRef.current || null,
        });
        const turn = { id: crypto.randomUUID(), question, answer, citations };
        setTurns((t) => [turn, ...t]);
        await speakAnswer(turn.id, answer);
      } catch (err) {
        fail(errorMessage(err));
      }
    },
    [fail, speakAnswer],
  );
  const reset = useCallback(() => {
    setError(null);
    setState('idle');
  }, []);
  return { state, error, turns, level, start, stop, stopSpeaking, ask, reset };
}
