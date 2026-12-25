import { useNavigate, useParams } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, RotateCcw, Share2, AlertTriangle } from 'lucide-react';
import { Button, Card, Header, Page, Section, Stat } from '../components/ui';
import { ExerciseArt } from '../components/ExerciseArt';
import { CUES, exerciseById, type CueId } from '../lib/exercises';
import { avgSec, db, formScore, type Session } from '../lib/db';
import { saveFile, isNative } from '../lib/native';
import { unlockAudio } from '../lib/sound';

async function shareImage(s: Session) {
  const ex = exerciseById(s.exerciseId)!;
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1080;
  const g = c.getContext('2d')!;
  g.fillStyle = '#080909'; g.fillRect(0, 0, 1080, 1080);
  const grd = g.createRadialGradient(900, 1000, 50, 900, 1000, 700); grd.addColorStop(0, 'rgba(196,248,76,0.25)'); grd.addColorStop(1, 'rgba(196,248,76,0)'); g.fillStyle = grd; g.fillRect(0, 0, 1080, 1080);
  g.fillStyle = '#C4F84C'; g.font = '700 40px system-ui, sans-serif'; g.fillText(ex.name.toUpperCase(), 90, 150);
  g.fillStyle = '#F5F7F6'; g.font = '900 320px system-ui, sans-serif'; g.fillText(String(s.reps), 80, 470);
  g.fillStyle = '#9CA3A0'; g.font = '600 56px system-ui, sans-serif'; g.fillText('reps, counted by AI', 92, 560);
  const stats: [string, string][] = [['Form score', `${formScore(s)}%`], ['Good reps', String(s.goodReps)], ['Avg rep', `${avgSec(s.durations).toFixed(1)}s`]];
  stats.forEach(([k, v], i) => { g.fillStyle = '#9CA3A0'; g.font = '500 36px system-ui'; g.fillText(k, 90 + i * 320, 720); g.fillStyle = '#F5F7F6'; g.font = '800 80px system-ui'; g.fillText(v, 90 + i * 320, 810); });
  g.fillStyle = '#C4F84C'; g.font = '800 40px system-ui'; g.fillText('REPFORM Reps', 90, 990);
  g.fillStyle = '#9CA3A0'; g.font = '500 32px system-ui'; g.fillText(new Date(s.startedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), 760, 990);
  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
  const file = new File([blob], `repform-reps-${s.exerciseId}.png`, { type: 'image/png' });
  if (!isNative() && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `${s.reps} ${ex.name.toLowerCase()} reps, counted by REPFORM Reps` }).catch(() => undefined);
  else await saveFile(file.name, blob, 'Share your set');
}

export default function Summary() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const s = useLiveQuery(() => db.sessions.get(id), [id]);
  if (s === undefined) return null;
  const ex = exerciseById(s.exerciseId);
  if (!ex) return <Page><p>Session not found.</p></Page>;
  const score = formScore(s);
  const faults = (Object.entries(s.faults) as [CueId, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const fastest = s.durations.length ? Math.min(...s.durations) / 1000 : 0;
  return (
    <>
      <Header title="Set complete" back="/" />
      <Page>
        <Card className="flex items-center gap-4 p-5">
          <span className="text-accent"><ExerciseArt id={ex.id} size={64} /></span>
          <div className="flex-1"><div className="text-sm text-muted">{ex.name}</div><div className="tnum text-6xl font-black leading-none">{s.reps}</div><div className="text-sm text-muted">reps{s.target ? ` of ${s.target}` : ''}</div></div>
          <div className="text-center"><div className={`tnum text-3xl font-black ${score >= 80 ? 'text-accent' : score >= 50 ? 'text-amber-500' : 'text-danger'}`}>{score}%</div><div className="text-xs text-muted">form score</div></div>
        </Card>
        <div className="mb-6 mt-3 grid grid-cols-3 gap-2">
          <Stat label="Good form" value={s.goodReps} />
          <Stat label="Not counted" value={s.partials} />
          <Stat label="Avg rep time" value={`${avgSec(s.durations).toFixed(1)}s`} sub={fastest ? `fastest ${fastest.toFixed(1)}s` : undefined} />
        </div>
        <Section title="Form feedback">
          {faults.length === 0 ? (
            <Card className="flex items-center gap-3 p-4"><CheckCircle2 className="text-accent" /><div className="text-sm">Clean set. Every rep hit full range with no form issues detected.</div></Card>
          ) : (
            <Card className="divide-y divide-line">{faults.map(([k, n]) => (
              <div key={k} className="flex gap-3 p-4"><AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-500" /><div><div className="font-semibold">{CUES[k].short} <span className="font-normal text-muted">· {n}×</span></div><p className="text-sm text-muted">{CUES[k].tip}</p></div></div>
            ))}</Card>
          )}
          <p className="mt-2 text-xs text-muted">Feedback is based on joint angles seen by the camera from one side. It's a guide, not a coach's eye.</p>
        </Section>
        <div className="grid gap-2">
          <Button variant="primary" size="lg" onClick={() => { unlockAudio(); nav(`/go/${ex.id}${s.target ? `?target=${s.target}` : ''}`, { replace: true }); }}><RotateCcw size={18} />Another set</Button>
          <Button onClick={() => void shareImage(s)}><Share2 size={18} />Share result image</Button>
          <Button variant="ghost" onClick={() => nav('/', { replace: true })}>Done</Button>
        </div>
      </Page>
    </>
  );
}
