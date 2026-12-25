export interface Pt { x: number; y: number; z?: number; visibility?: number }

/** BlazePose landmark indices used by the app. */
export const LM = {
  nose: 0,
  lShoulder: 11, rShoulder: 12, lElbow: 13, rElbow: 14, lWrist: 15, rWrist: 16,
  lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnkle: 27, rAnkle: 28,
} as const;

/**
 * Landmarks are normalised to the frame (x by width, y by height). Angles must be measured in
 * real proportions, so x is scaled by the aspect ratio first.
 */
const px = (p: Pt, aspect: number) => ({ x: p.x * aspect, y: p.y });

/** Angle ABC at B, in degrees (0–180). */
export function angle(a: Pt, b: Pt, c: Pt, aspect = 1): number {
  const A = px(a, aspect), B = px(b, aspect), C = px(c, aspect);
  const v1x = A.x - B.x, v1y = A.y - B.y, v2x = C.x - B.x, v2y = C.y - B.y;
  const n = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y);
  if (n === 0) return NaN;
  return (Math.acos(Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / n))) * 180) / Math.PI;
}

/** Angle of segment from→to away from vertical (0 = straight up or down), in degrees. */
export function fromVertical(from: Pt, to: Pt, aspect = 1): number {
  const A = px(from, aspect), B = px(to, aspect);
  const dx = B.x - A.x, dy = B.y - A.y;
  if (dx === 0 && dy === 0) return NaN;
  return (Math.atan2(Math.abs(dx), Math.abs(dy)) * 180) / Math.PI;
}

export const vis = (p?: Pt) => p?.visibility ?? 1;
export const meanVis = (lms: Pt[], idx: readonly number[]) => idx.reduce((s, i) => s + vis(lms[i]), 0) / idx.length;
