import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AnnotatePage } from './pages/AnnotatePage';
import { ConsentPage } from './pages/ConsentPage';
import { DashboardPage } from './pages/DashboardPage';
import { GuidePage } from './pages/GuidePage';
import { LoginPage } from './pages/LoginPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/persetujuan"
              element={
                <ProtectedRoute requireConsent={false}>
                  <ConsentPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/panduan"
              element={
                <ProtectedRoute>
                  <GuidePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/screen/:screenId"
              element={
                <ProtectedRoute>
                  <AnnotatePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="*"
              element={
                <div className="card narrow">
                  <p>Halaman tidak ditemukan.</p>
                  <Link to="/">Kembali ke daftar</Link>
                </div>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
