import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";

import { Loader } from "./common/loader";

export const PublicRoute = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <Loader />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};
