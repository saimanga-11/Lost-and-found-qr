import { useEffect } from 'react';
import { BrowserRouter, Link, matchPath, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { useAuth } from './context/useAuth.js';
import Dashboard from './pages/Dashboard.jsx';
import AddItem from './pages/AddItem.jsx';
import EditItem from './pages/EditItem.jsx';
import ItemLabel from './pages/ItemLabel.jsx';
import Scan from './pages/Scan.jsx';
import Inbox from './pages/Inbox.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AppHeader from './components/AppHeader.jsx';
import './App.css';

function PageTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const routes = [
      ['/', 'Dashboard'], ['/login', 'Sign in'], ['/register', 'Create account'],
      ['/items/new', 'Add item'], ['/items/:id/edit', 'Edit item'],
      ['/items/:id/label', 'QR label'], ['/inbox', 'Inbox'], ['/t/:tagId', 'Found an item'],
    ];
    const title = routes.find(([path]) => matchPath({ path, end: true }, pathname))?.[1] || 'Page not found';
    document.title = `${title} | Lost & Found QR`;
  }, [pathname]);
  return null;
}

function NotFound() {
  return <main className="auth-page"><section className="auth-panel not-found"><p className="eyebrow">PAGE NOT FOUND</p><h1>We couldn't find that page</h1><p className="form-intro">The link may be incorrect or the page may have moved.</p><Link className="primary-button button-link" to="/">Back to dashboard</Link></section></main>;
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <main className="screen-state" aria-live="polite">Restoring your session...</main>;
  }

  return user ? <Navigate to="/" replace /> : children;
}

function App() {
  return (
    <BrowserRouter>
      <PageTitle />
      <Routes>
        <Route path="/t/:tagId" element={<Scan />} />
        <Route element={<AuthProvider><Outlet /></AuthProvider>}>
          <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
          <Route element={<ProtectedRoute><><AppHeader /><Outlet /></></ProtectedRoute>}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/items/new" element={<AddItem />} />
            <Route path="/items/:id/edit" element={<EditItem />} />
            <Route path="/items/:id/label" element={<ItemLabel />} />
            <Route path="/inbox" element={<Inbox />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
