import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Scanner from './pages/Scanner';
import About from './pages/About';
import UserGuide from './pages/UserGuide';
import Trends from './pages/Trends';
import FruitTips from './pages/FruitTips';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/Profile';
import PendingApproval from './pages/PendingApproval';
import Rejected from './pages/Rejected';
import AdminDashboard from './pages/AdminDashboard';
import PaymentSuccess from './pages/PaymentSuccess';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { HistoryProvider } from './contexts/HistoryContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { OnboardingProvider } from './contexts/OnboardingContext';

import ErrorBoundary from './components/ErrorBoundary';

function ProtectedRoute({ children, requireAdmin = false }: { children: React.ReactNode, requireAdmin?: boolean }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  if (user.status === 'pending' && window.location.pathname !== '/pending') {
    return <Navigate to="/pending" replace />;
  }

  if (user.status === 'rejected' && window.location.pathname !== '/rejected') {
    return <Navigate to="/rejected" replace />;
  }

  if (user.status === 'approved' && (window.location.pathname === '/pending' || window.location.pathname === '/rejected')) {
    return <Navigate to="/" replace />;
  }

  // Subscription Guard
  if (!user.isSubscribed && user.role !== 'admin' && window.location.pathname !== '/about' && window.location.pathname !== '/profile') {
    return <Navigate to="/about" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SettingsProvider>
          <OnboardingProvider>
            <ThemeProvider>
              <LanguageProvider>
                <HistoryProvider>
                  <Router>
                    <div className="min-h-screen bg-[#0A0A0A] transition-colors duration-300">
                      <Navbar />
                      <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/pending" element={<ProtectedRoute><PendingApproval /></ProtectedRoute>} />
                        <Route path="/rejected" element={<ProtectedRoute><Rejected /></ProtectedRoute>} />
                        <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminDashboard /></ProtectedRoute>} />
                        
                        <Route path="/" element={<ProtectedRoute><Scanner /></ProtectedRoute>} />
                        <Route path="/trends" element={<ProtectedRoute><Trends /></ProtectedRoute>} />
                        <Route path="/tips" element={<ProtectedRoute><FruitTips /></ProtectedRoute>} />
                        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                        <Route path="/guide" element={<ProtectedRoute><UserGuide /></ProtectedRoute>} />
                        <Route path="/payment-success" element={<ProtectedRoute><PaymentSuccess /></ProtectedRoute>} />
                        <Route path="/about" element={<About />} />
                      </Routes>
                    </div>
                  </Router>
                </HistoryProvider>
              </LanguageProvider>
            </ThemeProvider>
          </OnboardingProvider>
        </SettingsProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
