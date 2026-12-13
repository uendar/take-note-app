import { BrowserRouter, Route, Routes } from 'react-router';
import { UserProvider } from './UserContext.jsx';
import { ToastProvider } from './Toast.jsx';
import Layout from './components/Layout.jsx';
import { Empty } from './components/States.jsx';

// The real pages come in the next step.
const Soon = ({ title }) => (
  <div className="p-6">
    <h1 className="text-lg font-semibold">{title}</h1>
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <UserProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Soon title="Shënimet e mia" />} />
              <Route path="shared" element={<Soon title="Të ndara me mua" />} />
              <Route path="trash" element={<Soon title="Koshi" />} />
              <Route path="notes/:id" element={<Soon title="Shënimi" />} />
              <Route
                path="*"
                element={<Empty title="Faqja nuk u gjet" text="Ky adres nuk ekziston." />}
              />
            </Route>
          </Routes>
        </UserProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
