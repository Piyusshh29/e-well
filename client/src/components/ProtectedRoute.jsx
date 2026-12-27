import { Navigate, Outlet } from "react-router-dom";
import { homePath, isTeacher } from "../authUser";

export default function ProtectedRoute() {
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (isTeacher()) {
    return <Navigate to={homePath()} replace />;
  }

  return <Outlet />;
}
