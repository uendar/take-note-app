import { BrowserRouter, Route, Routes } from 'react-router';
import { UserProvider } from './UserContext.jsx';
import { ToastProvider } from './Toast.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Layout from './components/Layout.jsx';
import { Empty } from './components/States.jsx';
import NotesList from './pages/NotesList.jsx';
import NotePage from './pages/NotePage.jsx';
import TrashPage from './pages/TrashPage.jsx';


export default function App() {
  return (
    <ErrorBoundary>
    <BrowserRouter>
      <ToastProvider>
        <UserProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<NotesList kind="own" />} />
              <Route path="shared" element={<NotesList kind="shared" />} />
              <Route path="trash" element={<TrashPage />} />
              <Route path="notes/:id" element={<NotePage />} />
              <Route
                path="*"
                element={<Empty title="Faqja nuk u gjet" text="Ky adres nuk ekziston." />}
              />
            </Route>
          </Routes>
        </UserProvider>
      </ToastProvider>
    </BrowserRouter>
    </ErrorBoundary>
  );
}
