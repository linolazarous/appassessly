// src/components/common/ErrorUtils.js
export const ERROR_CATEGORIES = {
  NETWORK: 'network',
  CHUNK: 'chunk',
  RUNTIME: 'runtime',
  UNKNOWN: 'unknown',
};

export const categorizeError = (error) => {
  if (!error?.message) return ERROR_CATEGORIES.UNKNOWN;
  const msg = error.message.toLowerCase();
  if (msg.includes('chunk') || msg.includes('loading')) return ERROR_CATEGORIES.CHUNK;
  if (msg.includes('network') || msg.includes('fetch')) return ERROR_CATEGORIES.NETWORK;
  return ERROR_CATEGORIES.RUNTIME;
};

export const isRecoverableError = (error) => {
  const category =
    typeof error === 'string'
      ? error
      : categorizeError(error);
  return category === ERROR_CATEGORIES.NETWORK || category === ERROR_CATEGORIES.CHUNK;
};

// Mock: Replace with your API call
export const sendToErrorService = async (payload) => {
  try {
    console.log('Reporting error:', payload);
    // Example: await fetch('/api/errors', { method: 'POST', body: JSON.stringify(payload) });
  } catch (err) {
    console.error('Failed to report error', err);
  }
};
