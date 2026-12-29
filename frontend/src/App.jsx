import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardProvider } from './context/DashboardContext';
import ToastContainer from './components/ToastContainer';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Overview from './pages/Overview';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Devices from './pages/Devices';
import ApiKeys from './pages/ApiKeys';
import OtpTester from './pages/OtpTester';
import Docs from './pages/Docs';

function DocsRoute() {
  const { user, checking } = useAuth();
  if (checking || !user) {
    return <Docs standalone />;
  }
  return (
    <DashboardLayout>
      <Docs />
    </DashboardLayout>
  );
}

function HomeRedirect() {
  const { user, checking } = useAuth();
  if (checking) return null;
  return <Navigate to={user ? '/overview' : '/login'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <DashboardProvider>
            <Routes>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/docs" element={<DocsRoute />} />

              <Route
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/overview" element={<Overview />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/projects/:projectId" element={<ProjectDetail />} />
                <Route path="/devices" element={<Devices />} />
                <Route path="/api-keys" element={<ApiKeys />} />
                <Route path="/keys" element={<Navigate to="/api-keys" replace />} />
                <Route path="/tester" element={<OtpTester />} />
              </Route>

              <Route path="*" element={<HomeRedirect />} />
            </Routes>
            <ToastContainer />
          </DashboardProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
