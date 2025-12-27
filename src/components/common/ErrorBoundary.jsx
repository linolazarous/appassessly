// src/components/common/ErrorBoundary.jsx
import React, { Component, memo } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Typography,
  Button,
  Container,
  Paper,
  Stack,
  Divider,
  CircularProgress,
  Chip,
  Alert,
} from '@mui/material';
import { Refresh, Home, BugReport, ErrorOutline } from '@mui/icons-material';
import ErrorReporter from './ErrorReporter';
import { categorizeError, isRecoverableError, ERROR_CATEGORIES } from './ErrorUtils';

const generateErrorId = () => `err_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const ErrorDisplay = memo(({ errorId, category, onReload, onGoHome, isRecovering, attempts }) => {
  if (isRecovering) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 2 }}>
        <CircularProgress size={60} />
        <Typography variant="h6">Attempting recovery…</Typography>
        <Typography variant="caption">Attempt {attempts} / 3</Typography>
      </Box>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ mt: 10 }}>
      <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
        <Chip icon={<BugReport />} label={`Error ID: ${errorId}`} color="error" sx={{ mb: 2 }} />
        <ErrorOutline sx={{ fontSize: 80, color: 'error.main', mb: 2 }} />
        <Typography variant="h4" gutterBottom>
          {category === ERROR_CATEGORIES.NETWORK
            ? 'Network Error'
            : category === ERROR_CATEGORIES.CHUNK
            ? 'App Loading Error'
            : 'Unexpected Error'}
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          The application encountered an unexpected issue.
        </Typography>
        {isRecoverableError(category) && (
          <Alert severity="info" sx={{ mb: 3 }}>
            This issue may be temporary. Recovery attempts will be made automatically.
          </Alert>
        )}
        <Divider sx={{ my: 3 }} />
        <Stack spacing={2} direction={{ xs: 'column', sm: 'row' }} justifyContent="center">
          <Button variant="contained" startIcon={<Refresh />} onClick={onReload}>
            Reload Page
          </Button>
          <Button variant="outlined" startIcon={<Home />} onClick={onGoHome}>
            Go Home
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
});

ErrorDisplay.displayName = 'ErrorDisplay';
ErrorDisplay.propTypes = {
  errorId: PropTypes.string.isRequired,
  category: PropTypes.string.isRequired,
  onReload: PropTypes.func.isRequired,
  onGoHome: PropTypes.func.isRequired,
  isRecovering: PropTypes.bool,
  attempts: PropTypes.number,
};

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: generateErrorId(),
      category: ERROR_CATEGORIES.UNKNOWN,
      attempts: 0,
      isRecovering: false,
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
      category: categorizeError(error),
      errorId: generateErrorId(),
    };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
  }

  scheduleRecovery = () => {
    const maxAttempts = 3;
    if (this.state.attempts >= maxAttempts) return;

    this.setState({ isRecovering: true });
    this.recoveryTimer = setTimeout(() => {
      this.setState(
        (prev) => ({
          attempts: prev.attempts + 1,
          isRecovering: false,
        }),
        () => {
          if (this.state.attempts < maxAttempts) {
            this.scheduleRecovery();
          }
        }
      );
    }, 2000);
  };

  componentWillUnmount() {
    clearTimeout(this.recoveryTimer);
  }

  handleReload = () => window.location.reload();
  handleGoHome = () => (window.location.href = '/');

  render() {
    const { hasError, error, errorInfo, errorId, category, isRecovering, attempts } = this.state;
    const { children, userId, organizationId } = this.props;

    if (hasError) {
      if (isRecoverableError(category) && attempts === 0) {
        this.scheduleRecovery();
      }

      return (
        <>
          <ErrorReporter
            errorId={errorId}
            error={error}
            errorInfo={errorInfo}
            userId={userId}
            organizationId={organizationId}
          />
          <ErrorDisplay
            errorId={errorId}
            category={category}
            onReload={this.handleReload}
            onGoHome={this.handleGoHome}
            isRecovering={isRecovering}
            attempts={attempts}
          />
        </>
      );
    }

    return children;
  }
}

ErrorBoundary.propTypes = {
  children: PropTypes.node.isRequired,
  userId: PropTypes.string,
  organizationId: PropTypes.string,
};

export default ErrorBoundary;
