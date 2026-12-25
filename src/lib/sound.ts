let ctx: AudioContext | null = null;
/** Must be called from a tap so mobile browsers allow audio later. */
export function unlockAudio() {
  try { ctx ??= new AudioContext(); void ctx.resume(); } catch { /* no audio */ }
  try { if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch { /* no speech */ }
}
export function beep(kind: 'good' | 'warn' | 'done') {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = kind === 'good' ? 880 : kind === 'warn' ? 260 : 660;
  g.gain.setValueAtTime(0.18, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (kind === 'warn' ? 0.35 : 0.15));
  o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.4);
}
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
export function say(text: string) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.rate = 1.1; u.lang = 'en-IN';
  speechSynthesis.speak(u);
}
export const vibrate = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* unsupported */ } };
