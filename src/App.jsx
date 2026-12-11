import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import LoadingScreen from "./components/LoadingScreen";
import SetupNotice from "./components/SetupNotice";
import { useAuth } from "./context/AuthContext";
import { isConfigured } from "./lib/supabase";
import Login from "./pages/Login";
import Register from "./pages/Register";
import TenantDashboard from "./pages/TenantDashboard";
import SubmitComplaint from "./pages/SubmitComplaint";
import ManagerDashboard from "./pages/ManagerDashboard";
import MaintenanceDashboard from "./pages/MaintenanceDashboard";
import ManagerAnalytics from "./pages/ManagerAnalytics";
import ManageUsers from "./pages/ManageUsers";
import Profile from "./pages/Profile";
import ComplaintDetails from "./pages/ComplaintDetails";

export default function App() {
  const { loading } = useAuth();
  if (!isConfigured) return <SetupNotice />;
  if (loading) return <LoadingScreen />;

  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/tenant-dashboard" element={<ProtectedRoute roles={["tenant"]}><TenantDashboard /></ProtectedRoute>} />
      <Route path="/submit-complaint" element={<ProtectedRoute roles={["tenant"]}><SubmitComplaint /></ProtectedRoute>} />
      <Route path="/manager-dashboard" element={<ProtectedRoute roles={["manager"]}><ManagerDashboard /></ProtectedRoute>} />
      <Route path="/manager-analytics" element={<ProtectedRoute roles={["manager"]}><ManagerAnalytics /></ProtectedRoute>} />
      <Route path="/manager-users" element={<ProtectedRoute roles={["manager"]}><ManageUsers /></ProtectedRoute>} />
      <Route path="/maintenance-dashboard" element={<ProtectedRoute roles={["maintenance"]}><MaintenanceDashboard /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path="/complaint/:id" element={<ProtectedRoute><ComplaintDetails /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
