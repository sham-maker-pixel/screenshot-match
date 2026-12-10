import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowLeft, BookOpen, Sparkles, GraduationCap, Smile, Check, Lightbulb, Mic, Square, Volume2, Pause, Play, RotateCcw, ShieldCheck, Leaf, CheckCircle2, CircleAlert, Heart, RefreshCw, Upload, History, Trash2, ArrowDown } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { languageSchema, studyLanguages, type StudyLanguage } from '@/lib/study-language';
import { useSpeech } from '@/components/study/use-speech';
import { requestStudy } from '@/lib/study-client';
import { feedbackSchema, extrasSchema, type Extras, type Feedback, type Persona } from '@/lib/study-schema';
import { loadHistory, upsertHistory, removeHistory, type HistoryEntry } from '@/lib/study-history';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'FeynTalk — Understand it. Explain it. Remember it.' },
    { name: 'description', content: 'Learn any topic with AI-powered Feynman explanations, voice teach-back, personalized feedback, and smart flashcards. No login needed.' },
    { property: 'og:title', content: 'FeynTalk — Teach it to learn it' },
    { property: 'og:description', content: 'Turn big ideas into real understanding with a calm, four-step Feynman study session.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Index,
});
const steps = [{ label: 'Choose a topic', icon: null }, { label: 'Speak it back', icon: Mic }, { label: 'Find the gaps', icon: null }, { label: 'Make it stick', icon: null }] as const;
const samples = ['Photosynthesis', 'How Blockchain Works', "Newton's Third Law"];
function Skeleton({ label }: { label: string }) {
  return <div role="status" aria-live="polite"><p className="loading-label"><Sparkles />{label}</p><div className="skeleton-group" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <div className="skeleton-line" key={i} />)}</div></div>;
}
function Flashcard({ question, answer, index }: { question: string; answer: string; index: number }) {
  const [flipped, setFlipped] = useState(false);
  return <Button variant="ghost" className="flashcard" aria-pressed={flipped} aria-label={`Flashcard ${index + 1}: ${flipped ? answer : question}. Flip card`} onClick={() => setFlipped(!flipped)}>
    <div className="flashcard-inner">
      <div className="flashcard-face" aria-hidden={flipped}><span className="flashcard-label">QUESTION {String(index + 1).padStart(2, '0')}</span><span className="flashcard-text">{question}</span><span className="flashcard-hint"><RefreshCw />Tap to flip</span></div>
      <div className="flashcard-face flashcard-back" aria-hidden={!flipped}><span className="flashcard-label">ANSWER {String(index + 1).padStart(2, '0')}</span><span className="flashcard-text">{answer}</span><span className="flashcard-hint"><RefreshCw />Tap to flip back</span></div>
    </div>
  </Button>;
}
function Highlighted({ text, index, length }: { text: string; index: number | null; length: number }) {
  if (index === null) return <>{text}</>;
  let offset = 0;
  return <>{text.split(/(\s+)/).map((part, i) => {
    const start = offset; offset += part.length;
    const active = part.trim() !== '' && index >= start - 1 && index < start + Math.max(part.length, length);
    return active ? <mark key={i} className="reading-mark">{part}</mark> : <span key={i}>{part}</span>;
  })}</>;
}
function Diagram({ diagram }: { diagram: Extras['diagram'] }) {
  return <section className="study-card" aria-label="Concept diagram"><div className="card-top"><h2><Sparkles />{diagram.title}</h2></div>
    <ol className="diagram-flow">{diagram.steps.map((item, i) => <li key={i} className="diagram-node"><span className="diagram-index">{i + 1}</span><div><strong>{item.label}</strong><p>{item.detail}</p></div>{i < diagram.steps.length - 1 && <ArrowDown className="diagram-arrow" aria-hidden="true" />}</li>)}</ol>
  </section>;
}
function CheckQuestion({ check, index }: { check: Extras['checks'][number]; index: number }) {
  const [picked, setPicked] = useState<number | null>(null);
  return <div className="check-question"><p className="check-title">Question {index + 1}. {check.question}</p>
    <div className="check-options">{check.options.map((option, i) => <Button key={i} variant="outline" className={`check-option ${picked !== null && i === check.answer ? 'correct' : ''} ${picked === i && i !== check.answer ? 'wrong' : ''}`} disabled={picked !== null} onClick={() => setPicked(i)}>{option}</Button>)}</div>
    {picked !== null && <p className="check-why" role="status">{picked === check.answer ? 'Correct! ' : 'Not quite. '}{check.why}</p>}
  </div>;
}
async function imageToDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}
function Index() {
  const [step, setStep] = useState(1);
  const [topic, setTopic] = useState('');
  const [persona, setPersona] = useState<Persona>('friendly');
  const [language, setLanguage] = useState<StudyLanguage>('english');
  const [explanation, setExplanation] = useState('');
  const [response, setResponse] = useState('');
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState<'explain' | 'analyze' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failedAction, setFailedAction] = useState<'explain' | 'analyze' | null>(null);
  const [extras, setExtras] = useState<Extras | null>(null);
  const [extrasBusy, setExtrasBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const session = useRef<HistoryEntry | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => { setHistory(loadHistory()); }, []);
  const speech = useSpeech(language);
  function save(patch: Partial<HistoryEntry>) {
    if (!session.current) return;
    session.current = { ...session.current, ...patch };
    setHistory(upsertHistory(session.current));
  }
  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.type.startsWith('text/') || /\.(txt|md)$/i.test(file.name)) { setTopic((await file.text()).slice(0, 6000)); toast.success('Notes added from your file.'); return; }
    if (!file.type.startsWith('image/')) { toast.error('Please upload an image or a text file.'); return; }
    if (file.size > 15_000_000) { toast.error('That image is too large. Please use one under 15 MB.'); return; }
    setUploading(true);
    try {
      const result = await requestStudy('/api/read-notes', { image: await imageToDataUrl(file) });
      if (typeof result === 'string') { setTopic(result.slice(0, 6000)); toast.success('We read your notes. Edit them if needed.'); }
    } catch (cause) { toast.error(cause instanceof Error ? cause.message : 'We couldn’t read that image.'); }
    finally { setUploading(false); if (fileInput.current) fileInput.current.value = ''; }
  }
  function open(entry: HistoryEntry) {
    speech.stop(); session.current = entry;
    setTopic(entry.topic); setPersona(entry.persona); setLanguage(entry.language); setExplanation(entry.explanation); setExtras(entry.extras); setResponse(entry.response); setFeedback(entry.feedback); setError(null);
    go(entry.feedback ? 4 : 2);
  }
  function go(next: number) { speech.stop(); setStep(next); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function failure(cause: unknown, action: 'explain' | 'analyze') {
    const message = cause instanceof Error ? cause.message : 'Something went wrong. Please try again.';
    setError(message); setFailedAction(action);
    toast.error(message, { action: { label: 'Retry', onClick: () => { void (action === 'explain' ? explain() : analyze()); } }, duration: 7000 });
  }
  async function explain() {
    if (!topic.trim() || busy) return;
    speech.stop(); setBusy('explain'); setError(null); setFailedAction(null); setExplanation(''); setResponse(''); setFeedback(null); setExtras(null); setStep(2);
    session.current = { id: crypto.randomUUID(), topic, persona, language, createdAt: Date.now(), explanation: '', extras: null, response: '', feedback: null };
    setExtrasBusy(true);
    const sessionId = session.current.id;
    requestStudy('/api/extras', { topic, persona, language }).then((value) => { const parsed = extrasSchema.safeParse(value); if (parsed.success && session.current?.id === sessionId) { setExtras(parsed.data); if (session.current.explanation) save({ extras: parsed.data }); else session.current = { ...session.current, extras: parsed.data }; } }).catch(() => undefined).finally(() => setExtrasBusy(false));
    try {
      const result = await requestStudy('/api/explain', { topic, persona, language }, (delta) => setExplanation((previous) => previous + delta));
      if (typeof result !== 'string') throw new Error('We couldn’t read the explanation. Please try again.');
      setExplanation(result);
      save({ explanation: result });
      speech.play(result);
    } catch (cause) { failure(cause, 'explain'); }
    finally { setBusy(null); }
  }
  async function analyze() {
    if (!response.trim() || !explanation || busy) return;
    speech.stop(); setBusy('analyze'); setError(null); setFailedAction(null); setStep(3);
    try { const result = feedbackSchema.parse(await requestStudy('/api/analyze', { topic, persona, language, explanation, response })); setFeedback(result); save({ response, feedback: result }); }
    catch (cause) { failure(cause, 'analyze'); }
    finally { setBusy(null); }
  }
  function reset() {
    speech.stop(); setTopic(''); setPersona('friendly'); setExplanation(''); setResponse(''); setFeedback(null); setExtras(null); session.current = null; setError(null); setFailedAction(null); go(1);
  }
  function AudioControls({ text, label }: { text: string; label: string }) {
    if (!speech.audioSupported) return null;
    return <div className="audio-controls"><Button variant="ghost" className="audio-button" onClick={() => speech.speak(text)} aria-label={speech.audio === 'playing' ? 'Pause audio' : speech.audio === 'paused' ? 'Resume audio' : label}>
      {speech.audio === 'playing' ? <Pause /> : speech.audio === 'paused' ? <Play /> : <Volume2 />}{speech.audio === 'playing' ? 'Pause audio' : speech.audio === 'paused' ? 'Resume audio' : label}
    </Button>{speech.audio !== 'idle' && <Button variant="ghost" size="icon" title="Stop audio" aria-label="Stop audio" onClick={speech.stop}><Square /></Button>}</div>;
  }
  const feedbackText = feedback ? `Strengths. ${feedback.strengths.join('. ')}. Missed points. ${feedback.missed_points.join('. ')}. Clarifications. ${feedback.weaknesses.map((item) => item.issue + '. ' + item.correction).join('. ')}` : '';
  return <>
    <header className="app-header"><div className="header-inner"><div className="brand"><div className="brand-icon"><BookOpen strokeWidth={1.8} /></div><div>Feyn<span>Talk</span></div></div><div className="header-actions"><div className="header-note"><Sparkles />A little clarity goes a long way</div><Dialog open={historyOpen} onOpenChange={setHistoryOpen}><DialogTrigger asChild><Button variant="ghost" className="history-trigger"><History />History</Button></DialogTrigger><DialogContent className="history-dialog"><DialogHeader><DialogTitle>Your study history</DialogTitle><DialogDescription>Past sessions saved on this device.</DialogDescription></DialogHeader>{history.length ? <ul className="history-list">{history.map((entry) => <li key={entry.id}><Button variant="ghost" className="history-open" onClick={() => { setHistoryOpen(false); open(entry); }}><span className="history-topic">{entry.topic.length > 70 ? entry.topic.slice(0, 70) + '…' : entry.topic}</span><span className="history-meta">{new Date(entry.createdAt).toLocaleDateString()} · {entry.feedback ? 'Completed' : 'Explanation read'}</span></Button><Button variant="ghost" size="icon" aria-label={`Delete ${entry.topic}`} onClick={() => setHistory(removeHistory(entry.id))}><Trash2 /></Button></li>)}</ul> : <p className="history-empty">No sessions yet. Finish a topic and it will show up here.</p>}</DialogContent></Dialog></div></div></header>
    <main className="study-main">
      <blockquote className="quote"><p>“The more you teach, the more you learn.”</p><cite>— Richard Feynman</cite></blockquote>
      <p className="motto">Stop rote memorization; step into explanation.</p>
      <nav aria-label="Study progress"><ol className="stepper">{steps.map((item, i) => <li key={item.label} className={`step-item ${step === i + 1 ? 'active' : step > i + 1 ? 'complete' : ''}`} aria-current={step === i + 1 ? 'step' : undefined}><div className="step-circle">{step > i + 1 ? <Check size={16} /> : i + 1}</div><span className="step-label">{item.icon ? <item.icon /> : null}{item.label}</span></li>)}</ol></nav>
      <div className="stage" key={step}>
        <div className="step-heading"><span className="voice-pill"><Mic />Voice-First Feynman Study Loop</span><div className="eyebrow"><Sparkles />STEP {step} OF 4 · {['THE FIRST SPARK', 'YOUR TURN TO TEACH', 'A LITTLE MORE CLARITY', 'KNOWLEDGE THAT STAYS'][step - 1]}</div>
          <h1>{['What are we learning today?', 'Make it your own.', 'Turn your gaps into growth.', 'A little review. A lot of clarity.'][step - 1]}</h1>
          <p>{['Pick a big idea. Let’s make it beautifully simple.', 'The best way to understand something is to explain it.', 'Here’s what you know—and what to give a little more attention.', 'Your key takeaways, ready for the next time you need them.'][step - 1]}</p>
        </div>
        {error && <div className="error-inline" role="alert"><span>{error}</span><Button variant="ghost" onClick={() => { void (failedAction === 'explain' ? explain() : analyze()); }} disabled={busy !== null}><RotateCcw />Retry</Button></div>}
        {step === 1 && <>
          <form className="study-card" onSubmit={(event) => { event.preventDefault(); void explain(); }}>
            <div className="field-heading"><label htmlFor="topic">Your topic <span className="optional">or study notes</span></label><BookOpen /></div>
            <textarea id="topic" className="study-textarea" placeholder="What would you like to understand? A topic, a tricky concept, or a few notes…" maxLength={6000} value={topic} onChange={(event) => setTopic(event.target.value)} />
            <input ref={fileInput} type="file" accept="image/*,.txt,.md,text/plain" className="sr-only" aria-label="Upload notes or an image" onChange={(event) => { void upload(event.target.files?.[0]); }} />
            <div className="input-actions"><Button type="button" variant="outline" className="upload-button" disabled={uploading} onClick={() => fileInput.current?.click()}><Upload />{uploading ? 'Reading your notes…' : 'Upload image or text file'}</Button><Button type="button" variant="outline" className={`upload-button speak-topic-button ${speech.recording ? 'recording' : ''}`} aria-pressed={speech.recording} disabled={speech.voiceSupported === false} title={speech.voiceSupported === false ? 'Voice input isn’t supported in this browser' : undefined} onClick={() => speech.record(topic, setTopic)}><Mic />{speech.recording ? 'Listening… tap to stop' : 'Speak topic'}</Button></div>
            <div className="sample-row"><span className="sample-label">Need a little inspiration?</span>{samples.map((sample) => <Button key={sample} variant="outline" type="button" className="sample-chip" onClick={() => setTopic(sample)}>{sample === 'Photosynthesis' && <Leaf size={12} />}{sample}</Button>)}</div>
            <div className="language-field"><label className="field-label" htmlFor="study-language">Explanation language</label><Select value={language} onValueChange={(value) => { const parsed = languageSchema.safeParse(value); if (parsed.success) setLanguage(parsed.data); }}><SelectTrigger id="study-language" aria-label="Explanation language"><SelectValue /></SelectTrigger><SelectContent>{studyLanguages.map((item) => <SelectItem key={item.id} value={item.id}>{item.label}</SelectItem>)}</SelectContent></Select></div>
            <div className="persona-field"><span className="field-label" id="persona-label">How should we explain it?</span><div className="persona-toggle" role="radiogroup" aria-labelledby="persona-label">{([{ id: 'friendly', label: 'Explain to a 10-Year-Old', icon: Smile }, { id: 'examiner', label: 'Strict Examiner', icon: GraduationCap }] as const).map((item) => <Button key={item.id} type="button" variant="ghost" role="radio" aria-checked={persona === item.id} tabIndex={persona === item.id ? 0 : -1} className="persona-option" onClick={() => setPersona(item.id)} onKeyDown={(event) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); setPersona(item.id === 'friendly' ? 'examiner' : 'friendly'); const sibling = event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[aria-checked="false"]`); sibling?.focus(); } }}><item.icon />{item.label}</Button>)}</div></div>
            <Button type="submit" className="primary-action" disabled={!topic.trim() || busy !== null}><Sparkles />Start Learning<ArrowRight /></Button>
            <p className="input-note"><ShieldCheck />No sign-up. Just you and your next aha moment.</p>
          </form>
          {history.length > 0 && <section className="study-card history-card" aria-label="Study history"><div className="card-top"><h2><History />Your study history</h2></div>
            <ul className="history-list">{history.map((entry) => <li key={entry.id}><Button variant="ghost" className="history-open" onClick={() => open(entry)}><span className="history-topic">{entry.topic.length > 70 ? entry.topic.slice(0, 70) + '…' : entry.topic}</span><span className="history-meta">{new Date(entry.createdAt).toLocaleDateString()} · {entry.feedback ? 'Completed' : 'Explanation read'}</span></Button><Button variant="ghost" size="icon" aria-label={`Delete ${entry.topic}`} onClick={() => setHistory(removeHistory(entry.id))}><Trash2 /></Button></li>)}</ul>
          </section>}
          <div className="below-note"><Lightbulb />Understanding starts with curiosity. You’re in the right place.</div>
        </>}
        {step === 2 && <>
          <section className="study-card" aria-label="Feynman explanation"><div className="card-top"><h2><BookOpen />The simple explanation</h2>{busy !== 'explain' && !error && <AudioControls text={explanation} label="Listen" />}</div><span className="topic-badge">{topic.length > 90 ? topic.slice(0, 90) + '…' : topic}</span>
            {busy === 'explain' && !explanation ? <Skeleton label="Finding the simplest way to explain it…" /> : <div className="explanation-text" aria-live={busy === 'explain' ? 'polite' : 'off'}><Highlighted text={explanation} index={speech.spoken?.text === explanation ? speech.spoken.index : null} length={speech.spoken?.length ?? 0} /></div>}
            {busy === 'explain' && explanation && <div className="skeleton-group" aria-label="Still writing"><div className="skeleton-line" /></div>}
          </section>
          {extras ? <><Diagram diagram={extras.diagram} />{!busy && explanation && <section className="study-card" aria-label="Quick check"><div className="card-top"><h2><Lightbulb />Quick check</h2></div>{extras.checks.map((check, i) => <CheckQuestion key={`${topic}-${i}`} check={check} index={i} />)}</section>}</> : extrasBusy && <section className="study-card"><Skeleton label="Drawing a concept diagram…" /></section>}
          {!busy && !error && explanation && <section className="teach-section"><h2 className="teach-title">Now, teach it back.</h2><p className="teach-subtitle">In your own words, how would you explain this?</p>
            {speech.voiceSupported && <div className="record-area"><Button variant="ghost" className={`record-button ${speech.recording ? 'recording' : ''}`} aria-label={speech.recording ? 'Stop recording' : 'Record Your Explanation'} aria-pressed={speech.recording} onClick={() => speech.record(response, setResponse)}>{speech.recording ? <Square /> : <Mic />}</Button><p className="record-caption">{speech.recording ? 'Listening… tap to finish' : 'Record your explanation'}</p></div>}
            {speech.voiceSupported === false && <p className="voice-notice">Voice input isn't supported in this browser. You can type your explanation below instead.</p>}
            <label className="sr-only" htmlFor="teach-back">Your explanation</label><textarea id="teach-back" className="study-textarea" placeholder="Imagine you’re teaching someone who’s never heard of this. Start with the basics…" value={response} maxLength={10000} onChange={(event) => { if (speech.recording) speech.stop(); setResponse(event.target.value); }} />
            <div className="section-actions"><Button variant="ghost" className="back-button" onClick={() => go(1)}><ArrowLeft />Change topic</Button><Button className="primary-action" disabled={!response.trim()} onClick={() => { void analyze(); }}>Check My Understanding<ArrowRight /></Button></div>
          </section>}
          {error && <Button variant="ghost" className="back-button" onClick={() => { setError(null); go(1); }}><ArrowLeft />Back to topic</Button>}
        </>}
        {step === 3 && <>
          {busy === 'analyze' && <section className="study-card"><Skeleton label="Connecting the dots in your explanation…" /></section>}
          {feedback && !busy && <><div className="card-top"><span className="topic-badge">{topic.length > 90 ? topic.slice(0, 90) + '…' : topic}</span><AudioControls text={feedbackText} label="Read Feedback Aloud" /></div>
            <div className="feedback-list"><section className="feedback-card strengths"><h2><CheckCircle2 />Strengths</h2>{feedback.strengths.length ? <ul>{feedback.strengths.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p>Keep going—try naming the core idea in your next explanation.</p>}</section>
              <section className="feedback-card missed"><h2><Lightbulb />Missed Points</h2>{feedback.missed_points.length ? <ul>{feedback.missed_points.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p>You covered all the key points.</p>}</section>
              <section className="feedback-card weaknesses"><h2><CircleAlert />Weaknesses & Clarifications</h2>{feedback.weaknesses.length ? feedback.weaknesses.map((item, i) => <div key={i}><p><strong>{item.issue}</strong></p><p className="correction">{item.correction}</p></div>) : <p>No inaccuracies found. Nicely explained!</p>}</section></div>
            <div className="section-actions"><Button variant="ghost" className="back-button" onClick={() => go(2)}><ArrowLeft />Refine explanation</Button><Button className="primary-action" onClick={() => go(4)}>Summary & Flashcards<ArrowRight /></Button></div></>}
          {error && <Button variant="ghost" className="back-button" onClick={() => { setError(null); go(2); }}><ArrowLeft />Back to your explanation</Button>}
        </>}
        {step === 4 && feedback && <><section className="study-card"><div className="card-top"><h2><Lightbulb />Quick Summary</h2><CheckCircle2 size={18} className="text-primary" /></div><ul className="summary-list">{feedback.summary.map((item, i) => <li key={i}><span>0{i + 1}</span>{item}</li>)}</ul></section>
          <div className="flashcard-heading"><h2>Your flashcards</h2><span>4 ideas worth keeping</span></div><div className="flashcard-grid">{feedback.flashcards.map((card, i) => <Flashcard key={i} {...card} index={i} />)}</div>
          <div className="section-actions"><Button variant="ghost" className="back-button" onClick={() => go(3)}><ArrowLeft />Your feedback</Button><Button className="primary-action" onClick={reset}><RotateCcw />Start New Topic</Button></div>
        </>}
      </div>
    </main>
    <footer className="app-footer"><span className="footer-brand"><BookOpen />FeynTalk — Teach it to learn it.</span><span>Made for curious minds <Heart size={11} className="inline ml-1 text-primary" /></span></footer>
  </>;
}
