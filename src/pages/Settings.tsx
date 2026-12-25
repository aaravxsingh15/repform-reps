import { useState } from 'react';
import { Link } from 'react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { Button, Card, Confirm, Header, Page, Section, Segmented, Toggle } from '../components/ui';
import { db, DEFAULT_SETTINGS, saveSettings } from '../lib/db';
import { canSpeak } from '../lib/sound';

export default function Settings() {
  const s = useLiveQuery(() => db.settings.get('settings'), []) ?? DEFAULT_SETTINGS;
  const [wipe, setWipe] = useState(false);
  return (
    <>
      <Header title="Settings" />
      <Page>
        <Section title="During a set">
          <Card className="px-4">
            <Toggle checked={s.voice} onChange={(v) => void saveSettings({ voice: v })} label="Count out loud" desc={canSpeak() ? 'Says each rep number and form cues.' : 'Not supported in this browser or app; beeps still work.'} />
            <Toggle checked={s.beep} onChange={(v) => void saveSettings({ beep: v })} label="Beeps" desc="High beep for a good rep, low beep for a form issue." />
            <Toggle checked={s.skeleton} onChange={(v) => void saveSettings({ skeleton: v })} label="Show skeleton" desc="Draw the detected joints over the camera." />
            <div className="py-3"><div className="mb-2 text-[15px]">Camera</div><Segmented value={s.facing} onChange={(f) => void saveSettings({ facing: f })} options={[{ value: 'user', label: 'Front (selfie)' }, { value: 'environment', label: 'Back' }]} /></div>
          </Card>
        </Section>
        <Section title="Privacy">
          <Card className="p-4 text-sm text-muted">Pose detection runs entirely on this device using an on-device AI model. Camera video is never recorded, stored or uploaded. Your sets are saved only on this device.</Card>
        </Section>
        <Section title="App">
          <Card className="divide-y divide-line">
            <Link to="/download" className="block p-4">Install the app (Android, iPhone)</Link>
            <Link to="/legal/privacy" className="block p-4">Privacy policy</Link>
            <Link to="/legal/terms" className="block p-4">Terms and safety</Link>
          </Card>
          <Button variant="danger" className="mt-4 w-full" onClick={() => setWipe(true)}>Delete all my sets</Button>
          <p className="mt-6 text-center text-xs text-muted">REPFORM Reps v{__APP_VERSION__} · Pose model: MediaPipe Pose Landmarker (Apache 2.0)</p>
        </Section>
      </Page>
      <Confirm open={wipe} danger title="Delete all sets?" body="This removes your whole history from this device." confirmLabel="Delete all" onClose={() => setWipe(false)} onConfirm={() => void db.sessions.clear()} />
    </>
  );
}
