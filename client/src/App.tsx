import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/app/ProtectedRoute';
import { AppLayout } from './components/app/AppLayout';

// Public Landing & Info Pages (preserved unchanged)
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { InfoPage } from './pages/InfoPage';

// Authenticated Application Pages
import { DashboardPage } from './pages/app/DashboardPage';
import { HelpRequestsPage } from './pages/app/HelpRequestsPage';
import { VolunteersPage } from './pages/app/VolunteersPage';
import { NeighborhoodMapPage } from './pages/app/NeighborhoodMapPage';
import { ResourcesPage } from './pages/app/ResourcesPage';
import { EventsPage } from './pages/app/EventsPage';
import { AiAssistantPage } from './pages/app/AiAssistantPage';
import { MessagesPage } from './pages/app/MessagesPage';
import { NotificationsPage } from './pages/app/NotificationsPage';
import { ImpactDashboardPage } from './pages/app/ImpactDashboardPage';
import { TrustSafetyPage } from './pages/app/TrustSafetyPage';
import { AdminPage } from './pages/app/AdminPage';
import { SettingsPage } from './pages/app/SettingsPage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/get-started" element={<AuthPage mode="signup" />} />
            <Route path="/privacy" element={<InfoPage topic="privacy" />} />
            <Route path="/terms" element={<InfoPage topic="terms" />} />
            <Route path="/trust-and-safety" element={<InfoPage topic="trust" />} />

            {/* Authenticated Application Routes */}
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/app/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="requests" element={<HelpRequestsPage />} />
              <Route path="volunteers" element={<VolunteersPage />} />
              <Route path="map" element={<NeighborhoodMapPage />} />
              <Route path="resources" element={<ResourcesPage />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="assistant" element={<AiAssistantPage />} />
              <Route path="messages" element={<MessagesPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="impact" element={<ImpactDashboardPage />} />
              <Route path="safety" element={<TrustSafetyPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route
                path="admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
