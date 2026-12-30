import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AppShell } from '../components/layout/AppShell';
import { Spinner } from '../components/ui/Spinner';
import { useIdentity } from '../features/identity/IdentityProvider';
import { GamePage } from '../pages/GamePage';
import { JoinPage } from '../pages/JoinPage';
import { LandingPage } from '../pages/LandingPage';
import { LeaderboardPage } from '../pages/LeaderboardPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { PlayPage } from '../pages/PlayPage';
import { ProfilePage } from '../pages/ProfilePage';
import { RoomPage } from '../pages/RoomPage';
import { SettingsPage } from '../pages/SettingsPage';

/** Pages that need a player. The landing page handles setup and errors. */
function RequirePlayer({ children }: { children: ReactNode }) {
  const { state } = useIdentity();
  if (state.status === 'loading') return <Spinner label="Restoring your session…" />;
  if (state.status !== 'ready') return <Navigate to="/" replace />;
  return children;
}

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<LandingPage />} />
        <Route path="play" element={<RequirePlayer><PlayPage /></RequirePlayer>} />
        <Route path="settings" element={<RequirePlayer><SettingsPage /></RequirePlayer>} />
        <Route path="games/:gameId" element={<RequirePlayer><GamePage /></RequirePlayer>} />
        <Route path="profile" element={<RequirePlayer><ProfilePage /></RequirePlayer>} />
        <Route path="leaderboard" element={<RequirePlayer><LeaderboardPage /></RequirePlayer>} />
        <Route path="join/:code" element={<JoinPage />} />
        <Route path="room/:roomId" element={<RequirePlayer><RoomPage /></RequirePlayer>} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
