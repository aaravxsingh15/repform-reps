import { useEffect } from 'react';

/** Stack of open sheets, so the Android back button closes the top one first. */
const stack: (() => void)[] = [];
export function useBackHandler(active: boolean, onBack: () => void) {
  useEffect(() => {
    if (!active) return;
    stack.push(onBack);
    return () => { const i = stack.lastIndexOf(onBack); if (i >= 0) stack.splice(i, 1); };
  }, [active, onBack]);
}
export function popBackHandler() { const fn = stack.pop(); if (fn) { fn(); return true; } return false; }
