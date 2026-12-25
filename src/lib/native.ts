import { Capacitor } from '@capacitor/core';

export const isNative = () => Capacitor.isNativePlatform();

const toBase64 = (blob: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] ?? ''); r.onerror = () => rej(r.error); r.readAsDataURL(blob);
});

/**
 * Saves or shares a file. Browsers download it. The Android app's WebView can't download blobs,
 * so there the file is written to the app cache and handed to the share sheet (Drive, WhatsApp, Files…).
 */
export async function saveFile(name: string, blob: Blob, title = name): Promise<void> {
  if (isNative()) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: name, data: await toBase64(blob), directory: Directory.Cache });
    await Share.share({ title, files: [uri], dialogTitle: title }).catch(() => undefined);
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Android hardware back button. Returns a cleanup function. */
export function onNativeBack(handler: () => void): () => void {
  if (!isNative()) return () => undefined;
  let remove: (() => void) | undefined; let gone = false;
  void import('@capacitor/app').then(({ App }) => App.addListener('backButton', handler)).then((h) => { if (gone) void h.remove(); else remove = () => void h.remove(); });
  return () => { gone = true; remove?.(); };
}
export async function exitApp() { if (isNative()) (await import('@capacitor/app')).App.exitApp(); }
