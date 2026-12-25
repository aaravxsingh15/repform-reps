import { Link, useParams } from 'react-router';

const DOCS: Record<string, { title: string; body: string[] }> = {
  privacy: { title: 'Privacy policy', body: [
    'REPFORM Reps uses your camera only while a set is running, to detect body joints and count reps. Pose detection runs on your device with an on-device model (MediaPipe Pose Landmarker). Camera video is never recorded, stored or sent anywhere.',
    'Your sets (exercise, rep counts, form scores and times) are stored only on your device. Uninstalling the app or clearing site data deletes them.',
    'There are no ads, analytics, trackers or accounts. The website is hosted on Vercel, which keeps standard server logs (such as IP address and request time) for security.',
  ] },
  terms: { title: 'Terms and safety', body: [
    'REPFORM Reps is free during the public beta and provided as is, without warranty. Rep counts and form cues come from a camera view and can be wrong; they are a training aid, not medical or coaching advice.',
    'Exercise at your own risk. Warm up, use weights you can control, and stop if you feel pain. Make sure the area around you is clear, and place your phone where it cannot fall or be stepped on.',
    'If you have an injury or health condition, talk to a doctor or qualified trainer before starting a new exercise programme.',
  ] },
};

export default function Legal() {
  const { doc = '' } = useParams();
  const d = DOCS[doc] ?? DOCS.privacy;
  return (
    <main className="safe-top mx-auto max-w-2xl px-5 py-10">
      <Link to="/download" className="text-sm text-accent">← REPFORM Reps</Link>
      <h1 className="mt-4 text-3xl font-black">{d.title}</h1>
      <p className="mt-1 text-sm text-muted">Last updated 25 December 2026</p>
      {d.body.map((p) => <p key={p} className="mt-4 leading-relaxed">{p}</p>)}
    </main>
  );
}
