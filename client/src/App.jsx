import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
