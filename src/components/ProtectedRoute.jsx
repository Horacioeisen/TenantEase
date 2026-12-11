import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { homePath } from "../utils/store";

export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homePath(user.role)} replace />;
  return children;
}
