import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldAlert, PlusCircle, LogOut, LayoutDashboard } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="navbar">
      <div className="nav-inner">
        <Link to="/" className="brand">
          <ShieldAlert size={24} color="#ef4444" />
          <span>CyberShield</span>
          <span className="brand-badge">1930 TRIAGE</span>
        </Link>

        {user && (
          <nav className="nav-links">
            <Link to="/" className="btn btn-outline btn-sm">
              <LayoutDashboard size={16} />
              Command Center
            </Link>
            <Link to="/report" className="btn btn-danger btn-sm">
              <PlusCircle size={16} />
              Report Fraud
            </Link>
            <span style={{ fontSize: "0.85rem", color: "#94a3b8" }}>
              {user.name} <strong style={{ color: "#38bdf8" }}>({user.role})</strong>
            </span>
            <button onClick={handleLogout} className="btn btn-outline btn-sm">
              <LogOut size={15} />
              Logout
            </button>
          </nav>
        )}
      </div>
    </header>
  );
};

export default Navbar;
