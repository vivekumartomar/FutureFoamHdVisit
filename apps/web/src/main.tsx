import { SessionProvider } from './app/SessionProvider';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { createAppRoutes } from './app/routes';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing application root.');

// Identity is resolved by the API; there is no preview or client-role authentication bypass.
const router = createBrowserRouter(createAppRoutes());
createRoot(root).render(
  <StrictMode>
    <SessionProvider>
      <RouterProvider router={router} />
    </SessionProvider>
  </StrictMode>,
);
