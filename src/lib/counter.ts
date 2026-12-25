import { angle, meanVis, type Pt } from './geometry';
import type { CueId, ExerciseDef, Side } from './exercises';

export type RepEvent =
  | { type: 'rep'; good: boolean; faults: CueId[]; durationMs: number; count: number }
  | { type: 'partial'; cue: CueId };

export interface Frame {
  visible: boolean;
  angle: number | null;
  /** 0 at the start position, 1 at a full rep. */
  progress: number;
  phase: 'rest' | 'moving';
  side: Side | null;
  cue: CueId | null;
  event: RepEvent | null;
}

export const MIN_VISIBILITY = 0.5;
/** A rep starts after 30% of the range, counts once 100% is reached, and finishes back below 15%. */
export const START_AT = 0.3;
export const FINISH_BELOW = 0.15;
/** Ignore impossibly fast movement (detector jitter): at least 350 ms per rep. */
export const MIN_REP_MS = 350;
const ALPHA = 0.5;
/** A fault must appear on this many frames of a rep to count, so one noisy frame doesn't flag it. */
const FAULT_FRAMES = 3;

/**
 * Rep counter: a two-state machine with hysteresis on the smoothed primary joint angle.
 * Frames where the needed joints aren't visible pause counting instead of guessing.
 */
export class RepCounter {
  reps = 0;
  goodReps = 0;
  partials = 0;
  durations: number[] = [];
  faultCounts: Partial<Record<CueId, number>> = {};
  private phase: 'rest' | 'moving' = 'rest';
  private smooth: number | null = null;
  private side: Side | null = null;
  private reached = false;
  private repStart = 0;
  private faultFrames = new Map<CueId, number>();
  private lastCue: CueId | null = null;
  private lastCueAt = 0;

  constructor(readonly ex: ExerciseDef) {}

  private pickSide(lms: Pt[]): Side | null {
    const l = meanVis(lms, this.ex.required.L), r = meanVis(lms, this.ex.required.R);
    // Sticky: only switch sides when the other one is clearly better.
    if (this.side === 'L' && l >= MIN_VISIBILITY && r < l + 0.15) return 'L';
    if (this.side === 'R' && r >= MIN_VISIBILITY && l < r + 0.15) return 'R';
    const best: Side = l >= r ? 'L' : 'R';
    return Math.max(l, r) >= MIN_VISIBILITY ? best : null;
  }

  update(lms: Pt[] | null | undefined, t: number, aspect: number): Frame {
    const base = { event: null as RepEvent | null };
    const side = lms && lms.length >= 33 ? this.pickSide(lms) : null;
    if (!lms || !side) {
      return { ...base, visible: false, angle: null, progress: 0, phase: this.phase, side: null, cue: 'not-visible' };
    }
    this.side = side;
    const [a, b, c] = this.ex.joint[side];
    const raw = angle(lms[a], lms[b], lms[c], aspect);
    if (!Number.isFinite(raw)) return { ...base, visible: false, angle: null, progress: 0, phase: this.phase, side, cue: 'not-visible' };
    this.smooth = this.smooth == null ? raw : this.smooth + ALPHA * (raw - this.smooth);
    const ang = this.smooth;
    const { rest, target } = this.ex;
    const progress = (rest - ang) / (rest - target);
    let event: RepEvent | null = null;
    let cue: CueId | null = null;

    if (this.phase === 'rest') {
      if (progress > START_AT) { this.phase = 'moving'; this.reached = false; this.repStart = t; this.faultFrames.clear(); }
    }
    if (this.phase === 'moving') {
      if (progress >= 1) this.reached = true;
      for (const ch of this.ex.checks) {
        if (ch.fault(lms, side, aspect, progress)) this.faultFrames.set(ch.cue, (this.faultFrames.get(ch.cue) ?? 0) + 1);
      }
      if (progress < FINISH_BELOW) {
        this.phase = 'rest';
        const dur = t - this.repStart;
        if (this.reached && dur >= MIN_REP_MS) {
          const faults = [...this.faultFrames].filter(([, n]) => n >= FAULT_FRAMES).map(([k]) => k);
          this.reps++; if (!faults.length) this.goodReps++;
          for (const f of faults) this.faultCounts[f] = (this.faultCounts[f] ?? 0) + 1;
          this.durations.push(dur);
          event = { type: 'rep', good: !faults.length, faults, durationMs: dur, count: this.reps };
          cue = faults[0] ?? null;
        } else if (!this.reached) {
          this.partials++;
          this.faultCounts[this.ex.partialCue] = (this.faultCounts[this.ex.partialCue] ?? 0) + 1;
          event = { type: 'partial', cue: this.ex.partialCue };
          cue = this.ex.partialCue;
        }
      }
    }
    if (cue) { this.lastCue = cue; this.lastCueAt = t; }
    // Keep the last cue on screen for 2.5 s so it can be read.
    const shown = cue ?? (this.lastCue && t - this.lastCueAt < 2500 ? this.lastCue : null);
    return { visible: true, angle: ang, progress: Math.max(0, Math.min(1.2, progress)), phase: this.phase, side, cue: shown, event };
  }
}
