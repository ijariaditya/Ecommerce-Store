// src/pages/LoginPage.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./LoginPage.css";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState({ username: false, password: false });
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  function validate() {
    const errors = {};
    if (!username.trim()) errors.username = "Username is required";
    if (!password) errors.password = "Password is required";
    return errors;
  }

  const errors = validate();

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ username: true, password: true });
    setServerError("");
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      await login(username.trim(), password);
      // success -> navigate to home
      navigate("/");
    } catch (err) {
      setServerError(err?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page container">
      <div className="auth-card">
        <h2>Login</h2>

        {serverError ? <div className="server-error">{serverError}</div> : null}

        <form onSubmit={handleSubmit} className="auth-form" noValidate>
          <label className="field">
            <div className="label">Username</div>
            <input
              className={`text-input ${touched.username && errors.username ? "invalid" : ""}`}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onBlur={() => setTouched((s) => ({ ...s, username: true }))}
              autoComplete="username"
            />
            {touched.username && errors.username ? <div className="field-error">{errors.username}</div> : null}
          </label>

          <label className="field">
            <div className="label">Password</div>
            <input
              className={`text-input ${touched.password && errors.password ? "invalid" : ""}`}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTouched((s) => ({ ...s, password: true }))}
              autoComplete="current-password"
            />
            {touched.password && errors.password ? <div className="field-error">{errors.password}</div> : null}
          </label>

          <div className="actions">
            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? "Signing in…" : "Login"}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => navigate("/signup")}
              disabled={loading}
            >
              Signup
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
