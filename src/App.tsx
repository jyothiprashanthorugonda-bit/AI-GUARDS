import { AppShell } from './components/AppShell';
import { AppProvider, useApp } from './context/AppContext';
import { AuthPage } from './pages/AuthPage';
import { ChatPage } from './pages/ChatPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { LandingPage } from './pages/LandingPage';
import { ResultsPage } from './pages/ResultsPage';
import { SettingsPage } from './pages/SettingsPage';
import { VerifyWorkspacePage } from './pages/VerifyWorkspacePage';

function AppRouter() {
  const { route, user } = useApp();

  if (route === 'landing') {
    return <LandingPage />;
  }

  if (route === 'auth' || !user) {
    return <AuthPage />;
  }

  return (
    <AppShell>
      {route === 'dashboard' && <DashboardPage />}
      {route === 'verify' && <VerifyWorkspacePage />}
      {route === 'results' && <ResultsPage />}
      {route === 'chat' && <ChatPage />}
      {route === 'history' && <HistoryPage />}
      {route === 'settings' && <SettingsPage />}
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
    </AppProvider>
  );
}
