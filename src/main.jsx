// src/main.jsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import App from './App.jsx';
import './styles/global.css';

// Root container
const container = document.getElementById('root');
if (!container) {
  throw new Error('Root container (#root) not found');
}

// Create React root
const root = createRoot(container);

// Optional: simple error boundary for production
function RootApp() {
  return (
    <React.StrictMode>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </React.StrictMode>
  );
}

// Render the app
root.render(<RootApp />);

// Mark app as loaded for fallback screen
window.addEventListener('load', () => {
  document.body.classList.add('react-loaded');
});

console.log('✅ React application mounted successfully');
