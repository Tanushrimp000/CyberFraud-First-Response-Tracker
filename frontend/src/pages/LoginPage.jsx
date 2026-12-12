import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldAlert, Lock, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const LoginPage = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "victim",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) {
        await register(form);
      } else {
        await login(form.email, form.password);
      }
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (email, password) => {
    setIsRegister(false);
    setForm({ ...form, email, password });
  };

  return (
    <div className="container" style={{ maxWidth: "480px", marginTop: "3rem" }}>
      <div className="card">
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <ShieldAlert size={40} color="#ef4444" style={{ marginBottom: "0.5rem" }} />
          <h1 style={{ fontSize: "1.45rem", fontWeight: 800 }}>
            {isRegister ? "Create Response Account" : "CyberFraud Case Portal"}
          </h1>
          <p style={{ color: "#94a3b8", fontSize: "0.88rem", marginTop: "0.25rem" }}>
            Golden-Hour Financial Fraud Triage, Evidence Vault & Recovery Tracker
          </p>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Tanushri Palleda"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Mobile Number</label>
                <input
                  type="text"
                  required
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Account Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="victim">Citizen / Fraud Victim</option>
                  <option value="analyst">Cyber Cell / Bank Nodal Analyst</option>
                </select>
              </div>
            </>
          )}

          <div className="form-group">
            <label>Email Address</label>
            <input
              type="email"
              required
              placeholder="name@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={loading}>
            {isRegister ? <UserPlus size={17} /> : <Lock size={17} />}
            {loading ? "Authenticating..." : isRegister ? "Register & Continue" : "Sign In"}
          </button>
        </form>

        <div style={{ marginTop: "1.15rem", textAlign: "center" }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setIsRegister(!isRegister);
              setError("");
            }}
          >
            {isRegister ? "Already have an account? Sign In" : "New user? Create Account"}
          </button>
        </div>

        <div
          style={{
            marginTop: "1.4rem",
            paddingTop: "1rem",
            borderTop: "1px solid #334155",
            fontSize: "0.8rem",
            color: "#94a3b8",
          }}
        >
          <div style={{ marginBottom: "0.45rem", fontWeight: 600 }}>Quick Demo Autofill (after seed):</div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillDemo("tanushri@example.com", "Password123!")}
            >
              Victim Demo
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillDemo("analyst@cybercell.gov.in", "Analyst123!")}
            >
              Analyst Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
