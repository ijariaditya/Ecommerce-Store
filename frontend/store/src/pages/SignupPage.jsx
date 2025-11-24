// src/pages/SignupPage.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./SignupPage.css";

export default function SignupPage() {
  const navigate = useNavigate();
  const { signup } = useAuth();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  function validate() {
    const errs = {};
    if (!username.trim()) errs.username = "Username required";
    if (!email.trim()) errs.email = "Email required";
    // simple email sanity
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = "Invalid email";
    if (!password) errs.password = "Password required";
    if (password.length > 0 && password.length < 6) errs.password = "Password must be 6+ characters";
    if (password !== confirm) errs.confirm = "Passwords do not match";
    return errs;
  }

  const errors = validate();

  async function handleSubmit(e) {
    e.preventDefault();
    setTouched({ username: true, email: true, password: true, confirm: true });
    setServerError("");
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      // signup in auth context will auto-login (calls login internally)
      await signup(username.trim(), password, email.trim());
      navigate("/");
    } catch (err) {
      setServerError(err?.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page container">
      <div className="auth-card">
        <h2>Create an account</h2>
        {serverError && <div className="server-error">{serverError}</div>}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <div className="label">Username</div>
            <input className={`text-input ${touched.username && errors.username ? "invalid":""}`}
                   value={username} onChange={e=>setUsername(e.target.value)}
                   onBlur={()=>setTouched(s=>({...s, username:true}))} />
            {touched.username && errors.username && <div className="field-error">{errors.username}</div>}
          </label>

          <label className="field">
            <div className="label">Email</div>
            <input className={`text-input ${touched.email && errors.email ? "invalid":""}`}
                   value={email} onChange={e=>setEmail(e.target.value)}
                   onBlur={()=>setTouched(s=>({...s, email:true}))} />
            {touched.email && errors.email && <div className="field-error">{errors.email}</div>}
          </label>

          <label className="field">
            <div className="label">Password</div>
            <input type="password" className={`text-input ${touched.password && errors.password ? "invalid":""}`}
                   value={password} onChange={e=>setPassword(e.target.value)}
                   onBlur={()=>setTouched(s=>({...s, password:true}))} />
            {touched.password && errors.password && <div className="field-error">{errors.password}</div>}
          </label>

          <label className="field">
            <div className="label">Confirm password</div>
            <input type="password" className={`text-input ${touched.confirm && errors.confirm ? "invalid":""}`}
                   value={confirm} onChange={e=>setConfirm(e.target.value)}
                   onBlur={()=>setTouched(s=>({...s, confirm:true}))} />
            {touched.confirm && errors.confirm && <div className="field-error">{errors.confirm}</div>}
          </label>

          <div className="actions">
            <button className="btn-primary" type="submit" disabled={loading}>
              {loading ? "Creating…" : "Create account"}
            </button>
            <button type="button" className="btn-ghost" onClick={()=>navigate("/login")} disabled={loading}>
              Back to login
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
