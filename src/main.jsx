import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

// Anti-sharing: Service Worker is NOT registered automatically here.
// It is registered ONLY inside App.jsx AFTER server verifies an approved single-device or admin license!

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
