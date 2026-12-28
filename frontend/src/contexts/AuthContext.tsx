import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  fetchMeApi,
  getStoredToken,
  loginApi,
  loginWithFacebookApi,
  loginWithGoogleApi,
  registerApi,
  setStoredToken,
} from "../lib/api";
import type { AuthResponse, AuthUser } from "../types";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (fullName: string, email: string, password: string) => Promise<AuthUser>;
  loginWithGoogle: (credential: string) => Promise<AuthUser>;
  loginWithFacebook: (accessToken: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [loading, setLoading] = useState<boolean>(!!getStoredToken());

  useEffect(() => {
    const existing = getStoredToken();
    if (!existing) {
      setLoading(false);
      return;
    }
    fetchMeApi()
      .then((u) => {
        setUser(u);
        setToken(existing);
      })
      .catch(() => {
        setStoredToken(null);
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const applyAuth = (res: AuthResponse) => {
    setStoredToken(res.access_token);
    setToken(res.access_token);
    setUser(res.user);
    return res.user;
  };

  const login = async (email: string, password: string) =>
    applyAuth(await loginApi(email, password));

  const register = async (fullName: string, email: string, password: string) =>
    applyAuth(await registerApi(fullName, email, password));

  const loginWithGoogle = async (credential: string) =>
    applyAuth(await loginWithGoogleApi(credential));

  const loginWithFacebook = async (accessToken: string) =>
    applyAuth(await loginWithFacebookApi(accessToken));

  const logout = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  };

  const isAdmin = !!user && (user.role === "admin" || user.role === "staff");

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAdmin,
        login,
        register,
        loginWithGoogle,
        loginWithFacebook,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth phải nằm trong AuthProvider");
  return ctx;
}
