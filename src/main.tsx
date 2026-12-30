import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/nunito-sans';
import './styles/global.css';
import { App } from './app/App';
import { ErrorBoundary } from './app/ErrorBoundary';
import { ToastProvider } from './components/ui/Toast';
import { IdentityProvider } from './features/identity/IdentityProvider';
import { createIdentityService } from './features/identity/identityService';
import { supabase } from './lib/supabase';

const identity = supabase ? createIdentityService(supabase) : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <ToastProvider>
          <IdentityProvider service={identity}>
            <App />
          </IdentityProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
);
