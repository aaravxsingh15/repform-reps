import { lazy, Suspense, useEffect } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router';
import { History as HistoryIcon, Home as HomeIcon, Settings as SettingsIcon } from 'lucide-react';
import { popBackHandler } from './lib/hooks';
import { exitApp, onNativeBack } from './lib/native';
import { UpdatePrompt } from './components/UpdatePrompt';
import Home from './pages/Home';

const Workout = lazy(() => import('./pages/Workout'));
const Summary = lazy(() => import('./pages/Summary'));
const History = lazy(() => import('./pages/History'));
const Settings = lazy(() => import('./pages/Settings'));
const Download = lazy(() => import('./pages/Download'));
const Legal = lazy(() => import('./pages/Legal'));

export default function App() {
  const loc = useLocation();
  const nav = useNavigate();
  useEffect(() => onNativeBack(() => { if (popBackHandler()) return; if (loc.pathname === '/') void exitApp(); else nav(-1); }), [loc.pathname, nav]);
  const showNav = ['/', '/history', '/settings'].includes(loc.pathname);
  return (
    <>
      {!loc.pathname.startsWith('/go/') && <UpdatePrompt />}
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/go/:id" element={<Workout />} />
          <Route path="/session/:id" element={<Summary />} />
          <Route path="/history" element={<History />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/download" element={<Download />} />
          <Route path="/legal/:doc" element={<Legal />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      {showNav && (
        <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 backdrop-blur" aria-label="Main">
          <div className="mx-auto grid h-16 max-w-3xl grid-cols-3">
            {[{ to: '/', l: 'Train', i: <HomeIcon size={22} /> }, { to: '/history', l: 'History', i: <HistoryIcon size={22} /> }, { to: '/settings', l: 'Settings', i: <SettingsIcon size={22} /> }].map((x) => (
              <NavLink key={x.to} to={x.to} end className={({ isActive }) => `relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${isActive ? 'text-text' : 'text-muted'}`}>
                {({ isActive }) => <>{x.i}<span>{x.l}</span>{isActive && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-accent" />}</>}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </>
  );
}
