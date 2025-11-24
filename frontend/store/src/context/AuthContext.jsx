// src/context/AuthContext.jsx
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import api from "../api/apiClient";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  // DO NOT populate `user` from localStorage at start.
  // We will validate refresh token on startup and only then set user.
  const [user, setUser] = useState(null);
  const [loadingInit, setLoadingInit] = useState(true); // useful to block UI while validating
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem("access_token"));

  // LOGIN: call /token/ and persist tokens + user
  const login = useCallback(async (username, password) => {
    try {
      const res = await api.post("/token/", { username, password });
      const { access, refresh } = res.data;
      localStorage.setItem("access_token", access);
      localStorage.setItem("refresh_token", refresh);
      localStorage.setItem("auth_user", JSON.stringify({ username }));
      setAccessToken(access);
      // set axios default header immediately so subsequent calls use it
      api.defaults.headers.common["Authorization"] = `Bearer ${access}`;
      setUser({ username });
      return { username };
    } catch (err) {
      // Normalize error message for UI
      let message = "Login failed";
      if (err.response) {
        if (err.response.status === 401) message = "Invalid username or password";
        else if (err.response.data?.detail) message = err.response.data.detail;
        else message = JSON.stringify(err.response.data);
      } else {
        message = err.message;
      }
      const error = new Error(message);
      error.original = err;
      throw error;
    }
  }, []);

  // SIGNUP: call your backend registration route then auto login
  const signup = useCallback(async (username, password, email) => {
    // Adjust endpoint if backend uses a different URL (e.g. /register/ or /users/)
    await api.post("/register/", { username, password, email });
    return login(username, password);
  }, [login]);

  const logout = useCallback(() => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("auth_user");
    setAccessToken(null);
    setUser(null);
    delete api.defaults.headers.common["Authorization"];
  }, []);

  // Validate tokens on app start: try refresh; only set user on success
  useEffect(() => {
    let aborted = false;

    async function validateOnStart() {
      const refresh = localStorage.getItem("refresh_token");
      const storedUser = localStorage.getItem("auth_user");

      // if there's no refresh token, nothing to validate
      if (!refresh) {
        if (!aborted) {
          setLoadingInit(false);
          setUser(null);
        }
        return;
      }

      try {
        // try to refresh access token
        const r = await api.post("/token/refresh/", { refresh });
        const newAccess = r.data.access;
        localStorage.setItem("access_token", newAccess);
        if (!aborted) {
          setAccessToken(newAccess);
          api.defaults.headers.common["Authorization"] = `Bearer ${newAccess}`;
          if (storedUser) setUser(JSON.parse(storedUser));
          setLoadingInit(false);
        }
      } catch (e) {
        // refresh failed -> clear stored credentials
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("auth_user");
        if (!aborted) {
          setAccessToken(null);
          setUser(null);
          delete api.defaults.headers.common["Authorization"];
          setLoadingInit(false);
        }
      }
    }

    validateOnStart();
    return () => { aborted = true; };
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      accessToken,
      loadingInit,
      login,
      signup,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
