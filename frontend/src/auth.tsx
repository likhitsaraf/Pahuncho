// Session state. All authentication decisions come from the backend (or demo module in DEMO mode).
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./services";
import { tokens } from "./services/http";
import type { Role, User } from "./types";

type Ctx = {
  user: User | null;
  loading: boolean;
  signIn: (phone: string, code: string, requestId: string, role: Role) => Promise<{ user: User; isNewUser: boolean }>;
  setUser: (u: User | null) => void;
  signOut: () => Promise<void>;
};

const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        if (await tokens.load()) setUser(await api.auth.me());
      } catch {
        await tokens.clear();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const signIn = useCallback(async (phone: string, code: string, requestId: string, role: Role) => {
    const res = await api.auth.verifyOtp(phone, code, requestId, role);
    setUser(res.user);
    return res;
  }, []);

  const signOut = useCallback(async () => {
    await api.auth.logout();
    setUser(null);
  }, []);

  return <AuthCtx.Provider value={{ user, loading, signIn, setUser, signOut }}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const v = useContext(AuthCtx);
  if (!v) throw new Error("AuthProvider missing");
  return v;
}
