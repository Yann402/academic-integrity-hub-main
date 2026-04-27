import React, { createContext, useContext, useState, useCallback, useRef } from "react";
import { api } from "@/services/api";
import { toast } from "sonner";

export type UserRole = "ADMIN" | "TEACHER" | "STUDENT";

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: UserRole;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  registerCacheClear: (fn: () => void) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock users as fallback when API is unavailable
const MOCK_USERS: (User & { password: string })[] = [
  { id: "1", first_name: "Admin",  last_name: "System", email: "admin@plagiodetect.com",   password: "admin123",   role: "ADMIN" },
  { id: "2", first_name: "Jean",   last_name: "Dupont", email: "teacher@plagiodetect.com", password: "teacher123", role: "TEACHER" },
  { id: "3", first_name: "Marie",  last_name: "Martin", email: "student@plagiodetect.com", password: "student123", role: "STUDENT" },
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("plagio-user");
    return saved ? JSON.parse(saved) : null;
  });

  // Ref to store the React Query cache-clear function
  const cacheClearRef = useRef<(() => void) | null>(null);

  const registerCacheClear = useCallback((fn: () => void) => {
    cacheClearRef.current = fn;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    // Clear stale cache from previous session before loading new data
    cacheClearRef.current?.();
    try {
      const response = await api.auth.login(email, password);
      const userData = response.user;
      localStorage.setItem("plagio-token", response.token);
      localStorage.setItem("plagio-user", JSON.stringify(userData));
      setUser(userData);
      return true;
    } catch {
      const found = MOCK_USERS.find(u => u.email === email && u.password === password);
      if (found) {
        const { password: _, ...userData } = found;
        setUser(userData);
        localStorage.setItem("plagio-user", JSON.stringify(userData));
        localStorage.removeItem("plagio-token");
        return true;
      }
      toast.error("Invalid email or password");
      return false;
    }
  }, []);

  const logout = useCallback(() => {
    api.auth.logout().catch(() => {});
    setUser(null);
    localStorage.removeItem("plagio-user");
    localStorage.removeItem("plagio-token");
    // Clear React Query cache to prevent data leaking between sessions
    cacheClearRef.current?.();
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user, registerCacheClear }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
