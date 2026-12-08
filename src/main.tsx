import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ToastHost } from '@/components/ui/ToastHost';
import './index.css';
import {startSync} from '@/lib/sync';

// Load the shared tournament data (bounded by a short timeout) before the first render,
// so every visitor starts from the same registrations, matches, standings and brackets.
startSync()
  .catch((err) => console.warn('[Sync] start failed:', err))
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
        <ToastHost />
      </StrictMode>,
    );
  });
