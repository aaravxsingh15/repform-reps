/** Public web address. Needed in the Android app, whose own origin (https://localhost) members can't open. */
const env = (import.meta.env.VITE_PUBLIC_APP_URL as string | undefined)?.replace(/\/$/, '');
const own = typeof location !== 'undefined' && /^https?:/.test(location.origin) && !/\/\/localhost(:\d+)?$/.test(location.origin) ? location.origin : '';
export const APP_URL = env || own || (typeof location !== 'undefined' ? location.origin : '');
