/** Simple original stick-figure line art for each exercise. */
const ART: Record<string, string> = {
  squat: 'M30 10a5 5 0 1 0 0.1 0M30 16l-4 16M26 32l12 4M38 36l-6 14M26 32l-2 18M28 20l12 2',
  pushup: 'M10 30a4 4 0 1 0 0.1 0M14 32l30 6M44 38l10 2M18 33l-2 12M16 45l6 0',
  curl: 'M30 8a5 5 0 1 0 0.1 0M30 14v20M30 34l-5 18M30 34l5 18M30 18l-2 12M28 30l8-8M36 22l3-1',
  press: 'M30 12a5 5 0 1 0 0.1 0M30 18v18M30 36l-5 16M30 36l5 16M30 20l-6-8M24 12l0-8M30 20l6-8M36 12l0-8M20 4h20',
};
export function ExerciseArt({ id, size = 56 }: { id: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" fill="none" aria-hidden="true">
      <path d={ART[id] ?? ART.squat} stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function Logo({ size = 28 }: { size?: number }) {
  return <img src="/favicon.svg" width={size} height={size} alt="" className="rounded-lg" />;
}
