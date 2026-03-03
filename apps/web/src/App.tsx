import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { trpc, createTRPCClient } from './lib/trpc';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { AuthCallback } from './components/auth/AuthCallback';
import { QuestBoardPage } from './pages/QuestBoardPage';
import { QuestDetailPage } from './pages/QuestDetailPage';
import { PlayerProfilePage } from './pages/PlayerProfilePage';
import { SeasonHistoryPage } from './pages/SeasonHistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { SoundProvider } from './providers/SoundProvider';
import { GameEffectsProvider } from './providers/GameEffectsProvider';

export default function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1 },
        },
      }),
  );
  const [trpcClient] = useState(() => createTRPCClient());

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <SoundProvider>
          <GameEffectsProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route element={<ProtectedRoute />}>
                  <Route element={<AppLayout />}>
                    <Route index element={<Navigate to="/quests" replace />} />
                    <Route path="/quests" element={<QuestBoardPage />} />
                    <Route path="/quests/:id" element={<QuestDetailPage />} />
                    <Route path="/profile" element={<PlayerProfilePage />} />
                    <Route path="/seasons" element={<SeasonHistoryPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                  </Route>
                </Route>
              </Routes>
            </BrowserRouter>
          </GameEffectsProvider>
        </SoundProvider>
        <Toaster
          theme="dark"
          toastOptions={{
            style: {
              background: '#1A0F0A',
              border: '1px solid #C89A3C33',
              color: '#F4E4C1',
            },
          }}
        />
      </QueryClientProvider>
    </trpc.Provider>
  );
}
