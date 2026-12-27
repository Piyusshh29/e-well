import { Navigate, Outlet } from "react-router-dom";
import { homePath } from "../authUser";

export default function GuestRoute() {
  const token = localStorage.getItem("token");

  if (token) {
    return <Navigate to={homePath()} replace />;
  }

  return <Outlet />;
}
