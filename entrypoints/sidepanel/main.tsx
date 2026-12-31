import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '../../src/app/App';
import '../../src/styles/app.css';

// Side Panel React Mount

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
