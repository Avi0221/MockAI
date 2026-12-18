import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { MediaStreamProvider } from './context/MediaStreamContext';
import ProtectedRoute from './components/common/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import StudentDashboard from './pages/StudentDashboard';
import TechCheckPage from './pages/TechCheckPage';
import InterviewRoomPage from './pages/InterviewRoomPage';
import ReportPage from './pages/ReportPage';
import AdminDashboard from './pages/AdminDashboard';
import PolicyPage from './pages/PolicyPage';

export default function App() {
  return (
    <AuthProvider>
      <MediaStreamProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/terms" element={<PolicyPage type="terms" />} />
            <Route path="/privacy" element={<PolicyPage type="privacy" />} />
            <Route path="/refund-policy" element={<PolicyPage type="refund" />} />
            <Route path="/contact" element={<PolicyPage type="contact" />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['student', 'admin']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/interview/:id/setup"
              element={
                <ProtectedRoute allowedRoles={['student', 'admin']}>
                  <TechCheckPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/interview/:id/room"
              element={
                <ProtectedRoute allowedRoles={['student', 'admin']}>
                  <InterviewRoomPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/interview/:id/report"
              element={
                <ProtectedRoute allowedRoles={['student', 'admin']}>
                  <ReportPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </MediaStreamProvider>
    </AuthProvider>
  );
}
