import * as React from 'react';
import * as ReactDOM from 'react-dom/client';
import '@/shared/styles/tokens.css';
import '@/shared/styles/base.css';
import { AppProviders } from '@/app/providers';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <AppProviders />
  </React.StrictMode>
);
