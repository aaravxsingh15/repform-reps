import { describe, expect, it } from 'vitest';
import { angle, fromVertical, LM, type Pt } from './geometry';
import { RepCounter, type RepEvent } from './counter';
import { exerciseById } from './exercises';

const rad = (d: number) => (d * Math.PI) / 180;
const blank = (v = 0.95): Pt[] => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: v }));
const put = (l: Pt[], i: number, x: number, y: number) => { l[i] = { ...l[i], x, y }; };

/** Side-view squat pose with the given knee angle and torso lean (left side visible, right side hidden). */
function squatPose(knee: number, lean = 20, hiddenRight = true): Pt[] {
  const l = blank();
  const a = rad((180 - knee) / 2), s = 0.2;
  const ankle = { x: 0.5, y: 0.9 };
  const kn = { x: ankle.x + s * Math.sin(a), y: ankle.y - s * Math.cos(a) };
  const hip = { x: kn.x - s * Math.sin(a), y: kn.y - s * Math.cos(a) };
  const sh = { x: hip.x + 0.25 * Math.sin(rad(lean)), y: hip.y - 0.25 * Math.cos(rad(lean)) };
  put(l, LM.lAnkle, ankle.x, ankle.y); put(l, LM.lKnee, kn.x, kn.y); put(l, LM.lHip, hip.x, hip.y); put(l, LM.lShoulder, sh.x, sh.y);
  if (hiddenRight) for (const i of [LM.rShoulder, LM.rHip, LM.rKnee, LM.rAnkle, LM.rElbow, LM.rWrist]) l[i] = { ...l[i], visibility: 0.1 };
  return l;
}
/** Arm pose: elbow angle, with the upper arm swung `swing` degrees forward from the torso. */
function armPose(elbow: number, swing = 5): Pt[] {
  const l = blank();
  const sh = { x: 0.5, y: 0.3 }, hip = { x: 0.5, y: 0.6 };
  const u = 0.15, up = rad(swing);
  const el = { x: sh.x + u * Math.sin(up), y: sh.y + u * Math.cos(up) };
  const fa = up + rad(180 - elbow); // forearm direction rotated forward from the upper-arm line
  const wr = { x: el.x + u * Math.sin(fa), y: el.y + u * Math.cos(fa) };
  put(l, LM.lShoulder, sh.x, sh.y); put(l, LM.lHip, hip.x, hip.y); put(l, LM.lElbow, el.x, el.y); put(l, LM.lWrist, wr.x, wr.y);
  for (const i of [LM.rShoulder, LM.rHip, LM.rElbow, LM.rWrist, LM.rKnee, LM.rAnkle]) l[i] = { ...l[i], visibility: 0.1 };
  return l;
}
/** Horizontal push-up body; `sag` drops the hip below the shoulder-ankle line. */
function pushPose(elbow: number, sag = 0): Pt[] {
  const l = armPose(elbow, 0);
  put(l, LM.lShoulder, 0.5, 0.3); put(l, LM.lHip, 0.75, 0.3 + sag); put(l, LM.lAnkle, 1.0, 0.3);
  return l;
}

/** Runs a smooth rep cycle (rest → target → rest) through the counter at 30 fps. */
function cycle(c: RepCounter, pose: (a: number) => Pt[], from: number, to: number, t0: number, ms = 1500) {
  const events: RepEvent[] = []; const n = Math.round(ms / 33);
  for (let i = 0; i <= n; i++) {
    const a = from + (to - from) * (1 - Math.cos((2 * Math.PI * i) / n)) / 2;
    const f = c.update(pose(a), t0 + i * 33, 1);
    if (f.event) events.push(f.event);
  }
  for (let i = 1; i <= 10; i++) c.update(pose(from), t0 + ms + i * 33, 1); // hold at rest
  return { events, t: t0 + ms + 400 };
}

describe('geometry', () => {
  it('measures joint angles in real proportions', () => {
    expect(angle({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 })).toBeCloseTo(90);
    // On a 16:9 frame, normalised (0.5,0)->(0,0)->(0,0.5) is not a right angle in pixels... but it is at aspect 1.
    expect(angle({ x: 0.5, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0.5 }, 16 / 9)).toBeCloseTo(90);
    expect(angle({ x: 1, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, 2)).toBeCloseTo(26.57, 1);
    expect(fromVertical({ x: 0, y: 1 }, { x: 0, y: 0 })).toBeCloseTo(0);
    expect(fromVertical({ x: 0, y: 1 }, { x: 1, y: 0 })).toBeCloseTo(45);
  });
  it('builds test poses with the intended angles', () => {
    const p = squatPose(100); expect(angle(p[LM.lHip], p[LM.lKnee], p[LM.lAnkle])).toBeCloseTo(100);
    const a = armPose(60); expect(angle(a[LM.lShoulder], a[LM.lElbow], a[LM.lWrist])).toBeCloseTo(60);
  });
});

describe('squat counter', () => {
  const ex = exerciseById('squat')!;
  it('counts full reps and ignores standing still', () => {
    const c = new RepCounter(ex); let t = 0;
    for (let i = 0; i < 60; i++) c.update(squatPose(170), (t += 33), 1);
    expect(c.reps).toBe(0);
    for (let r = 0; r < 5; r++) t = cycle(c, squatPose, 170, 85, t).t;
    expect(c.reps).toBe(5); expect(c.goodReps).toBe(5); expect(c.partials).toBe(0);
    expect(c.durations.every((d) => d > 700 && d < 1500)).toBe(true);
  });
  it('rejects half reps with a "go deeper" cue', () => {
    const c = new RepCounter(ex);
    const { events } = cycle(c, squatPose, 170, 130, 0);
    expect(c.reps).toBe(0); expect(c.partials).toBe(1);
    expect(events).toEqual([{ type: 'partial', cue: 'deeper' }]);
  });
  it('counts but flags a rep with excessive forward lean', () => {
    const c = new RepCounter(ex);
    const { events } = cycle(c, (k) => squatPose(k, 65), 170, 85, 0);
    expect(c.reps).toBe(1); expect(c.goodReps).toBe(0);
    expect(events[0]).toMatchObject({ type: 'rep', good: false, faults: ['chest-up'] });
  });
  it('pauses when the body leaves the frame, without counting', () => {
    const c = new RepCounter(ex);
    const hidden = blank(0.1);
    let f = c.update(hidden, 0, 1);
    expect(f.visible).toBe(false); expect(f.cue).toBe('not-visible');
    f = c.update(null, 33, 1); expect(f.visible).toBe(false);
    cycle(c, squatPose, 170, 85, 100);
    expect(c.reps).toBe(1);
  });
  it('ignores jitter that is too fast to be a rep', () => {
    const c = new RepCounter(ex);
    cycle(c, squatPose, 170, 85, 0, 200);
    expect(c.reps).toBe(0);
  });
  it('does not double count while hovering at the bottom', () => {
    const c = new RepCounter(ex); let t = 0;
    for (const k of [170, 150, 120, 90, 95, 88, 96, 90, 120, 150, 170, 170, 170]) for (let i = 0; i < 4; i++) c.update(squatPose(k), (t += 33), 1);
    expect(c.reps).toBe(1);
  });
});

describe('arm exercises', () => {
  it('curl: counts full curls, flags elbow swing, rejects half curls', () => {
    const c = new RepCounter(exerciseById('curl')!); let t = 0;
    t = cycle(c, (e) => armPose(e), 165, 45, t).t;
    t = cycle(c, (e) => armPose(e, 50), 165, 45, t).t;
    const half = cycle(c, (e) => armPose(e), 165, 100, t);
    expect(c.reps).toBe(2); expect(c.goodReps).toBe(1);
    expect(c.faultCounts['elbow-pinned']).toBe(1);
    expect(half.events).toEqual([{ type: 'partial', cue: 'full-curl' }]);
  });
  it('press: rest is bent, the rep is the lockout', () => {
    const c = new RepCounter(exerciseById('press')!); let t = 0;
    t = cycle(c, (e) => armPose(e), 75, 170, t).t;
    cycle(c, (e) => armPose(e), 75, 130, t);
    expect(c.reps).toBe(1); expect(c.partials).toBe(1); expect(c.faultCounts.lockout).toBe(1);
  });
  it('push-up: flags sagging hips', () => {
    const c = new RepCounter(exerciseById('pushup')!); let t = 0;
    t = cycle(c, (e) => pushPose(e), 170, 80, t).t;
    cycle(c, (e) => pushPose(e, 0.12), 170, 80, t);
    expect(c.reps).toBe(2); expect(c.goodReps).toBe(1); expect(c.faultCounts['hips-line']).toBe(1);
  });
});

import { formScore, streak } from './db';
describe('stats', () => {
  it('streak counts back from today or yesterday', () => {
    expect(streak(['2026-12-25', '2026-12-24', '2026-12-22'], '2026-12-25')).toBe(2);
    expect(streak(['2026-12-24', '2026-12-23'], '2026-12-25')).toBe(2);
    expect(streak(['2026-12-20'], '2026-12-25')).toBe(0);
  });
  it('form score counts partial reps as attempts', () => {
    expect(formScore({ reps: 8, goodReps: 6, partials: 2 })).toBe(60);
    expect(formScore({ reps: 0, goodReps: 0, partials: 0 })).toBe(0);
  });
});
