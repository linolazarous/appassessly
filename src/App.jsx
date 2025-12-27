import React, { Suspense, useMemo, useEffect } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';
import {
  ThemeProvider,
  CssBaseline,
  Box,
  CircularProgress,
  LinearProgress,
  alpha,
} from '@mui/material';

import ErrorBoundary from './components/common/ErrorBoundary';
import LoadingScreen from './components/ui/LoadingScreen';
import ProtectedRoute from './components/common/ProtectedRoute';

import {
  AuthProvider,
  OrganizationProvider,
  useAuth,
} from './contexts/AuthContext';

import { SnackbarProvider, useSnackbar } from './contexts/SnackbarContext'; // ADDED useSnackbar
import useThemeMode from './hooks/useThemeMode';
import createTheme from './styles/theme';
import { apiEvents, trackError } from './api';

/* =====================================================
   SAFE LAZY LOADER
===================================================== */
const lazy = (loader) =>
  React.lazy(() =>
    loader().catch((error) => {
      console.error('Lazy import failed:', error);
      throw error;
    })
  );

/* =====================================================
   LAZY PAGES
===================================================== */
const LandingPage = lazy(() => import('./pages/LandingPage'));
const AuthPage = lazy(() => import('./pages/Auth'));
const NotFound = lazy(() => import('./pages/errors/NotFound'));
const PricingPage = lazy(() => import('./pages/Pricing'));
const ContactPage = lazy(() => import('./pages/Contact'));
const MainLayout = lazy(() => import('./layouts/MainLayout'));
const AuthLayout = lazy(() => import('./layouts/AuthLayout'));
const AdminDashboard = lazy(() => import('./pages/Admin/Dashboard'));

/* =====================================================
   PUBLIC ROUTE GUARD
===================================================== */
const PublicRoute = ({ children }) => {
  const { currentUser, isLoading } = useAuth();

  if (isLoading) return <LoadingScreen fullScreen />;
  if (currentUser) return <Navigate to="/dashboard" replace />;

  return children;
};

/* =====================================================
   GLOBAL API ERROR HANDLER
===================================================== */
const GlobalErrorHandler = ({ children }) => {
  const { showSnackbar } = useSnackbar(); // Now properly imported

  useEffect(() => {
    const handleApiError = (error) => {
      trackError(error);

      if (error?.code === 'SESSION_EXPIRED') {
        showSnackbar({
          message: 'Session expired. Please sign in again.',
          severity: 'warning',
        });
        window.location.assign('/auth/login?session=expired');
      }
    };

    apiEvents.on('request:error', handleApiError);
    return () => apiEvents.off('request:error', handleApiError);
  }, [showSnackbar]);

  return children;
};

/* =====================================================
   SUSPENSE FALLBACK
===================================================== */
const SuspenseFallback = ({ theme }) => (
  <Box
    sx={{
      height: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: `linear-gradient(135deg,
        ${alpha(theme.palette.primary.light, 0.05)},
        ${alpha(theme.palette.secondary.light, 0.05)}
      )`,
    }}
  >
    <Box textAlign="center">
      <CircularProgress size={64} />
      <LinearProgress sx={{ mt: 3, width: 240 }} />
    </Box>
  </Box>
);

/* =====================================================
   APP ROOT - FIXED VERSION
===================================================== */
export default function App() {
  const { mode } = useThemeMode();
  const theme = useMemo(() => createTheme(mode), [mode]);

  return (
    <ErrorBoundary>
      <ThemeProvider theme={theme}>
        <CssBaseline enableColorScheme />
        <SnackbarProvider>
          <AuthProvider>
            <OrganizationProvider>
              <Router>
                <Suspense fallback={<SuspenseFallback theme={theme} />}>
                  <Routes>
                    {/* Public Routes */}
                    <Route element={<MainLayout />}>
                      <Route index element={<LandingPage />} />
                      <Route path="pricing" element={<PricingPage />} />
                      <Route path="contact" element={<ContactPage />} />
                    </Route>

                    {/* Auth Routes */}
                    <Route element={<AuthLayout />}>
                      <Route
                        path="auth/*"
                        element={
                          <PublicRoute>
                            <AuthPage />
                          </PublicRoute>
                        }
                      />
                    </Route>

                    {/* PROTECTED DASHBOARD ROUTE */}
                    <Route
                      path="dashboard"
                      element={
                        <ProtectedRoute permissions={['view_dashboard']}>
                          <MainLayout />
                        </ProtectedRoute>
                      }
                    >
                      <Route index element={<AdminDashboard />} />
                    </Route>

                    {/* Other protected routes would go here */}
                    <Route path="assessments/*" element={
                      <ProtectedRoute permissions={['assessment:view']}>
                        <MainLayout />
                      </ProtectedRoute>
                    }>
                      {/* Assessment sub-routes */}
                    </Route>

                    {/* Error Routes */}
                    <Route path="unauthorized" element={<div>Unauthorized</div>} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </Router>
            </OrganizationProvider>
          </AuthProvider>
        </SnackbarProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
