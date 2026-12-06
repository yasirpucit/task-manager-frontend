import React, { useState, useEffect } from "react";
import { authApi } from "@/api/authApi";
import { useNavigate } from "react-router-dom";

import { User } from "@/types/user";

import { AuthContext } from "./authContextValue";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  // Load profile if token exists
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      authApi
        .getProfile()
        .then((res) => setUser(res.data))
        .catch(() => {
          localStorage.removeItem("accessToken");
          setUser(null);
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  // 🔐 Login
  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await authApi.login({ email, password });
      const payload = res.data;
      localStorage.setItem("accessToken", payload.accessToken);
      setUser(payload.user);
      navigate("/dashboard");
    } finally {
      setIsLoading(false);
    }
  };

  // 🆕 Signup
  const signup = async (name: string, email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await authApi.signup({ name, email, password });
      const payload = res.data;

      localStorage.setItem("accessToken", payload.accessToken);
      setUser(payload.user);
      navigate("/dashboard");
    } finally {
      setIsLoading(false);
    }
  };

  // 🚪 Logout
  const logout = () => {
    localStorage.removeItem("accessToken");
    setUser(null);
    navigate("/login");
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
