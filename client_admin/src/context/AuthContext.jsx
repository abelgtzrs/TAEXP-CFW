// src/context/AuthContext.jsx
import { createContext, useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api"; // Our pre-configured axios instance
import { emitToast } from "../utils/toastBus";
import { clearCachedUser, readCachedUser, writeCachedUser } from "../utils/cachedUser";

// 1. Create the Context
// This creates an object that components can subscribe to.
const AuthContext = createContext(null);

// 2. Create the Provider Component
// This component will wrap our application and provide the auth state.
export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(localStorage.getItem("token") || null);
  // Start from the last saved profile so the app opens without waiting for the server.
  const [user, setUser] = useState(() => (token ? readCachedUser() : null));
  const [loading, setLoading] = useState(!!token && !user); // Only wait when there is nothing to show yet
  const [unreachable, setUnreachable] = useState(false);
  const navigate = useNavigate();

  // This effect runs on initial app load to check for an existing token.
  useEffect(() => {
    let current = true;
    const checkUser = async () => {
      if (token) {
        // If a token exists in localStorage, validate it with the /api/auth/me endpoint.
        try {
          const response = await api.get("/auth/me");
          if (!current) return;
          const fresh = response.data.data;
          // This can take a while, so changes made in the meantime win over the older response.
          setUser((prev) => (prev === user ? fresh : { ...fresh, ...prev }));
        } catch (error) {
          if (!current) return;
          console.error("Token validation failed", error);
          if (error.response?.status === 401) {
            logout();
          } else if (user) {
            emitToast({ title: "Can't reach the server", message: "Showing your saved profile." });
          } else {
            setUnreachable(true);
          }
        }
      }
      setLoading(false); // Finished checking
    };
    checkUser();
    return () => {
      current = false;
    };
  }, [token]); // Rerun if token changes

  useEffect(() => {
    if (user) writeCachedUser(user);
  }, [user]);

  // Login function
  const login = async (email, password) => {
    try {
      const response = await api.post("/auth/login", { email, password });
      const { token, data, awardedBadge } = response.data;

      // Store the token and user data
      localStorage.setItem("token", token);
      setToken(token);
      setUser(data);

      // Celebratory toast for badge unlocks on login
      if (awardedBadge && (awardedBadge.name || awardedBadge.badgeId)) {
        const serverBaseUrl = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api").split("/api")[0];
        const img = awardedBadge.spriteSmallUrl || awardedBadge.imageUrl || "";
        const imageUrl = img?.startsWith("http") ? img : img ? `${serverBaseUrl}${img}` : undefined;
        emitToast({
          title: "Badge Unlocked!",
          message: awardedBadge.name || awardedBadge.badgeId,
          imageUrl,
          tag: "BADGE",
        });
      }

      // Redirect to the dashboard
      navigate("/dashboard");
    } catch (error) {
      console.error("Login failed:", error.response?.data?.message || error.message);
      // You can add state to display this error on the login page
      throw error; // Re-throw error to be caught by the login form
    }
  };

  // Register function (supports optional role)
  const register = async ({ email, password, username, role }) => {
    try {
      const response = await api.post("/auth/register", { email, password, username, role });
      const { token, data } = response.data;
      localStorage.setItem("token", token);
      setToken(token);
      setUser(data);
      navigate("/dashboard");
    } catch (error) {
      console.error("Registration failed:", error.response?.data?.message || error.message);
      throw error;
    }
  };

  // Logout function
  const logout = () => {
    // Clear user data and token
    setUser(null);
    setToken(null);
    localStorage.removeItem("token");
    clearCachedUser();
    // Redirect to login page
    navigate("/login");
  };

  // The value provided to consuming components
  const value = {
    user,
    setUser,
    token,
    isAuthenticated: !!user, // True if user object exists, false otherwise
    loading,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {loading || unreachable ? (
        <div role="status" className="flex h-dvh flex-col items-center justify-center gap-4 bg-background p-6 text-center font-sans text-text-main">
          <p>{unreachable ? "Can't reach the server. You're still signed in." : "Loading your account…"}</p>
          {unreachable && (
            <button type="button" className="dash-btn dash-btn-primary" onClick={() => window.location.reload()}>
              Try again
            </button>
          )}
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
};

// 3. Create a Custom Hook
// This makes it easy for components to access the auth context.
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
