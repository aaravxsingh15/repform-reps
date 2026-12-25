// Download-page screenshots with fictional demo sets. Needs `npm run preview` on port 4173.
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
const pad = (n) => String(n).padStart(2, '0');
const day = (off) => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const now = Date.now();
const rows = [];
const plan = [['squat', 15, 13, 1], ['pushup', 20, 18, 1], ['curl', 12, 12, 0], ['press', 10, 8, 1]];
for (let d = 0; d < 6; d++) plan.forEach(([ex, reps, good, part], i) => {
  if ((d + i) % 3 === 2) return;
  const t = now - d * 864e5 - i * 900e3 - 3600e3;
  rows.push({ id: `d${d}-${i}`, exerciseId: ex, startedAt: t, endedAt: t + 60e3, date: day(-d), reps: reps - d % 3, goodReps: good - d % 3, partials: part, target: reps, durations: Array.from({ length: reps - d % 3 }, (_, k) => 1500 + ((k * 137) % 600)), faults: part ? { [ex === 'squat' ? 'deeper' : ex === 'press' ? 'lockout' : 'extend-arms']: part, ...(good < reps ? { [ex === 'squat' ? 'chest-up' : ex === 'press' ? 'lean-back' : 'hips-line']: reps - good } : {}) } : {} });
});
mkdirSync('public/screenshots', { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ ...devices['Pixel 7'], locale: 'en-IN' });
await p.goto('http://localhost:4173/');
await p.getByText('Sets logged').waitFor();
await p.evaluate((rs) => new Promise((res) => { const r = indexedDB.open('repform-reps'); r.onsuccess = () => { const tx = r.result.transaction('sessions', 'readwrite'); rs.forEach((s) => tx.objectStore('sessions').put(s)); tx.oncomplete = () => { r.result.close(); res(); }; }; }), rows);
const shot = async (path, name) => { await p.goto(`http://localhost:4173${path}`); await p.waitForLoadState('networkidle'); await p.waitForTimeout(400); await p.screenshot({ path: `public/screenshots/${name}.png` }); };
await shot('/', 'home');
await shot('/session/d0-0', 'summary');
await shot('/history', 'history');
await b.close();
console.log(`screenshots done (${rows.length} demo sets)`);
