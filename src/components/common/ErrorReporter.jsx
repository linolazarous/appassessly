// src/components/common/ErrorReporter.jsx
import { useEffect } from 'react';
import PropTypes from 'prop-types';
import { sendToErrorService } from './ErrorUtils';

const ErrorReporter = ({ errorId, error, errorInfo, userId, organizationId }) => {
  useEffect(() => {
    const report = async () => {
      const payload = {
        id: errorId,
        name: error?.name,
        message: error?.message,
        stack: error?.stack,
        componentStack: errorInfo?.componentStack,
        userId,
        organizationId,
        url: window.location.href,
        timestamp: new Date().toISOString(),
      };
      await sendToErrorService(payload);
    };
    report();
  }, [errorId, error, errorInfo, userId, organizationId]);

  return null;
};

ErrorReporter.propTypes = {
  errorId: PropTypes.string.isRequired,
  error: PropTypes.object,
  errorInfo: PropTypes.object,
  userId: PropTypes.string,
  organizationId: PropTypes.string,
};

export default ErrorReporter;
