import Dexie, { type Table } from 'dexie';
import type { CueId } from './exercises';

export interface Session {
  id: string;
  exerciseId: string;
  startedAt: number;
  endedAt: number;
  date: string;
  reps: number;
  goodReps: number;
  partials: number;
  target: number | null;
  durations: number[];
  faults: Partial<Record<CueId, number>>;
}
export interface Settings { id: 'settings'; voice: boolean; beep: boolean; facing: 'user' | 'environment'; skeleton: boolean }
export const DEFAULT_SETTINGS: Settings = { id: 'settings', voice: true, beep: true, facing: 'user', skeleton: true };

class RepsDB extends Dexie {
  sessions!: Table<Session, string>;
  settings!: Table<Settings, string>;
  constructor() {
    super('repform-reps');
    this.version(1).stores({ sessions: 'id, exerciseId, date, startedAt', settings: 'id' });
  }
}
export const db = new RepsDB();
export async function getSettings(): Promise<Settings> { return { ...DEFAULT_SETTINGS, ...((await db.settings.get('settings')) ?? {}) }; }
export async function saveSettings(p: Partial<Settings>) { await db.settings.put({ ...(await getSettings()), ...p, id: 'settings' }); }

const pad = (n: number) => String(n).padStart(2, '0');
export const localDate = (t: number | Date = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const uid = () => crypto.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;

/** Consecutive days (ending today or yesterday) with at least one session. */
export function streak(dates: string[], today = localDate()) {
  const set = new Set(dates);
  const d = new Date(`${today}T12:00:00`);
  if (!set.has(today)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(localDate(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export const formScore = (s: Pick<Session, 'reps' | 'goodReps' | 'partials'>) => {
  const attempts = s.reps + s.partials;
  return attempts ? Math.round((s.goodReps / attempts) * 100) : 0;
};
export const avgSec = (d: number[]) => (d.length ? d.reduce((a, b) => a + b, 0) / d.length / 1000 : 0);
