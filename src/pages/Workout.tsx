import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Check, Pause, Play, SwitchCamera, X } from 'lucide-react';
import { Button } from '../components/ui';
import { exerciseById, CUES, type CueId } from '../lib/exercises';
import { RepCounter, type Frame } from '../lib/counter';
import { BONES, loadPose } from '../lib/pose';
import { db, getSettings, localDate, saveSettings, uid, type Settings } from '../lib/db';
import { beep, say, vibrate } from '../lib/sound';
import { angle, LM, type Pt } from '../lib/geometry';

type Status = 'loading-model' | 'starting-camera' | 'live' | 'error';
interface View { reps: number; good: number; progress: number; cue: CueId | null; visible: boolean; flash: 'good' | 'warn' | null; debug?: string }

export default function Workout() {
  const { id = '' } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const ex = exerciseById(id);
  const target = Number(sp.get('target')) || 0;
  const debug = sp.get('debug') === '1';
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const counter = useRef(ex ? new RepCounter(ex) : null);
  const started = useRef(Date.now());
  const paused = useRef(false);
  const finished = useRef(false);
  const settings = useRef<Settings | null>(null);
  const [status, setStatus] = useState<Status>('loading-model');
  const [error, setError] = useState('');
  const [facing, setFacing] = useState<Settings['facing'] | null>(null);
  const [isPaused, setPaused] = useState(false);
  const [view, setView] = useState<View>({ reps: 0, good: 0, progress: 0, cue: null, visible: false, flash: null });

  const finish = useCallback(async () => {
    if (finished.current) return; finished.current = true;
    const c = counter.current!;
    if (c.reps + c.partials === 0) { nav('/', { replace: true }); return; }
    const sid = uid();
    await db.sessions.add({ id: sid, exerciseId: id, startedAt: started.current, endedAt: Date.now(), date: localDate(started.current), reps: c.reps, goodReps: c.goodReps, partials: c.partials, target: target || null, durations: c.durations, faults: c.faultCounts });
    nav(`/session/${sid}`, { replace: true });
  }, [id, nav, target]);

  useEffect(() => { void getSettings().then((s) => { settings.current = s; setFacing(s.facing); }); }, []);

  useEffect(() => {
    if (!ex || !facing) return;
    let stream: MediaStream | undefined; let raf = 0; let stop = false; let lastVideoTime = -1; let lastUi = 0; let wake: { release: () => Promise<void> } | undefined;
    let flashTimer = 0; let lastLms: Pt[] | null = null;
    (async () => {
      try {
        setStatus('loading-model');
        const { landmarker } = await loadPose();
        if (stop) return;
        setStatus('starting-camera');
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser can\'t use the camera.');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        if (stop) { stream.getTracks().forEach((t) => t.stop()); return; }
        const v = video.current!; v.srcObject = stream; await v.play();
        wake = await (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen').catch(() => undefined);
        setStatus('live');
        const loop = () => {
          if (stop) return;
          raf = requestAnimationFrame(loop);
          if (v.readyState < 2 || v.currentTime === lastVideoTime) return;
          lastVideoTime = v.currentTime;
          const now = performance.now();
          const res = landmarker.detectForVideo(v, now);
          const lms = (res.landmarks?.[0] as Pt[] | undefined) ?? null;
          draw(lms);
          if (paused.current || finished.current) return;
          lastLms = lms;
          const f = counter.current!.update(lms, now, v.videoWidth / v.videoHeight);
          onFrame(f, now);
        };
        raf = requestAnimationFrame(loop);
      } catch (e) {
        const err = (e instanceof Error ? e : new Error(e instanceof Event ? 'the AI model could not be loaded. Check your connection and try again.' : String(e))) as Error & { name?: string };
        setError(err.name === 'NotAllowedError' ? 'Camera permission was denied. Allow camera access for this site or app in your settings, then try again.' : err.name === 'NotFoundError' ? 'No camera was found on this device.' : `Could not start: ${err.message}`);
        setStatus('error');
      }
    })();

    function draw(lms: Pt[] | null) {
      const c = canvas.current, v = video.current; if (!c || !v) return;
      if (c.width !== v.videoWidth) { c.width = v.videoWidth; c.height = v.videoHeight; }
      const g = c.getContext('2d')!; g.clearRect(0, 0, c.width, c.height);
      if (!lms || settings.current?.skeleton === false) return;
      g.lineWidth = Math.max(4, c.width / 160); g.lineCap = 'round'; g.strokeStyle = 'rgba(196,248,76,0.9)';
      for (const [a, b] of BONES) {
        const p = lms[a], q = lms[b];
        if ((p.visibility ?? 1) < 0.5 || (q.visibility ?? 1) < 0.5) continue;
        g.beginPath(); g.moveTo(p.x * c.width, p.y * c.height); g.lineTo(q.x * c.width, q.y * c.height); g.stroke();
      }
      g.fillStyle = '#fff';
      for (const i of [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) { const p = lms[i]; if ((p.visibility ?? 1) >= 0.5) { g.beginPath(); g.arc(p.x * c.width, p.y * c.height, g.lineWidth * 0.9, 0, 7); g.fill(); } }
    }

    function onFrame(f: Frame, now: number) {
      const s = settings.current; const c = counter.current!;
      let flash: View['flash'] = null;
      if (f.event?.type === 'rep') {
        flash = f.event.good ? 'good' : 'warn';
        if (s?.beep) beep(f.event.good ? 'good' : 'warn');
        vibrate(f.event.good ? 40 : [60, 50, 60]);
        if (s?.voice) say(f.event.good ? String(f.event.count) : `${f.event.count}. ${CUES[f.event.faults[0]].short}`);
        if (target && c.reps >= target) { if (s?.voice) setTimeout(() => say('Set complete. Great work!'), 700); setTimeout(() => void finish(), 1500); }
      } else if (f.event?.type === 'partial') {
        flash = 'warn';
        if (s?.beep) beep('warn');
        if (s?.voice) say(CUES[f.event.cue].short);
      }
      if (flash || now - lastUi > 80) {
        lastUi = now;
        setView({ reps: c.reps, good: c.goodReps, progress: f.progress, cue: f.cue, visible: f.visible, flash, debug: debug ? debugText(lastLms, video.current!, f) : undefined });
        if (flash) { clearTimeout(flashTimer); flashTimer = window.setTimeout(() => setView((x) => ({ ...x, flash: null })), 500); }
      }
    }
    return () => { stop = true; cancelAnimationFrame(raf); clearTimeout(flashTimer); stream?.getTracks().forEach((t) => t.stop()); void wake?.release().catch(() => undefined); if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); };
  }, [ex, facing, finish, target, debug]);

  if (!ex) return <main className="p-6"><p>Unknown exercise.</p><Button className="mt-4" onClick={() => nav('/')}>Back</Button></main>;
  const mirror = facing === 'user';
  const pct = Math.round(Math.min(1, view.progress) * 100);
  return (
    <div className="fixed inset-0 bg-black text-white">
      <video ref={video} playsInline muted className="absolute inset-0 h-full w-full object-contain" style={{ transform: mirror ? 'scaleX(-1)' : undefined }} />
      <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full object-contain" style={{ transform: mirror ? 'scaleX(-1)' : undefined }} />
      {debug && view.debug && <pre data-testid="debug" className="absolute left-3 top-32 rounded-lg bg-black/70 p-2 text-xs">{view.debug}</pre>}
      {view.flash && <div className={`pointer-events-none absolute inset-0 border-[10px] ${view.flash === 'good' ? 'border-[#C4F84C]' : 'border-[#FF6464]'}`} />}

      <div className="safe-top absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-black/70 to-transparent p-3">
        <button type="button" aria-label="Close" onClick={() => void finish()} className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50"><X /></button>
        <div className="text-center">
          <div className="text-sm font-semibold uppercase tracking-wider text-white/70">{ex.name}</div>
          <div role="status" aria-label="Rep count" className="tnum text-7xl font-black leading-none drop-shadow">{view.reps}{target ? <span className="text-3xl text-white/60"> / {target}</span> : null}</div>
          {view.reps > 0 && <div className="text-xs text-white/70">{view.good} with good form</div>}
        </div>
        <button type="button" aria-label="Switch camera" onClick={() => { const f = facing === 'user' ? 'environment' : 'user'; setFacing(f); void saveSettings({ facing: f }); }} className="flex h-11 w-11 items-center justify-center rounded-full bg-black/50"><SwitchCamera size={20} /></button>
      </div>

      {status === 'live' && (
        <div className="absolute right-3 top-1/2 h-48 w-3 -translate-y-1/2 overflow-hidden rounded-full bg-white/20" aria-label={`Range of motion ${pct}%`}>
          <div className="absolute inset-x-0 bottom-0 rounded-full bg-[#C4F84C] transition-[height] duration-75" style={{ height: `${pct}%` }} />
        </div>
      )}

      <div className="safe-bottom absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4">
        {status !== 'live' && status !== 'error' && <div className="mb-4 text-center text-lg font-semibold" role="status">{status === 'loading-model' ? 'Loading the AI model… (first time takes a moment)' : 'Starting camera…'}</div>}
        {status === 'error' && <div className="mb-4 rounded-2xl bg-[#FF6464]/20 p-4 text-center" role="alert">{error}</div>}
        {status === 'live' && (view.cue || !view.visible) && (
          <div role="alert" className={`mx-auto mb-4 max-w-md rounded-2xl px-4 py-3 text-center text-lg font-bold ${view.cue === 'not-visible' || !view.visible ? 'bg-white/90 text-black' : 'bg-[#FF6464] text-white'}`}>
            {CUES[view.cue ?? 'not-visible'].short}
          </div>
        )}
        {status === 'live' && view.visible && !view.cue && view.reps === 0 && <div className="mx-auto mb-4 max-w-md rounded-2xl bg-[#C4F84C] px-4 py-3 text-center text-lg font-bold text-black">You're in frame. Start your first rep!</div>}
        <div className="mx-auto flex max-w-md gap-3">
          <button type="button" onClick={() => { paused.current = !paused.current; setPaused(paused.current); }} disabled={status !== 'live'} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-white/15 font-semibold disabled:opacity-40">{isPaused ? <><Play size={20} />Resume</> : <><Pause size={20} />Pause</>}</button>
          <button type="button" onClick={() => void finish()} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#C4F84C] font-semibold text-black"><Check size={20} />Finish</button>
        </div>
      </div>
    </div>
  );
}

/** Joint angles as the counter sees them, for tuning on a real device (open with ?debug=1). */
function debugText(l: Pt[] | null, v: HTMLVideoElement, f: Frame) {
  if (!l) return 'no pose';
  const a = v.videoWidth / v.videoHeight;
  const r = (x: number) => (Number.isFinite(x) ? Math.round(x) : '-');
  return [
    `side ${f.side ?? '-'} · primary ${f.angle == null ? '-' : Math.round(f.angle)}° · progress ${f.progress.toFixed(2)}`,
    `knee L ${r(angle(l[LM.lHip], l[LM.lKnee], l[LM.lAnkle], a))} R ${r(angle(l[LM.rHip], l[LM.rKnee], l[LM.rAnkle], a))}`,
    `elbow L ${r(angle(l[LM.lShoulder], l[LM.lElbow], l[LM.lWrist], a))} R ${r(angle(l[LM.rShoulder], l[LM.rElbow], l[LM.rWrist], a))}`,
  ].join('\n');
}
