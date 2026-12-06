import { useContext } from "react";

import { AuthContext } from "@/contexts/authContextValue";
import { AuthContextType } from "@/types/auth";

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
