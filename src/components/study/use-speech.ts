import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { narrationLanguage, narrationVoice, recognitionLanguage, type StudyLanguage } from '@/lib/study-language';
import { tamilNarrationText } from '@/lib/tamil-narration';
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
export function useSpeech(language: StudyLanguage = 'english') {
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
    return narrationVoice(window.speechSynthesis.getVoices(), language);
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
    const voice = femaleVoice();
    const nativeVoice = language === 'tanglish' && voice?.lang.toLowerCase().startsWith('ta');
    const speech = new SpeechSynthesisUtterance(nativeVoice ? tamilNarrationText(text) : text);
    speech.lang = language === 'english' ? 'en-US' : voice ? voice.lang : narrationLanguage(language);
    if (voice) { speech.voice = voice; speech.lang = voice.lang; }
    speech.rate = language === 'english' ? 0.95 : 0.85; speech.pitch = 1.1;
    speech.onboundary = (event) => { if (!nativeVoice && (event.name === 'word' || event.name === undefined)) setSpoken({ text, index: event.charIndex, length: event.charLength || 0 }); };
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
    instance.continuous = true; instance.interimResults = true; instance.lang = recognitionLanguage(language);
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
