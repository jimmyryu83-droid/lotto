import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '../App';
import './index.css';

// React 애플리케이션 진입점 렌더링
const rootElement = document.getElementById('root');
if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}
