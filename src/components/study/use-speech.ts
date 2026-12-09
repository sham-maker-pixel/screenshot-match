import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
interface RecognitionResult { isFinal: boolean; [index: number]: { transcript: string } }
interface RecognitionEvent { resultIndex: number; results: { length: number; [index: number]: RecognitionResult } }
interface Recognition {
  continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type VoiceWindow = Window & { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
export function useSpeech() {
  const [audioSupported, setAudioSupported] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState<boolean | null>(null);
  const [audio, setAudio] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [recording, setRecording] = useState(false);
  const recognition = useRef<Recognition | null>(null);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const [spoken, setSpoken] = useState<{ text: string; index: number; length: number } | null>(null);
  useEffect(() => {
    const voiceWindow = window as VoiceWindow;
    setAudioSupported('speechSynthesis' in window);
    if ('speechSynthesis' in window) { window.speechSynthesis.getVoices(); window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices(); }
    setVoiceSupported(Boolean(voiceWindow.SpeechRecognition ?? voiceWindow.webkitSpeechRecognition));
    return () => { recognition.current?.abort(); window.speechSynthesis?.cancel(); };
  }, []);
  function stop() {
    recognition.current?.stop();
    setRecording(false);
    window.speechSynthesis?.cancel();
    setAudio('idle'); setSpoken(null);
  }
  function femaleVoice() {
    const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('en'));
    const names = ['samantha', 'victoria', 'zira', 'karen', 'female', 'aria', 'jenny', 'susan', 'moira', 'tessa', 'fiona', 'serena', 'allison', 'ava', 'google us english', 'google uk english female'];
    for (const name of names) { const match = voices.find((voice) => voice.name.toLowerCase().includes(name)); if (match) return match; }
    return voices.find((voice) => voice.lang === 'en-US') ?? voices[0];
  }
  function speak(text: string) {
    if (!audioSupported) return;
    if (audio === 'playing') { window.speechSynthesis.pause(); setAudio('paused'); return; }
    if (audio === 'paused') { window.speechSynthesis.resume(); setAudio('playing'); return; }
    play(text);
  }
  function play(text: string) {
    if (!audioSupported || !text.trim()) return;
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    const voice = femaleVoice();
    if (voice) { speech.voice = voice; speech.lang = voice.lang; }
    speech.rate = 0.95; speech.pitch = 1.1;
    speech.onboundary = (event) => { if (event.name === 'word' || event.name === undefined) setSpoken({ text, index: event.charIndex, length: event.charLength || 0 }); };
    speech.onend = () => { setAudio('idle'); setSpoken(null); };
    speech.onerror = () => { setAudio('idle'); setSpoken(null); };
    utterance.current = speech;
    window.speechSynthesis.speak(speech);
    setAudio('playing');
  }
  function record(existing: string, setText: (text: string) => void) {
    if (recording) { recognition.current?.stop(); setRecording(false); return; }
    window.speechSynthesis?.cancel(); setAudio('idle');
    const voiceWindow = window as VoiceWindow;
    const Constructor = voiceWindow.SpeechRecognition ?? voiceWindow.webkitSpeechRecognition;
    if (!Constructor) return;
    const instance = new Constructor();
    recognition.current = instance;
    instance.continuous = true; instance.interimResults = true; instance.lang = 'en-US';
    let committed = existing.trim() ? existing.trim() + ' ' : '';
    instance.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result?.[0]?.transcript ?? '';
        if (result?.isFinal) committed += text + ' ';
        else interim += text;
      }
      setText((committed + interim).trim());
    };
    instance.onend = () => setRecording(false);
    instance.onerror = (event) => {
      setRecording(false);
      if (event.error !== 'aborted') toast.error(event.error === 'not-allowed' ? 'Microphone access was denied. You can type your explanation instead.' : 'Voice input stopped. You can keep typing or try recording again.');
    };
    try { instance.start(); setRecording(true); } catch { setRecording(false); toast.error('Couldn’t start the microphone. Please type your explanation instead.'); }
  }
  return { audioSupported, voiceSupported, audio, recording, spoken, stop, speak, play, record };
}
