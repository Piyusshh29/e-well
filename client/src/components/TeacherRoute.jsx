import { Navigate, Outlet } from "react-router-dom";
import { isTeacher } from "../authUser";

export default function TeacherRoute() {
  const token = localStorage.getItem("token");

  if (!token) {
    return <Navigate to="/teacher/login" replace />;
  }

  if (!isTeacher()) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
