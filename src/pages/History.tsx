import { useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { History as HistoryIcon, Trash2 } from 'lucide-react';
import { Card, Confirm, Empty, Header, IconButton, Page, Section } from '../components/ui';
import { ExerciseArt } from '../components/ExerciseArt';
import { EXERCISES, exerciseById } from '../lib/exercises';
import { db, formScore } from '../lib/db';

export default function History() {
  const sessions = useLiveQuery(() => db.sessions.orderBy('startedAt').reverse().toArray(), []) ?? [];
  const [del, setDel] = useState<string | null>(null);
  const byDate = new Map<string, typeof sessions>();
  for (const s of sessions) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);
  return (
    <>
      <Header title="History" />
      <Page>
        {sessions.length === 0 ? <Empty icon={<HistoryIcon />} title="No sets yet" body="Your counted sets will appear here." /> : (
          <>
            <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {EXERCISES.map((e) => { const ss = sessions.filter((s) => s.exerciseId === e.id); return (
                <Card key={e.id} className="p-3"><div className="flex items-center gap-2 text-sm font-semibold"><span className="text-accent"><ExerciseArt id={e.id} size={28} /></span>{e.name}</div>
                  <div className="tnum mt-1 text-2xl font-black">{ss.reduce((a, s) => a + s.reps, 0)}</div><div className="text-xs text-muted">total reps · best set {ss.length ? Math.max(...ss.map((s) => s.reps)) : 0}</div></Card>
              ); })}
            </div>
            {[...byDate].map(([d, ss]) => (
              <Section key={d} title={new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}>
                <Card className="divide-y divide-line">{ss.map((s) => (
                  <div key={s.id} className="flex items-center gap-2 p-3">
                    <Link to={`/session/${s.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="text-accent"><ExerciseArt id={s.exerciseId} size={32} /></span>
                      <div className="min-w-0 flex-1"><div className="font-medium">{exerciseById(s.exerciseId)?.name}</div><div className="text-xs text-muted">{new Date(s.startedAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })} · form {formScore(s)}%</div></div>
                      <div className="tnum text-xl font-black">{s.reps}</div>
                    </Link>
                    <IconButton label="Delete set" onClick={() => setDel(s.id)}><Trash2 size={18} /></IconButton>
                  </div>
                ))}</Card>
              </Section>
            ))}
          </>
        )}
      </Page>
      <Confirm open={!!del} danger title="Delete this set?" confirmLabel="Delete" onClose={() => setDel(null)} onConfirm={() => { if (del) void db.sessions.delete(del); }} />
    </>
  );
}
