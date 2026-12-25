import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from './ui';
import { isNative } from '../lib/native';

export function UpdatePrompt() {
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({ immediate: !isNative() });
  if (!needRefresh || isNative()) return null;
  return (
    <div className="fixed inset-x-3 top-3 z-[60] mx-auto max-w-md rounded-2xl border border-line bg-elevated p-3 shadow-xl" style={{ marginTop: 'env(safe-area-inset-top)' }}>
      <div className="text-sm font-semibold">Update available</div>
      <div className="mt-0.5 text-xs text-muted">Your data stays on this device. Reload to get the latest version.</div>
      <div className="mt-2 flex gap-2"><Button size="sm" onClick={() => setNeedRefresh(false)}>Later</Button><Button size="sm" variant="primary" onClick={() => void updateServiceWorker(true)}>Update now</Button></div>
    </div>
  );
}
