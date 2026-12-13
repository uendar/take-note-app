import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ToastProvider } from '../Toast.jsx';
import { UserProvider } from '../UserContext.jsx';

// Renders a page the way the app does: router, toasts and the user context around it.
// The api module must be mocked by the test (vi.mock('../api.js', ...)).
export function renderPage(element, { path = '/', route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <UserProvider>
          <Routes>
            <Route path={route} element={element} />
          </Routes>
        </UserProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}
