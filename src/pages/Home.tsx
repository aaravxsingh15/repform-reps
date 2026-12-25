import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Camera, Flame, ShieldCheck } from 'lucide-react';
import { Button, Card, Chip, Page, Section, Sheet, Stat } from '../components/ui';
import { ExerciseArt, Logo } from '../components/ExerciseArt';
import { EXERCISES, exerciseById } from '../lib/exercises';
import { db, localDate, streak } from '../lib/db';
import { unlockAudio } from '../lib/sound';

const TARGETS = [5, 10, 15, 20, 0];

export default function Home() {
  const nav = useNavigate();
  const [pick, setPick] = useState<string | null>(null);
  const [target, setTarget] = useState(10);
  const sessions = useLiveQuery(() => db.sessions.orderBy('startedAt').reverse().toArray(), []) ?? [];
  const today = localDate();
  const todayReps = sessions.filter((s) => s.date === today).reduce((a, s) => a + s.reps, 0);
  const days = streak(sessions.map((s) => s.date));
  const ex = pick ? exerciseById(pick) : undefined;

  return (
    <>
      <header className="safe-top mx-auto flex max-w-3xl items-center gap-2 px-4 pt-4 text-lg font-bold"><Logo />REPFORM Reps</header>
      <Page>
        <h1 className="text-3xl font-black tracking-tight">Your phone counts.<br /><span className="text-accent">You just lift.</span></h1>
        <p className="mt-2 text-muted">Prop up your phone, pick an exercise, and the camera counts every rep and checks your form.</p>
        <div className="mb-6 mt-4 grid grid-cols-3 gap-2">
          <Stat label="Reps today" value={todayReps} />
          <Stat label="Streak" value={<span className="inline-flex items-center gap-1">{days}<Flame size={16} className={days ? 'text-accent' : 'text-muted'} /></span>} sub={days === 1 ? 'day' : 'days'} />
          <Stat label="Sets logged" value={sessions.length} />
        </div>
        <Section title="Pick an exercise">
          <div className="grid grid-cols-2 gap-3">
            {EXERCISES.map((e) => (
              <button key={e.id} type="button" onClick={() => setPick(e.id)} className="flex flex-col items-start gap-2 rounded-[var(--radius-card)] border border-line bg-surface p-4 text-left transition active:scale-[0.98]">
                <span className="text-accent"><ExerciseArt id={e.id} /></span>
                <span className="font-semibold">{e.name}</span>
                <span className="text-xs text-muted">{e.view}</span>
              </button>
            ))}
          </div>
        </Section>
        <p className="flex items-start gap-2 text-sm text-muted"><ShieldCheck size={18} className="mt-0.5 shrink-0 text-accent" />The camera video is analysed on your phone and never uploaded or recorded. No account needed.</p>
        {sessions.length > 0 && <Link to="/history" className="mt-4 block text-sm text-accent">See your history →</Link>}
      </Page>
      <Sheet open={!!ex} onClose={() => setPick(null)} title={ex?.name} footer={
        <Button variant="primary" size="lg" className="w-full" onClick={() => { unlockAudio(); nav(`/go/${ex!.id}${target ? `?target=${target}` : ''}`); }}><Camera size={20} />Start camera</Button>
      }>
        {ex && (
          <>
            <Card className="p-4">
              <div className="text-sm font-semibold">Set up</div>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted">{ex.setup.map((s) => <li key={s}>{s}</li>)}</ol>
              <p className="mt-3 text-xs text-muted">Good light helps. Loose, baggy clothes make joints harder to see.</p>
            </Card>
            <div className="mt-4 text-sm text-muted">Target reps</div>
            <div className="mt-2 flex flex-wrap gap-2">{TARGETS.map((t) => <Chip key={t} active={target === t} onClick={() => setTarget(t)}>{t || 'No limit'}</Chip>)}</div>
          </>
        )}
      </Sheet>
    </>
  );
}
