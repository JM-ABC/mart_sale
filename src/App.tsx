import { Routes, Route, Navigate } from 'react-router-dom';
import { useNeighborhood } from '@/hooks/useNeighborhood';
import FeedPage from '@/pages/FeedPage';
import ReportPage from '@/pages/ReportPage';
import SettingsPage from '@/pages/SettingsPage';
import OnboardingPage from '@/pages/OnboardingPage';

export default function App() {
  const { neighborhood } = useNeighborhood();

  if (!neighborhood) return <OnboardingPage />;

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/feed" replace />} />
      <Route path="/feed" element={<FeedPage />} />
      <Route path="/report" element={<ReportPage />} />
      <Route path="/settings" element={<SettingsPage />} />
    </Routes>
  );
}
