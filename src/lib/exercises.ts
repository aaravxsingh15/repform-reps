import { angle, fromVertical, LM, type Pt } from './geometry';

export type Side = 'L' | 'R';
export type CueId = 'not-visible' | 'deeper' | 'chest-up' | 'hips-line' | 'full-curl' | 'elbow-pinned' | 'lockout' | 'lean-back' | 'extend-arms';

export const CUES: Record<CueId, { short: string; tip: string }> = {
  'not-visible': { short: 'Step back so your whole body is in view', tip: 'Place the phone 2–3 m away, side-on, at hip height.' },
  deeper: { short: 'Go deeper', tip: 'Sit back until your thighs are about parallel to the floor. Partial reps are not counted.' },
  'chest-up': { short: 'Keep your chest up', tip: 'Your torso leaned forward a lot. Brace your core and keep your chest proud.' },
  'hips-line': { short: 'Keep your hips in line', tip: 'Hold a straight line from shoulders to ankles; don\'t let your hips sag or pike.' },
  'full-curl': { short: 'Curl all the way up', tip: 'Bring the weight up until your forearm is close to your upper arm.' },
  'elbow-pinned': { short: 'Keep your elbow pinned', tip: 'Your elbow swung forward. Keep the upper arm still at your side.' },
  lockout: { short: 'Lock out overhead', tip: 'Press until your arms are straight above your head.' },
  'lean-back': { short: 'Don\'t lean back', tip: 'Squeeze your glutes and keep your ribs down while pressing.' },
  'extend-arms': { short: 'Go lower', tip: 'Lower until your elbows reach about 90 degrees.' },
};

export interface FormCheck {
  cue: CueId;
  /** True when the frame shows the fault. Only checked while a rep is in progress. */
  fault: (lms: Pt[], side: Side, aspect: number, progress: number) => boolean;
}

export interface ExerciseDef {
  id: string;
  name: string;
  view: string;
  setup: string[];
  /** Landmarks [a, b, c] for the primary angle at b, per side. */
  joint: Record<Side, [number, number, number]>;
  /** Landmarks that must be visible to trust the frame, per side. */
  required: Record<Side, number[]>;
  /** Angle at the start/finish position, and the angle a full rep must reach. */
  rest: number;
  target: number;
  /** Cue when a rep was started but did not reach the target. */
  partialCue: CueId;
  checks: FormCheck[];
}

const side = <T,>(s: Side, l: T, r: T) => (s === 'L' ? l : r);
const S = (s: Side) => side(s, LM.lShoulder, LM.rShoulder);
const E = (s: Side) => side(s, LM.lElbow, LM.rElbow);
const W = (s: Side) => side(s, LM.lWrist, LM.rWrist);
const H = (s: Side) => side(s, LM.lHip, LM.rHip);
const K = (s: Side) => side(s, LM.lKnee, LM.rKnee);
const A = (s: Side) => side(s, LM.lAnkle, LM.rAnkle);
const both = (f: (s: Side) => number[]) => ({ L: f('L'), R: f('R') });
const tri = (f: (s: Side) => [number, number, number]) => ({ L: f('L'), R: f('R') });

export const EXERCISES: ExerciseDef[] = [
  {
    id: 'squat', name: 'Squat', view: 'Side view, full body',
    setup: ['Stand side-on to the phone, 2–3 m away.', 'Your head and feet must both be in the frame.', 'Stand tall to start, then squat.'],
    joint: tri((s) => [H(s), K(s), A(s)]), required: both((s) => [S(s), H(s), K(s), A(s)]),
    rest: 165, target: 100, partialCue: 'deeper',
    checks: [{ cue: 'chest-up', fault: (l, s, a, p) => p > 0.7 && fromVertical(l[H(s)], l[S(s)], a) > 55 }],
  },
  {
    id: 'pushup', name: 'Push-up', view: 'Side view, full body',
    setup: ['Put the phone on the floor, side-on, 1.5–2 m away.', 'Your whole body, head to feet, must be in the frame.', 'Start at the top with arms straight.'],
    joint: tri((s) => [S(s), E(s), W(s)]), required: both((s) => [S(s), E(s), W(s), H(s), A(s)]),
    rest: 160, target: 95, partialCue: 'extend-arms',
    checks: [{ cue: 'hips-line', fault: (l, s, a) => angle(l[S(s)], l[H(s)], l[A(s)], a) < 150 }],
  },
  {
    id: 'curl', name: 'Bicep curl', view: 'Side view, upper body',
    setup: ['Stand side-on to the phone, 1.5–2 m away.', 'Your shoulder, elbow, wrist and hip must be in the frame.', 'Start with the arm straight down.'],
    joint: tri((s) => [S(s), E(s), W(s)]), required: both((s) => [S(s), E(s), W(s), H(s)]),
    rest: 150, target: 60, partialCue: 'full-curl',
    checks: [{ cue: 'elbow-pinned', fault: (l, s, a) => angle(l[H(s)], l[S(s)], l[E(s)], a) > 35 }],
  },
  {
    id: 'press', name: 'Overhead press', view: 'Side view, upper body',
    setup: ['Stand side-on to the phone, 2 m away.', 'Your hands must stay in the frame when pressed overhead.', 'Start with the weight at your shoulders.'],
    joint: tri((s) => [S(s), E(s), W(s)]), required: both((s) => [S(s), E(s), W(s), H(s)]),
    rest: 85, target: 155, partialCue: 'lockout',
    checks: [{ cue: 'lean-back', fault: (l, s, a, p) => p > 0.5 && fromVertical(l[H(s)], l[S(s)], a) > 20 }],
  },
];
export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id);
